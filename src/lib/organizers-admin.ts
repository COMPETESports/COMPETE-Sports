'use server';

import { revalidatePath } from 'next/cache';
import { sql } from './db';
import { isSignedIn } from './auth';
import { PAGE_SIZE, ORGANIZER_STATUSES } from './organizer-fields';
import { STATES } from './parse-listing';
import type {
  OrganizerListRow, OrganizerFilters, OrganizerContact, OrganizerProfileForm,
} from './organizer-fields';

/**
 * Organizer records, and putting the duplicates back together.
 *
 * Angry Dragon is four records: "Angry Dragon" (11 events, 2022), "Angry
 * Dragons" (7, 2023), "Angry Dragons Volleyball" (8, 2024) and "Angry
 * Dragon Volleyball" (10, 2026-27). One organization, split four ways,
 * and the split is chronological -- each import era named them slightly
 * differently. So this is systematic, and most multi-season organizers
 * in the database look the same.
 *
 * It matters because the whole partner pitch is "here is your page, it
 * is free, your schedule is already on it." A page showing a quarter of
 * someone's history makes that pitch weaker, not stronger.
 *
 * saveEvent matches an organizer by slug, so it will keep producing
 * these until the form offers the existing record the way the venue
 * picker does. Merging is the repair; the picker is the cure.
 */

export interface OrganizerRow {
  id: string;
  slug: string;
  name: string;
  contact_email: string | null;
  website_url: string | null;
  events: number;
  earliest: string | null;
  latest: string | null;
  venues: number;
  /** Organizers whose names collapse to this once punctuation, case and a
   *  trailing plural are stripped. Used to cluster likely duplicates. */
  match_key: string;
}

/** "Angry Dragons Volleyball" and "Angry Dragon" both reduce to "angrydragon". */
const KEY_SQL = sql`
  regexp_replace(
    regexp_replace(lower(o.name), '[^a-z0-9]', '', 'g'),
    '(volleyball|vb|sports|s)+$', ''
  )`;

/**
 * New organization by hand.
 *
 * 22 Nov: a short form. 1 Dec (Tom): laid out exactly like the organizer
 * profile -- Information, Contacts, Pipeline, Venues -- so everything
 * already known goes in at once, and saved with one button. Nothing is
 * written until that button, so a half-filled draft never leaves a
 * half-made organization behind.
 *
 * A likely duplicate is shown first, by the same name key the duplicate
 * review uses, and creation only goes ahead on "none of these".
 */
export interface NewOrganizerDraft {
  form: OrganizerProfileForm;
  contacts: Array<{
    name: string; title: string; email: string; phone: string; notes: string; is_primary: boolean;
  }>;
  /** Venues they use: ones we already hold, or Google places to create. */
  venues: Array<
    | { kind: 'existing'; id: string; is_home: boolean }
    | { kind: 'place'; place: PlacePayload; is_home: boolean }
  >;
  force: boolean;
}

type PlacePayload = {
  name: string; place_id: string; business_status: string; place_types: string[];
  address_line: string; city: string; state: string; postal_code: string;
  latitude: number | null; longitude: number | null;
};

type DuplicateMatch = { id: string; name: string; city: string | null; state: string | null; events: number };

export async function createOrganizerFull(input: NewOrganizerDraft): Promise<
  | { ok: true; id: string; notes: string[] }
  | { ok: false; message: string; matches?: DuplicateMatch[] }
> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const f = input.form;
  const name = f.name.trim().slice(0, 200);
  if (name.length < 2) return { ok: false, message: 'Give the organization a name.' };

  // Checked before anything is written, with the same rules the profile's
  // Save uses, so a bad state code cannot leave an organization half made.
  const problem = profileProblem(f);
  if (problem) return { ok: false, message: problem };
  if (input.contacts.some((c) => !c.name.trim())) {
    return { ok: false, message: 'Every contact needs a name (or remove the empty one).' };
  }

  if (!input.force) {
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(volleyball|vb|sports|s)+$/, '');
    const matches = await sql<DuplicateMatch[]>`
      select o.id, o.name, o.city, o.state,
             (select count(*)::int from events e where e.organizer_id = o.id) as events
        from organizers o
       where ${KEY_SQL} = ${key} or o.name ilike ${'%' + name + '%'}
       order by events desc
       limit 8`;
    if (matches.length) {
      return { ok: false, message: 'These look similar. Open one, or create it anyway.', matches: [...matches] };
    }
  }

  const base = name
    .normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'organization';
  const [clash] = await sql<{ id: string }[]>`select id from organizers where slug = ${base}`;
  const slug = clash ? `${base}-${Date.now().toString(36).slice(-4)}` : base;

  let website = f.website_url.trim();
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;

  const [row] = await sql<{ id: string }[]>`
    insert into organizers (slug, name)
    values (${slug}, ${name})
    returning id`;

  // The rest is exactly the profile's own Save, so a new organization and
  // an edited one cannot end up stored differently.
  const saved = await saveOrganizerProfile(row.id, { ...f, name, website_url: website });
  const notes: string[] = [];
  if (!saved.ok) notes.push(saved.message);

  // Contacts in the order given. addOrganizerContact makes the first one
  // primary when nobody was ticked, and stands down the old primary when
  // a later one is.
  for (const c of input.contacts) {
    const res = await addOrganizerContact(row.id, c);
    if (!res.ok) notes.push(`${c.name}: ${res.message}`);
  }

  let homeId: string | null = null;
  for (const v of input.venues) {
    if (v.kind === 'existing') {
      const res = await linkVenue(row.id, v.id);
      if (!res.ok) { notes.push(res.message); continue; }
      if (v.is_home) homeId = v.id;
    } else {
      const res = await createVenueFromPlace(row.id, v.place);
      if (!res.ok) { notes.push(`${v.place.name}: ${res.message}`); continue; }
      if (v.is_home) {
        const [made] = await sql<{ id: string }[]>`
          select id from venues where google_place_id = ${v.place.place_id} limit 1`;
        homeId = made?.id ?? homeId;
      }
    }
  }
  if (homeId) await setHomeVenue(row.id, homeId);

  if (notes.length) console.info(`[new organizer ${row.id}] ${notes.join(' | ')}`);
  revalidatePath('/admin/organizers');
  return { ok: true, id: row.id, notes };
}

export async function listOrganizers(): Promise<OrganizerRow[]> {
  if (!(await isSignedIn())) return [];
  const rows = await sql<OrganizerRow[]>`
    select o.id, o.slug, o.name, o.contact_email, o.website_url,
           count(e.id)::int                           as events,
           min(e.starts_on)::text                     as earliest,
           max(e.starts_on)::text                     as latest,
           count(distinct e.venue_id)::int            as venues,
           ${KEY_SQL}                                 as match_key
      from organizers o
      left join events e on e.organizer_id = o.id
     group by o.id, o.slug, o.name, o.contact_email, o.website_url
     order by ${KEY_SQL}, count(e.id) desc`;
  return [...rows];
}

export interface OrganizerVenue {
  venue_id: string | null;
  venue_name: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  geo_precision: string | null;
  events: {
    id: string;
    name: string;
    slug: string;
    starts_on: string;
    status: string;
    event_type: string;
    brackets: number;
  }[];
}

/** One organizer's whole history, grouped by the venue it happened at. */
export async function organizerProfile(id: string) {
  if (!(await isSignedIn())) return null;

  const [org] = await sql<
    { id: string; slug: string; name: string; contact_email: string | null; website_url: string | null }[]
  >`select id, slug, name, contact_email, website_url from organizers where id = ${id}`;
  if (!org) return null;

  const rows = await sql<
    {
      venue_id: string | null;
      venue_name: string | null;
      address_line: string | null;
      city: string | null;
      state: string | null;
      postal_code: string | null;
      geo_precision: string | null;
      id: string;
      name: string;
      slug: string;
      starts_on: string;
      status: string;
      event_type: string;
      brackets: number;
    }[]
  >`
    select v.id as venue_id, v.name as venue_name, v.address_line, v.city, v.state,
           v.postal_code, v.geo_precision,
           e.id, e.name, e.slug, e.starts_on::text, e.status, e.event_type,
           (select count(*)::int from event_brackets b where b.event_id = e.id) as brackets
      from events e
      left join venues v on v.id = e.venue_id
     where e.organizer_id = ${id}
     order by v.name nulls last, e.starts_on desc`;

  // Group in code rather than SQL: the shape the page wants is a list of
  // venues each holding its events, which json aggregation makes harder
  // to read than it makes fast.
  const byVenue = new Map<string, OrganizerVenue>();
  for (const r of rows) {
    const key = r.venue_id ?? 'none';
    if (!byVenue.has(key)) {
      byVenue.set(key, {
        venue_id: r.venue_id,
        venue_name: r.venue_name,
        address_line: r.address_line,
        city: r.city,
        state: r.state,
        postal_code: r.postal_code,
        geo_precision: r.geo_precision,
        events: [],
      });
    }
    byVenue.get(key)!.events.push({
      id: r.id, name: r.name, slug: r.slug, starts_on: r.starts_on,
      status: r.status, event_type: r.event_type, brackets: r.brackets,
    });
  }

  // Other records that look like the same organization.
  const siblings = await sql<{ id: string; name: string; events: number }[]>`
    with keyed as (
      select o.id, o.name, ${KEY_SQL} as k,
             (select count(*)::int from events e where e.organizer_id = o.id) as events
        from organizers o
    )
    select id, name, events from keyed
     where k = (select k from keyed where id = ${id})
       and id <> ${id}
     order by events desc`;

  return {
    organizer: org,
    venues: [...byVenue.values()],
    total: rows.length,
    siblings: [...siblings],
  };
}

export interface LinkedVenue {
  venue_id: string;
  name: string;
  address_line: string | null;
  city: string;
  state: string;
  postal_code: string | null;
  geo_precision: string;
  is_home: boolean;
  source: string;
  events: number;
}

/**
 * The venues an organizer uses, as a stated fact rather than an
 * inference from their events. See 018 for why both exist.
 */
export async function organizerVenues(organizerId: string): Promise<LinkedVenue[]> {
  if (!(await isSignedIn())) return [];
  const rows = await sql<LinkedVenue[]>`
    select v.id as venue_id, v.name, v.address_line, v.city, v.state,
           v.postal_code, v.geo_precision, ov.is_home, ov.source,
           (select count(*)::int from events e
             where e.venue_id = v.id and e.organizer_id = ${organizerId}) as events
      from organizer_venues ov
      join venues v on v.id = ov.venue_id
     where ov.organizer_id = ${organizerId}
     order by ov.is_home desc, v.name`;
  return [...rows];
}

/** Record that an organizer uses a venue, because somebody said so. */
export async function linkVenue(
  organizerId: string,
  venueId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const [venue] = await sql<{ name: string }[]>`select name from venues where id = ${venueId}`;
  if (!venue) return { ok: false, message: 'That venue no longer exists.' };

  // A stated link outranks one inferred from events, so saying it out
  // loud upgrades the record rather than colliding with it.
  await sql`
    insert into organizer_venues (organizer_id, venue_id, source)
    values (${organizerId}, ${venueId}, 'stated')
    on conflict (organizer_id, venue_id) do update set source = 'stated'`;

  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: `${venue.name} linked.` };
}

export async function unlinkVenue(
  organizerId: string,
  venueId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  // Events are untouched. Removing a link says "they do not use this
  // place", not "that event never happened".
  await sql`
    delete from organizer_venues
     where organizer_id = ${organizerId} and venue_id = ${venueId}`;
  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: 'Venue unlinked. Events are unchanged.' };
}

/** Mark one venue as this organizer's main room. */
export async function setHomeVenue(
  organizerId: string,
  venueId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  await sql`
    update organizer_venues set is_home = (venue_id = ${venueId})
     where organizer_id = ${organizerId}`;
  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: 'Home venue set.' };
}

/** The CRM record for this organizer, if anyone has said which one it is. */
export async function organizerProspect(organizerId: string) {
  if (!(await isSignedIn())) return null;
  const [row] = await sql<
    {
      id: string; name: string; category: string | null; city: string | null;
      state: string | null; address: string | null; phone: string | null;
      email: string | null; website: string | null; status: string;
    }[]
  >`select id, name, category, city, state, address, phone, email, website, status
      from partner_prospects where organizer_id = ${organizerId} limit 1`;
  return row ?? null;
}

/** CRM records not yet claimed by an organizer, for the linking picker. */
export async function unlinkedProspects(query: string) {
  if (!(await isSignedIn())) return [];
  const q = query.trim();
  if (q.length < 2) return [];
  const rows = await sql<
    { id: string; name: string; city: string | null; state: string | null; status: string }[]
  >`select id, name, city, state, status
      from partner_prospects
     where organizer_id is null
       and name ilike ${'%' + q + '%'}
     order by name limit 8`;
  return [...rows];
}

/**
 * Say that this organizer and this CRM record are the same organization.
 *
 * The join nobody has made: 0 of 1,310 prospects point at an organizer.
 * Until they do, an organizer page cannot show a phone number and a CRM
 * page cannot show an event history, which is the disconnect Tom hit on
 * 4 Nov. Done one at a time, during the call, because a bulk name match
 * across 1,310 rows would be wrong often enough to poison the data it
 * was meant to connect.
 */
export async function linkProspect(
  organizerId: string,
  prospectId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const [p] = await sql<{ name: string }[]>`
    select name from partner_prospects where id = ${prospectId}`;
  if (!p) return { ok: false, message: 'That record no longer exists.' };

  await sql`
    update partner_prospects set organizer_id = ${organizerId} where id = ${prospectId}`;
  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: `Linked to ${p.name}.` };
}

export async function unlinkProspect(
  organizerId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  await sql`
    update partner_prospects set organizer_id = null where organizer_id = ${organizerId}`;
  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: 'Unlinked. Neither record was deleted.' };
}

/** Edit the organizer's own details — the ones the public page shows. */
export async function updateOrganizer(
  id: string,
  fields: { name: string; contact_email: string; website_url: string },
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };

  const name = fields.name.trim();
  if (name.length < 2) return { ok: false, message: 'Give the organizer a name.' };

  const email = fields.contact_email.trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, message: 'That email address is not usable.' };
  }

  let website = fields.website_url.trim();
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;

  await sql`
    update organizers set
      name = ${name},
      contact_email = ${email || null},
      website_url = ${website || null},
      updated_at = now()
    where id = ${id}`;

  revalidatePath(`/admin/organizers/${id}`);
  revalidatePath('/admin/organizers');
  return { ok: true, message: 'Saved.' };
}

/**
 * Delete an organizer outright.
 *
 * Refused while they hold events. events.organizer_id is `on delete set
 * null`, so deleting one that has history would not fail - it would
 * quietly strip the organizer off every event they ever ran and leave
 * them attributed to nobody. Silent data loss dressed as a success
 * message.
 *
 * The honest options for a record with events are merge (it was a
 * duplicate) or edit (the name was wrong). Deleting is for the records
 * that hold nothing: the 2Legit Volleyballs and 692 NEXTs sitting at
 * zero events because an import created a row that was never used.
 */
export async function deleteOrganizer(
  id: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };

  // Counted here rather than trusted from the page, which may have been
  // open while an event was attached in another tab.
  const [row] = await sql<{ name: string; events: number }[]>`
    select o.name,
           (select count(*)::int from events e where e.organizer_id = o.id) as events
      from organizers o where o.id = ${id}`;

  if (!row) return { ok: false, message: 'That organizer no longer exists.' };

  if (row.events > 0) {
    return {
      ok: false,
      message: `"${row.name}" has ${row.events} ${
        row.events === 1 ? 'event' : 'events'
      }. Deleting would leave ${
        row.events === 1 ? 'it' : 'them'
      } attributed to nobody. Merge into the right record instead, or rename this one.`,
    };
  }

  // organizer_venues cascades; a CRM row pointing here is set to null by
  // its own foreign key, so the prospect survives without the link.
  await sql`delete from organizers where id = ${id}`;

  revalidatePath('/admin/organizers');
  return { ok: true, message: `"${row.name}" deleted. It held no events.` };
}

/**
 * Fold one organizer into another: every event repointed, the loser gone.
 *
 * Repointing before deleting matters. events.organizer_id is `on delete
 * set null`, so deleting first would quietly orphan the very history
 * being rescued -- the events would survive with no organizer at all,
 * and nothing would show it had happened.
 */
/**
 * Any organization by name or city, for merging records the automatic
 * name match doesn't pair up -- "Belleville Parks & Rec" and "City of
 * Belleville" are the same people and share no key (Tom, 21 Nov).
 */
export async function findOrganizersToMerge(
  q: string,
  excludeId: string,
): Promise<{ id: string; name: string; city: string | null; state: string | null; events: number }[]> {
  if (!(await isSignedIn())) return [];
  const term = q.trim();
  if (term.length < 2) return [];
  const like = `%${term}%`;
  const rows = await sql<{ id: string; name: string; city: string | null; state: string | null; events: number }[]>`
    select o.id, o.name, o.city, o.state,
           (select count(*)::int from events e where e.organizer_id = o.id) as events
      from organizers o
     where o.id <> ${excludeId}
       and (o.name ilike ${like} or o.city ilike ${like})
     order by (o.name ilike ${term + '%'}) desc, o.name
     limit 12`;
  return [...rows];
}

export async function mergeOrganizers(
  loserId: string,
  winnerId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  if (loserId === winnerId) return { ok: false, message: 'Those are the same record.' };

  const [winner] = await sql<{ name: string }[]>`select name from organizers where id = ${winnerId}`;
  const [loser] = await sql<{ name: string }[]>`select name from organizers where id = ${loserId}`;
  if (!winner || !loser) return { ok: false, message: 'One of those records no longer exists.' };

  const moved = await sql`
    update events set organizer_id = ${winnerId} where organizer_id = ${loserId}`;

  // Keep any contact detail the loser had and the winner lacked, rather
  // than losing researched information to a tidy-up.
  await sql`
    update organizers w set
      contact_email = coalesce(w.contact_email, l.contact_email),
      website_url   = coalesce(w.website_url,   l.website_url)
    from organizers l
    where w.id = ${winnerId} and l.id = ${loserId}`;

  // Venue links follow as well, or merging would lose the knowledge of
  // where the absorbed record used to play.
  await sql`
    insert into organizer_venues (organizer_id, venue_id, is_home, source, note)
    select ${winnerId}, venue_id, false, source, note
      from organizer_venues where organizer_id = ${loserId}
    on conflict (organizer_id, venue_id) do nothing`;
  await sql`delete from organizer_venues where organizer_id = ${loserId}`;

  // Anything in the CRM pointing at the loser follows the events.
  await sql`
    update partner_prospects set organizer_id = ${winnerId}
     where organizer_id = ${loserId}`;

  // ---- after the merge of 9 Nov, the research has to follow too ----
  // organizer_private cascades on delete, so without this the losing
  // record's phone, notes, pipeline and call history would be destroyed
  // by a merge. Everything the winner lacks is taken from the loser;
  // nothing the winner already has is overwritten.
  await sql`
    insert into organizer_private (organizer_id)
    values (${winnerId})
    on conflict (organizer_id) do nothing`;

  await sql`
    update organizer_private w set
      category     = coalesce(w.category,     l.category),
      region       = coalesce(w.region,       l.region),
      address      = coalesce(w.address,      l.address),
      postal_code  = coalesce(w.postal_code,  l.postal_code),
      phone        = coalesce(w.phone,        l.phone),
      email        = coalesce(w.email,        l.email),
      website      = coalesce(w.website,      l.website),
      instagram    = coalesce(w.instagram,    l.instagram),
      facebook     = coalesce(w.facebook,     l.facebook),
      tiktok       = coalesce(w.tiktok,       l.tiktok),
      social       = coalesce(w.social,       l.social),
      courts       = coalesce(w.courts,       l.courts),
      offerings    = coalesce(w.offerings,    l.offerings),
      sports_basis = coalesce(w.sports_basis, l.sports_basis),
      -- A sport or surface recorded on either record is true of the
      -- merged organization, so these are unioned rather than picked.
      sport_slugs = (select array(select distinct unnest(
        coalesce(w.sport_slugs, '{}') || coalesce(l.sport_slugs, '{}')))),
      surface_slugs = (select array(select distinct unnest(
        coalesce(w.surface_slugs, '{}') || coalesce(l.surface_slugs, '{}')))),
      booking_platform = coalesce(w.booking_platform, l.booking_platform),
      source_url   = coalesce(w.source_url,   l.source_url),
      source_file  = coalesce(w.source_file,  l.source_file),
      verified_at  = greatest(w.verified_at,  l.verified_at),
      last_contacted_at = greatest(w.last_contacted_at, l.last_contacted_at),
      next_action    = coalesce(w.next_action,    l.next_action),
      next_action_on = least(w.next_action_on,    l.next_action_on),
      status_note    = coalesce(w.status_note,    l.status_note),
      -- A sport confirmed on either record is confirmed. 'unknown' only
      -- survives if neither record knew.
      sports = case when w.sports <> 'unknown' then w.sports else l.sports end,
      -- Whichever record got further down the pipeline wins. Merging
      -- must never walk a relationship backwards.
      status = case
        when (case w.status when 'partner' then 4 when 'in_conversation' then 3
                            when 'contacted' then 2 when 'prospect' then 1 else 0 end)
           >= (case l.status when 'partner' then 4 when 'in_conversation' then 3
                            when 'contacted' then 2 when 'prospect' then 1 else 0 end)
        then w.status else l.status end,
      -- Notes are researched prose, so they are joined rather than one
      -- of them being dropped.
      notes = case
        when coalesce(w.notes,'') = '' then l.notes
        when coalesce(l.notes,'') = '' then w.notes
        else w.notes || E'\n\n--- merged from ' || ${loser.name} || E' ---\n' || l.notes end,
      updated_at = now()
    from organizer_private l
    where w.organizer_id = ${winnerId} and l.organizer_id = ${loserId}`;

  // Named people follow. is_primary is cleared on the way across,
  // because the winner may already have one and only one is allowed.
  await sql`
    update organizer_contacts set organizer_id = ${winnerId}, is_primary = false
     where organizer_id = ${loserId}`;
  // If that left the winner with contacts but no primary, promote the oldest.
  await sql`
    update organizer_contacts set is_primary = true
     where id = (select id from organizer_contacts
                  where organizer_id = ${winnerId}
                  order by created_at limit 1)
       and not exists (select 1 from organizer_contacts
                        where organizer_id = ${winnerId} and is_primary)`;

  // The call log follows the organization, not the record it was typed on.
  await sql`
    update prospect_interactions set organizer_id = ${winnerId}
     where organizer_id = ${loserId}`;

  // ---- organizer pages (032, 7 Dec) ----
  // Followers follow the organization. A player following both keeps one.
  await sql`
    insert into organizer_follows (account_id, organizer_id, created_at)
    select account_id, ${winnerId}, created_at
      from organizer_follows where organizer_id = ${loserId}
    on conflict (account_id, organizer_id) do nothing`;
  // The page's manager moves across only if the winner has none: one
  // manager per organization, and a merge must not hand anyone a page
  // that somebody else already runs.
  await sql`
    update host_profiles set organizer_id = ${winnerId}
     where organizer_id = ${loserId}
       and not exists (select 1 from host_profiles where organizer_id = ${winnerId})`;
  await sql`update organizer_claims set organizer_id = ${winnerId} where organizer_id = ${loserId}`;
  await sql`
    insert into organizer_access_log (organizer_id, actor, action, detail)
    values (${winnerId}, 'staff', 'merged', ${`Merged "${loser.name}" into this organization.`})`;

  await sql`delete from organizers where id = ${loserId}`;

  revalidatePath('/admin/organizers');
  revalidatePath('/admin/events');
  revalidatePath('/');

  const n = moved.count ?? 0;
  return {
    ok: true,
    message: `Merged "${loser.name}" into "${winner.name}" — ${n} ${n === 1 ? 'event' : 'events'} moved.`,
  };
}


/* ---------------------------------------------------------------------
 * The organizer list, after the merge of 9 Nov
 * -------------------------------------------------------------------*/
/**
 * One searchable, filtered, paged list over every organization.
 *
 * Before the merge this table held ~300 records and listOrganizers()
 * could load all of them, group them in memory and render the lot. After
 * the merge it holds ~1,580, so that approach renders an unusable page.
 * This is the replacement; listOrganizers() stays for the merge view,
 * which genuinely does want every record at once.
 *
 * LEFT join, not inner: saveEvent creates an organizer by slug and does
 * not create its organizer_private row, so a brand-new organizer typed
 * into the event form would silently vanish from an inner join -- the
 * exact failure this merge existed to end. Defaults below stand in until
 * the row is written.
 */
export async function listOrganizersPaged(f: OrganizerFilters) {
  if (!(await isSignedIn())) {
    return { rows: [] as OrganizerListRow[], total: 0, page: 1, lastPage: 1 };
  }

  const page = Math.max(1, f.page ?? 1);
  const offset = (page - 1) * PAGE_SIZE;

  const where = [sql`true`];

  if (f.q?.trim()) {
    const like = `%${f.q.trim()}%`;
    where.push(sql`(o.name ilike ${like} or o.city ilike ${like} or x.notes ilike ${like})`);
  }
  if (f.state) where.push(sql`o.state = ${f.state}`);
  if (f.status) where.push(sql`coalesce(x.status, 'prospect') = ${f.status}`);

  // Containment, not equality: an organization can run several sports,
  // so asking for volleyball must also return the ones that run both.
  if (f.sports) {
    where.push(sql`${f.sports} = any(x.sport_slugs)`);
  }

  if (f.contactable === 'yes') {
    where.push(sql`(coalesce(x.phone,'') <> '' or coalesce(x.email,'') <> ''
                    or coalesce(o.contact_email,'') <> '')`);
  } else if (f.contactable === 'no') {
    where.push(sql`coalesce(x.phone,'') = '' and coalesce(x.email,'') = ''
                   and coalesce(o.contact_email,'') = ''`);
  }

  if (f.events === 'yes') {
    where.push(sql`exists (select 1 from events e where e.organizer_id = o.id)`);
  } else if (f.events === 'no') {
    where.push(sql`not exists (select 1 from events e where e.organizer_id = o.id)`);
  }

  // '0' is a real answer (Disqualified), so this cannot test truthiness.
  if (f.confidence !== undefined && f.confidence !== '') {
    where.push(sql`x.confidence_score = ${Number(f.confidence)}`);
  }

  if (f.review === 'yes') where.push(sql`x.needs_review`);

  const clause = where.reduce((a, b) => sql`${a} and ${b}`);

  // Default: anything with a date on it first, because a commitment made
  // is the only thing here that can be missed. Then by pipeline stage,
  // then whoever has been quiet longest. Carried over from the CRM list.
  // 'confidence' instead leads with the most promising, for working a
  // call list top-down. Unjudged records sink either way -- null is not
  // a low score, it just has not been looked at.
  // Clickable column headers (Tom, 21 Nov). Each column has the direction
  // you'd want on first click -- most events, newest touch, A to Z -- and
  // a second click flips it. Ties always fall back to the name.
  const desc = f.dir === 'desc';
  const flip = (natural: 'asc' | 'desc') =>
    f.dir === 'asc' || f.dir === 'desc' ? (desc ? sql`desc` : sql`asc`) : (natural === 'desc' ? sql`desc` : sql`asc`);
  const eventsCount = sql`(select count(*) from events e where e.organizer_id = o.id)`;
  const order =
    f.sort === 'name'   ? sql`order by o.name ${flip('asc')}` :
    f.sort === 'state'  ? sql`order by o.state ${flip('asc')} nulls last, o.city nulls last, o.name` :
    f.sort === 'status' ? sql`order by case coalesce(x.status, 'prospect')
             when 'partner' then 1 when 'in_conversation' then 2
             when 'contacted' then 3 when 'prospect' then 4 else 5 end ${flip('asc')}, o.name` :
    f.sort === 'events' ? sql`order by ${eventsCount} ${flip('desc')}, o.name` :
    f.sort === 'last'   ? sql`order by x.last_contacted_at ${flip('desc')} nulls last, o.name` :
    f.sort === 'next'   ? sql`order by x.next_action_on ${flip('asc')} nulls last, o.name` :
    f.sort === 'confidence'
    ? sql`order by x.confidence_score ${flip('desc')} nulls last,
           (x.next_action_on is not null and x.next_action_on <= current_date + 7) desc,
           x.next_action_on asc nulls last,
           o.name`
    : sql`order by
           (x.next_action_on is not null and x.next_action_on <= current_date + 7) desc,
           x.next_action_on asc nulls last,
           case coalesce(x.status, 'prospect')
             when 'in_conversation' then 1 when 'partner' then 2
             when 'contacted' then 3 when 'prospect' then 4 else 5 end,
           x.last_contacted_at asc nulls first,
           o.name`;

  // The counts sit in the select list rather than in joins so Postgres
  // evaluates them only for the 50 rows that survive the limit.
  const rows = await sql<OrganizerListRow[]>`
    select o.id, o.slug, o.name, o.city, o.state, o.website_url,
           coalesce(x.status, 'prospect')   as status,
           x.category,
           x.sport_slugs,
           x.phone,
           coalesce(x.email, o.contact_email) as email,
           x.verified_at::text,
           x.last_contacted_at::text,
           x.next_action,
           x.next_action_on::text,
           coalesce(x.needs_review, false)  as needs_review,
           x.confidence_score,
           coalesce(x.origin, 'manual')     as origin,
           case when x.last_contacted_at is null then null
                else extract(day from now() - x.last_contacted_at)::int end as days_quiet,
           (select count(*)::int from prospect_interactions i where i.organizer_id = o.id) as touches,
           (select count(*)::int from events e where e.organizer_id = o.id)                as events,
           (select count(distinct e.venue_id)::int from events e where e.organizer_id = o.id) as venues,
           (select count(*)::int from organizer_contacts c where c.organizer_id = o.id)    as contacts
      from organizers o
      left join organizer_private x on x.organizer_id = o.id
     where ${clause}
     -- Anything with a date on it comes first, because a commitment made
     -- is the only thing here that can be missed. Then the ones already
     -- in play, then everything untouched. Carried over from the CRM
     -- list, which got this right.
     ${order}
     limit ${PAGE_SIZE} offset ${offset}
  `;

  const [{ total }] = await sql<{ total: number }[]>`
    select count(*)::int as total
      from organizers o
      left join organizer_private x on x.organizer_id = o.id
     where ${clause}
  `;

  return { rows: [...rows], total, page, lastPage: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** The four numbers that answer "where am I" before any filtering. */
export async function organizerCounts() {
  if (!(await isSignedIn())) {
    return { total: 0, contactable: 0, working: 0, review: 0, with_events: 0 };
  }
  const [row] = await sql<{
    total: number; contactable: number; working: number;
    review: number; with_events: number;
  }[]>`
    select count(*)::int as total,
           count(*) filter (
             where coalesce(x.phone,'') <> '' or coalesce(x.email,'') <> ''
                or coalesce(o.contact_email,'') <> ''
           )::int as contactable,
           count(*) filter (
             where coalesce(x.status,'prospect') not in ('prospect','not_a_fit')
           )::int as working,
           count(*) filter (where coalesce(x.needs_review,false))::int as review,
           count(*) filter (
             where exists (select 1 from events e where e.organizer_id = o.id)
           )::int as with_events
      from organizers o
      left join organizer_private x on x.organizer_id = o.id
  `;
  return row;
}

/** States that actually appear, with counts, for the filter dropdown. */
/**
 * Every Type already used, most common first, for the type-and-search
 * picker on the organizer page (Tom, 21 Nov). Picking from what exists
 * keeps "Parks & Rec" from also turning up as "parks and recreation".
 */
export async function organizerCategories() {
  if (!(await isSignedIn())) return [];
  const rows = await sql<{ category: string; n: number }[]>`
    select trim(category) as category, count(*)::int as n
      from organizer_private
     where nullif(trim(category), '') is not null
     group by trim(category)
     order by n desc, trim(category)
  `;
  return [...rows];
}

export async function organizerStates() {
  if (!(await isSignedIn())) return [];
  const rows = await sql<{ state: string; n: number }[]>`
    select state, count(*)::int as n
      from organizers
     where state is not null
     group by state
     order by state
  `;
  return [...rows];
}


/* ---------------------------------------------------------------------
 * The organizer profile: one screen for one organization
 * -------------------------------------------------------------------*/

/** '' from a form input means "empty", which in the database is null. */
function orNull(v: string | undefined): string | null {
  const t = (v ?? '').trim();
  return t === '' ? null : t;
}

/**
 * What is wrong with a profile form, or null. Shared by Save and by
 * "+ New organization", which must refuse before it writes anything.
 */
function profileProblem(f: OrganizerProfileForm): string | null {
  // organizers.state is guarded by a two-letter check constraint, so a
  // half-typed "Mis" has to be refused here rather than blow up as a
  // database error the form cannot explain.
  const state = orNull(f.state)?.toUpperCase() ?? null;
  if (state !== null && !/^[A-Z]{2}$/.test(state)) {
    return 'State must be the two-letter code, like MO.';
  }
  if (!ORGANIZER_STATUSES.includes(f.status as (typeof ORGANIZER_STATUSES)[number])) {
    return 'That is not one of the five statuses.';
  }
  // '' means not yet judged. 0 is a decision, so it must survive as 0.
  const raw = (f.confidence_score ?? '').trim();
  const score = raw === '' ? null : Number(raw);
  if (score !== null && (!Number.isInteger(score) || score < 0 || score > 5)) {
    return 'Confidence has to be one of the six steps.';
  }
  const due = orNull(f.next_action_on);
  if (due !== null && !/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    return 'The next-action date needs to be a real date.';
  }
  return null;
}

/** Everything one organization is: public record, private record, people. */
export async function organizerFull(id: string) {
  if (!(await isSignedIn())) return null;

  const [row] = await sql<Array<Record<string, unknown>>>`
    select o.id, o.slug, o.name, o.city, o.state, o.website_url, o.contact_email,
           coalesce(x.status, 'prospect')  as status,
           coalesce(x.sports, 'unknown')   as sports,
           x.sport_slugs, x.surface_slugs,
           x.category, x.address, x.postal_code, x.courts, x.offerings,
           x.booking_platform, x.phone, x.email,
           x.instagram, x.facebook, x.tiktok, x.social,
           coalesce((to_jsonb(x)->>'show_email_public')::boolean, false) as show_email_public,
           x.status_note, x.next_action, x.next_action_on::text,
           x.notes, x.confidence_score, x.verified_at::text, x.last_contacted_at::text,
           x.legacy_status, coalesce(x.needs_review, false) as needs_review,
           coalesce(x.origin, 'manual') as origin
      from organizers o
      left join organizer_private x on x.organizer_id = o.id
     where o.id = ${id}`;
  if (!row) return null;

  const contacts = await sql<OrganizerContact[]>`
    select id, name, title, email, phone, notes, is_primary
      from organizer_contacts
     where organizer_id = ${id}
     order by is_primary desc, created_at`;

  return { row, contacts: [...contacts] };
}

/**
 * Save the whole profile.
 *
 * Writes the five public fields to `organizers` and the rest to
 * `organizer_private`, upserting the latter because an organizer created
 * by the event form has no private row yet.
 */
export async function saveOrganizerProfile(
  id: string,
  f: OrganizerProfileForm,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };

  const name = f.name.trim();
  if (!name) return { ok: false, message: 'An organization needs a name.' };

  const problem = profileProblem(f);
  if (problem) return { ok: false, message: problem };
  const state = orNull(f.state)?.toUpperCase() ?? null;
  const raw = (f.confidence_score ?? '').trim();
  const score = raw === '' ? null : Number(raw);
  const due = orNull(f.next_action_on);

  await sql`
    update organizers set
      name          = ${name},
      city          = ${orNull(f.city)},
      state         = ${state},
      website_url   = ${orNull(f.website_url)},
      contact_email = ${orNull(f.contact_email)},
      updated_at    = now()
    where id = ${id}`;

  // Empty array means "checked, runs none", which is not a real state.
  // Null means nobody has looked, which is where 1,310 rows start.
  const sports = f.sport_slugs.length ? f.sport_slugs : null;
  const surfaces = f.surface_slugs.length ? f.surface_slugs : null;

  const showEmailPublic = !!f.show_email_public && !!orNull(f.email);

  await sql`
    insert into organizer_private (
      organizer_id, category, sport_slugs, surface_slugs, address, postal_code, courts,
      booking_platform, phone, email, instagram, facebook, tiktok, social,
      status, status_note, next_action, next_action_on, notes, confidence_score, origin
    ) values (
      ${id}, ${orNull(f.category)}, ${sports}, ${surfaces}, ${orNull(f.address)},
      ${orNull(f.postal_code)}, ${orNull(f.courts)},
      ${orNull(f.booking_platform)}, ${orNull(f.phone)}, ${orNull(f.email)},
      ${orNull(f.instagram)}, ${orNull(f.facebook)}, ${orNull(f.tiktok)},
      ${orNull(f.social)?.slice(0, 500) ?? null},
      ${f.status}, ${orNull(f.status_note)}, ${orNull(f.next_action)},
      ${due}, ${orNull(f.notes)}, ${score}, 'manual'
    )
    on conflict (organizer_id) do update set
      category = excluded.category,
      sport_slugs = excluded.sport_slugs, surface_slugs = excluded.surface_slugs,
      address = excluded.address, postal_code = excluded.postal_code,
      courts = excluded.courts,
      booking_platform = excluded.booking_platform,
      phone = excluded.phone, email = excluded.email,
      instagram = excluded.instagram, facebook = excluded.facebook,
      tiktok = excluded.tiktok, social = excluded.social,
      status = excluded.status, status_note = excluded.status_note,
      -- After 042 the next action belongs to organizer_tasks (a trigger
      -- mirrors the earliest open one here), so the form must not overwrite it.
      next_action = case when to_regclass('public.organizer_tasks') is null
                         then excluded.next_action else organizer_private.next_action end,
      next_action_on = case when to_regclass('public.organizer_tasks') is null
                            then excluded.next_action_on else organizer_private.next_action_on end,
      notes = excluded.notes,
      confidence_score = excluded.confidence_score,
      -- Saving the profile by hand IS the verification. Same rule the
      -- CRM form already used.
      verified_at = now(),
      updated_at = now()
    returning (xmax = 0) as inserted`
    .then(async ([r]) => {
      // A brand-new organization's next action becomes its first task (042).
      if (r?.inserted && orNull(f.next_action)) {
        await sql`insert into organizer_tasks (organizer_id, title, due_on)
                  values (${id}, ${orNull(f.next_action)!.slice(0, 200)}, ${due})`.catch(() => undefined);
      }
    });

  // 041: separate, so a save before the migration still goes through.
  await sql`update organizer_private set show_email_public = ${showEmailPublic} where organizer_id = ${id}`
    .catch(() => undefined);

  revalidatePath(`/admin/organizers/${id}`);
  revalidatePath('/admin/organizers');
  revalidatePath('/');
  return { ok: true, message: 'Saved and marked verified.' };
}

/** Add another person. The first one added becomes the primary. */
export async function addOrganizerContact(
  organizerId: string,
  f: {
    name: string; title?: string; email?: string; phone?: string;
    notes?: string; is_primary?: boolean;
  },
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const name = f.name.trim();
  if (!name) return { ok: false, message: 'A contact needs a name.' };

  const [{ n }] = await sql<{ n: number }[]>`
    select count(*)::int as n from organizer_contacts where organizer_id = ${organizerId}`;

  // The first person added is the primary by default -- an organization
  // with contacts and nobody marked is a gap you would only notice on a
  // call. After that it is a deliberate choice on the form.
  const primary = f.is_primary === true || n === 0;

  // Only one primary is allowed, so the old one is stood down first;
  // setting the new one first would be rejected by the database.
  if (primary) {
    await sql`
      update organizer_contacts set is_primary = false
       where organizer_id = ${organizerId} and is_primary`;
  }

  await sql`
    insert into organizer_contacts (organizer_id, name, title, email, phone, notes, is_primary)
    values (${organizerId}, ${name}, ${orNull(f.title)}, ${orNull(f.email)},
            ${orNull(f.phone)}, ${orNull(f.notes)}, ${primary})`;

  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: `${name} added${primary ? ' as primary contact' : ''}.` };
}

export async function saveOrganizerContact(
  contactId: string,
  f: { name: string; title?: string; email?: string; phone?: string; notes?: string },
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const name = f.name.trim();
  if (!name) return { ok: false, message: 'A contact needs a name.' };

  const rows = await sql<{ organizer_id: string }[]>`
    update organizer_contacts set
      name = ${name}, title = ${orNull(f.title)}, email = ${orNull(f.email)},
      phone = ${orNull(f.phone)}, notes = ${orNull(f.notes)}, updated_at = now()
    where id = ${contactId}
    returning organizer_id`;
  if (rows.length === 0) return { ok: false, message: 'That contact no longer exists.' };

  revalidatePath(`/admin/organizers/${rows[0].organizer_id}`);
  return { ok: true, message: 'Saved.' };
}

export async function deleteOrganizerContact(
  contactId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };

  const rows = await sql<{ organizer_id: string; was_primary: boolean }[]>`
    delete from organizer_contacts where id = ${contactId}
    returning organizer_id, is_primary as was_primary`;
  if (rows.length === 0) return { ok: false, message: 'That contact no longer exists.' };

  // Never leave an organization with contacts but nobody marked primary.
  if (rows[0].was_primary) {
    await sql`
      update organizer_contacts set is_primary = true
       where id = (select id from organizer_contacts
                    where organizer_id = ${rows[0].organizer_id}
                    order by created_at limit 1)`;
  }

  revalidatePath(`/admin/organizers/${rows[0].organizer_id}`);
  return { ok: true, message: 'Contact removed.' };
}

/**
 * Promote someone to primary.
 *
 * Clears the old primary first: the database allows only one per
 * organization, so setting the new one first would be rejected.
 */
export async function makeContactPrimary(
  organizerId: string,
  contactId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };

  await sql`
    update organizer_contacts set is_primary = false
     where organizer_id = ${organizerId} and is_primary and id <> ${contactId}`;
  await sql`
    update organizer_contacts set is_primary = true
     where id = ${contactId} and organizer_id = ${organizerId}`;

  revalidatePath(`/admin/organizers/${organizerId}`);
  return { ok: true, message: 'Primary contact changed.' };
}


/**
 * Create a venue from a Google place and link it to this organizer.
 *
 * Tom, 9 Nov: Stratman Sports has no venue at all, so the picker above
 * has nothing to offer -- it can only link venues that already exist.
 * The venue has to be creatable at the moment you learn about it, which
 * is on the call, not later through the event form.
 *
 * Created from Google rather than typed, so it starts life on an exact
 * pin. Every one of the 172 venues already in this database sits on an
 * approximate one because they were hand-entered, and nothing about a
 * wrong pin is visible until a player follows a map.
 */
export async function createVenueFromPlace(
  organizerId: string,
  place: {
    name: string; place_id: string; business_status: string; place_types: string[];
    address_line: string; city: string; state: string; postal_code: string;
    latitude: number | null; longitude: number | null;
  },
): Promise<{ ok: boolean; message: string }> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };

  const name = place.name?.trim();
  const city = place.city?.trim();
  if (!name) return { ok: false, message: 'That place has no name to save.' };
  if (!city) return { ok: false, message: 'That place has no city, so it cannot be saved.' };

  // venues.state is a two-letter code. A full name quietly truncated to
  // two letters passes a length check and is not a state -- "Texas"
  // became "TE" once already.
  const raw = (place.state ?? '').trim();
  const state = /^[A-Za-z]{2}$/.test(raw)
    ? raw.toUpperCase()
    : STATES[raw.toLowerCase()] ?? null;
  if (!state) {
    return { ok: false, message: `Could not read a state from “${raw || 'nothing'}”.` };
  }

  // A shared place id is proof two records are the same place, which a
  // name match can never be. Reuse beats creating a second Stratman.
  if (place.place_id) {
    const [existing] = await sql<{ id: string; name: string }[]>`
      select id, name from venues where google_place_id = ${place.place_id} limit 1`;
    if (existing) {
      const res = await linkVenue(organizerId, existing.id);
      return res.ok
        ? { ok: true, message: `${existing.name} was already in the database — linked, not duplicated.` }
        : res;
    }
  }

  const hasPin = typeof place.latitude === 'number' && typeof place.longitude === 'number';

  const [venue] = await sql<{ id: string }[]>`
    insert into venues (
      name, address_line, city, state, postal_code,
      latitude, longitude, geo_precision, geocoded_at,
      google_place_id, business_status, place_types
    ) values (
      ${name}, ${place.address_line?.trim() || null}, ${city}, ${state},
      ${place.postal_code?.trim() || null},
      ${hasPin ? place.latitude : null}, ${hasPin ? place.longitude : null},
      ${hasPin ? 'exact' : 'unknown'}, ${hasPin ? new Date() : null},
      ${place.place_id || null}, ${place.business_status || null},
      ${place.place_types?.length ? place.place_types : null}
    )
    returning id`;

  await sql`
    insert into organizer_venues (organizer_id, venue_id, source)
    values (${organizerId}, ${venue.id}, 'stated')
    on conflict (organizer_id, venue_id) do update set source = 'stated'`;

  // Their first venue is their home venue until told otherwise -- an
  // organizer with exactly one venue and no home marked is a gap you
  // would only notice later.
  await sql`
    update organizer_venues set is_home = true
     where organizer_id = ${organizerId} and venue_id = ${venue.id}
       and not exists (
         select 1 from organizer_venues
          where organizer_id = ${organizerId} and is_home and venue_id <> ${venue.id})`;

  revalidatePath(`/admin/organizers/${organizerId}`);
  revalidatePath('/admin/venues');
  revalidatePath('/');

  return {
    ok: true,
    message: hasPin
      ? `${name} created on an exact pin and linked.`
      : `${name} created and linked, but Google returned no coordinates.`,
  };
}

/**
 * Move every event one organizer ran at one venue onto another venue.
 *
 * Tom, 30 Nov: Chucktown Volleyball's 20 events from the 2022 import sit on
 * a venue called just "Charleston" -- the spreadsheet named a city, not a
 * park -- and they all belong at Gahagan Park. Twenty one-at-a-time edits
 * is the wrong tool, and a venue merge is too blunt when other organizers
 * might share the record. This moves only THIS organizer's events.
 *
 * `fromVenueId` null means "the events with no venue at all".
 *
 * The target is either a venue we already hold, or a place picked from
 * Google, which is created (with its exact pin) or reused by place id.
 *
 * Afterwards, so the systems agree:
 *   - the organizer is linked to the new venue (home if they had none);
 *   - an inferred link to the old venue is dropped once none of their
 *     events are left there -- a link a person STATED is left alone;
 *   - the answer says whether the old venue is now empty, so the screen
 *     can offer to delete it.
 */
export async function moveOrganizerEvents(input: {
  organizerId: string;
  fromVenueId: string | null;
  to:
    | { kind: 'existing'; venueId: string }
    | {
        kind: 'place';
        place: {
          name: string; place_id: string; business_status: string; place_types: string[];
          address_line: string; city: string; state: string; postal_code: string;
          latitude: number | null; longitude: number | null;
        };
      };
}): Promise<{
  ok: boolean;
  message: string;
  moved?: number;
  emptied?: { id: string; name: string } | null;
}> {
  if (!(await isSignedIn())) return { ok: false, message: 'Sign in first.' };
  const uuid = /^[0-9a-f-]{36}$/i;
  if (!uuid.test(input.organizerId)) return { ok: false, message: 'Unknown organizer.' };
  if (input.fromVenueId && !uuid.test(input.fromVenueId)) return { ok: false, message: 'Unknown venue.' };

  // ---- where they are going ----
  let toId: string;
  if (input.to.kind === 'existing') {
    if (!uuid.test(input.to.venueId)) return { ok: false, message: 'Pick a venue to move them to.' };
    toId = input.to.venueId;
  } else {
    const made = await createVenueFromPlace(input.organizerId, input.to.place);
    if (!made.ok) return { ok: false, message: made.message };
    const [row] = await sql<{ id: string }[]>`
      select id from venues where google_place_id = ${input.to.place.place_id} limit 1`;
    if (!row) return { ok: false, message: 'Google gave that place, but it could not be saved.' };
    toId = row.id;
  }
  if (toId === input.fromVenueId) return { ok: false, message: 'They are already at that venue.' };

  const [to] = await sql<{ name: string }[]>`select name from venues where id = ${toId}`;
  if (!to) return { ok: false, message: 'That venue no longer exists.' };

  // ---- move ----
  const moved = await sql`
    update events set venue_id = ${toId}, updated_at = now()
     where organizer_id = ${input.organizerId}
       and venue_id is not distinct from ${input.fromVenueId}`;
  const n = moved.count ?? 0;
  if (n === 0) return { ok: false, message: 'Nothing to move — those events have already gone.' };

  // ---- keep the organizer's venue list true ----
  await sql`
    insert into organizer_venues (organizer_id, venue_id, source, is_home)
    values (
      ${input.organizerId}, ${toId}, 'event',
      not exists (select 1 from organizer_venues
                   where organizer_id = ${input.organizerId} and is_home)
    )
    on conflict (organizer_id, venue_id) do nothing`;

  let emptied: { id: string; name: string } | null = null;
  if (input.fromVenueId) {
    // The old home, if it was one, passes to the new venue rather than
    // leaving them with none.
    const [dropped] = await sql<{ is_home: boolean }[]>`
      delete from organizer_venues
       where organizer_id = ${input.organizerId}
         and venue_id = ${input.fromVenueId}
         and source = 'event'
      returning is_home`;
    if (dropped?.is_home) {
      await sql`
        update organizer_venues set is_home = true
         where organizer_id = ${input.organizerId} and venue_id = ${toId}
           and not exists (select 1 from organizer_venues
                            where organizer_id = ${input.organizerId} and is_home)`;
    }

    const [left] = await sql<{ id: string; name: string; events: number; links: number }[]>`
      select v.id, v.name,
             (select count(*)::int from events e where e.venue_id = v.id) as events,
             (select count(*)::int from organizer_venues ov where ov.venue_id = v.id) as links
        from venues v where v.id = ${input.fromVenueId}`;
    if (left && left.events === 0) emptied = { id: left.id, name: left.name };
  }

  // Revalidating re-renders this page the moment the action returns, which
  // removes the venue group -- and with it the "delete the empty venue?"
  // question before anyone can answer it (found 30 Nov, on Chucktown).
  // So when that question is coming, the refresh waits for the answer:
  // deleteVenue revalidates on its own, and "Keep it" calls finishMove.
  if (!emptied) revalidateAfterMove(input.organizerId);

  return {
    ok: true,
    moved: n,
    emptied,
    message: `Moved ${n} ${n === 1 ? 'event' : 'events'} to ${to.name}.`,
  };
}

function revalidateAfterMove(organizerId: string) {
  revalidatePath(`/admin/organizers/${organizerId}`);
  revalidatePath('/admin/venues');
  revalidatePath('/');
}

/** "Keep it" after a move: the refresh moveOrganizerEvents held back. */
export async function finishMove(organizerId: string): Promise<void> {
  if (!(await isSignedIn())) return;
  if (!/^[0-9a-f-]{36}$/i.test(organizerId)) return;
  revalidateAfterMove(organizerId);
}
