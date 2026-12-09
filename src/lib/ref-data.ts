import { sql } from './db';
import type { OrganizerVenueLink } from './organizer-venue-options';

export interface RefOption {
  slug: string;
  name: string;
}

/**
 * A format carries its gender and team size, because in this schema a
 * format IS a gender and a headcount — "Men's Doubles" is one row, not two
 * fields. The bracket builder needs both: gender to group the choices, team
 * size to label them in Tom's vocabulary (Doubles 2v2, Triples 3v3) rather
 * than repeating the gender in every button.
 */
export interface FormatRefOption extends RefOption {
  gender: string;
  team_size: number | null;
  // False for formats retired by 012 — blind-draw and
  // king-queen-of-the-beach, which sub_formats replaces. They are still
  // returned, because an event that already uses one must stay editable;
  // the builder hides them unless a bracket already references them.
  is_active: boolean;
}

/**
 * Blind Draw, KOB and QOB — a property of the bracket, not a format of
 * its own. See 012_sub_formats.sql for why that reversed on 18 Oct.
 */
export interface SubFormatRefOption extends RefOption {
  registers_as: 'individual' | 'partner';
  requires_surface: string | null;
  requires_gender: string | null;
  is_common?: boolean;
}

/** Surfaces, formats, sub-formats and divisions available for one sport. */
export async function loadRefOptions(sportSlug: string) {
  const [surfaces, formats, subFormats, divisions] = await Promise.all([
    sql<RefOption[]>`
      select s.slug, s.name from surfaces s
      join sports sp on sp.id = s.sport_id
      where sp.slug = ${sportSlug} order by s.display_order`,
    sql<FormatRefOption[]>`
      select f.slug, f.name, f.gender, f.team_size, f.is_active from formats f
      join sports sp on sp.id = f.sport_id
      where sp.slug = ${sportSlug} order by f.display_order`,
    // is_common arrived in 038; before it runs every sub-format is a chip.
    sql<SubFormatRefOption[]>`
      select sf.slug, sf.name, sf.registers_as, sf.requires_surface, sf.requires_gender, sf.is_common
      from sub_formats sf
      join sports sp on sp.id = sf.sport_id
      where sp.slug = ${sportSlug} order by sf.display_order, sf.name`.catch(
      () => sql<SubFormatRefOption[]>`
        select sf.slug, sf.name, sf.registers_as, sf.requires_surface, sf.requires_gender
        from sub_formats sf
        join sports sp on sp.id = sf.sport_id
        where sp.slug = ${sportSlug} order by sf.display_order`,
    ),
    sql<RefOption[]>`
      select d.slug, d.name from divisions d
      join sports sp on sp.id = d.sport_id
      where sp.slug = ${sportSlug} order by d.display_order`,
  ]);

  return {
    surfaces: [...surfaces],
    formats: [...formats],
    subFormats: [...subFormats],
    divisions: [...divisions],
  };
}

export interface VenueRefOption {
  id: string;
  name: string;
  address_line: string | null;
  city: string;
  state: string;
  postal_code: string | null;
  /** Google's id for the place, when the venue was ever looked up there. */
  google_place_id: string | null;
  event_count: number;
}

/**
 * Every venue, for the submission form's picker.
 *
 * Loaded whole rather than searched over the wire: there are a few
 * hundred, which is a small payload and makes filtering instant as you
 * type. If this ever reaches a few thousand it should become a server
 * lookup - but a round trip per keystroke for 165 rows would be slower
 * and worse.
 *
 * event_count breaks ties: when two venues match equally well, the one
 * that has actually hosted events is the one being looked for.
 */
export async function loadVenueOptions(): Promise<VenueRefOption[]> {
  const rows = await sql<VenueRefOption[]>`
    select v.id, v.name, v.address_line, v.city, v.state, v.postal_code, v.google_place_id,
           (select count(*)::int from events e where e.venue_id = v.id) as event_count
      from venues v
     order by v.name`;
  return [...rows];
}

export interface OrganizerRefOption {
  id: string;
  name: string;
  contact_email: string | null;
  event_count: number;
  last_event: string | null;
  /** Where they most recently ran something, to tell two similar names apart. */
  last_city: string | null;
  last_state: string | null;
  /** The venues they use (organizer_venues), so picking them on the event
   *  form can offer those first. Tom, 30 Nov. */
  venues: OrganizerVenueLink[];
}

/**
 * Every organizer, for the submission form's picker.
 *
 * The cure for the disease the merge tools treat. saveEvent matches an
 * organizer by slug, so typing "Angry Dragons" where "Angry Dragon
 * Volleyball" already exists mints a new record and splits the history
 * in two. Offering the existing one is how that stops happening - by
 * Tom, and by an organizer submitting their own event later.
 *
 * event_count and the most recent city are both here to tell near
 * duplicates apart: between two similar names, the one with 36 events in
 * Jonesboro is obviously the real one.
 */
export async function loadOrganizerOptions(): Promise<OrganizerRefOption[]> {
  const rows = await sql<OrganizerRefOption[]>`
    select o.id, o.name, o.contact_email,
           count(e.id)::int       as event_count,
           max(e.starts_on)::text as last_event,
           (select v.city  from events e2 join venues v on v.id = e2.venue_id
             where e2.organizer_id = o.id order by e2.starts_on desc limit 1) as last_city,
           (select v.state from events e2 join venues v on v.id = e2.venue_id
             where e2.organizer_id = o.id order by e2.starts_on desc limit 1) as last_state,
           coalesce((
             select json_agg(json_build_object(
                      'venue_id', ov.venue_id,
                      'is_home', ov.is_home,
                      'source', ov.source,
                      'events_here', (select count(*)::int from events e3
                                       where e3.organizer_id = o.id and e3.venue_id = ov.venue_id)))
               from organizer_venues ov
              where ov.organizer_id = o.id), '[]'::json) as venues
      from organizers o
      left join events e on e.organizer_id = o.id
     group by o.id, o.name, o.contact_email
     order by o.name`;
  return [...rows];
}

export interface RefRow {
  id: string;
  slug: string;
  name: string;
  sport_slug: string;
  sport_name: string;
}

/**
 * Everything a player can express a preference about, with ids.
 *
 * Grouped by sport because surfaces, formats and divisions all belong to
 * one, and a pickleball player should never be offered "Grass" — the
 * vocabulary comes from the same tables the event filters use, so the two
 * can never drift apart.
 */
export type LaunchStatus = 'live' | 'next' | 'coming_soon';

export interface PreferenceSport {
  id: string;
  slug: string;
  name: string;
  launch_status: LaunchStatus;
}

/** A format carries its gender, so the profile can hide the other one's. */
export interface PreferenceFormat extends RefRow {
  gender: 'mens' | 'womens' | 'coed' | 'reverse_coed' | 'open';
}

/** A division carries its plain-English descriptor ("BB" means nothing alone). */
export interface PreferenceDivision extends RefRow {
  descriptor: string | null;
}

/**
 * Everything the player profile's "What you play" offers.
 *
 * Every sport with a launch status (025): live and next get their own
 * questions; coming-soon sports are ticked for demand only. Retired formats
 * and divisions (is_active = false) are left out — they used to show here
 * because this query never checked (Tom, 15 Nov).
 */
export async function loadPreferenceOptions() {
  const [sports, surfaces, formats, divisions] = await Promise.all([
    sql<PreferenceSport[]>`
      select id, slug, name, launch_status from sports
       order by case launch_status when 'live' then 0 when 'next' then 1 else 2 end,
                display_order, name`,
    sql<RefRow[]>`
      select s.id, s.slug, s.name, sp.slug as sport_slug, sp.name as sport_name
        from surfaces s join sports sp on sp.id = s.sport_id
       order by sp.display_order, s.display_order`,
    sql<PreferenceFormat[]>`
      select f.id, f.slug, f.name, f.gender, sp.slug as sport_slug, sp.name as sport_name
        from formats f join sports sp on sp.id = f.sport_id
       where f.is_active
       order by sp.display_order, f.display_order`,
    sql<PreferenceDivision[]>`
      select d.id, d.slug, d.name, d.descriptor, sp.slug as sport_slug, sp.name as sport_name
        from divisions d join sports sp on sp.id = d.sport_id
       where d.is_active
       order by sp.display_order, d.display_order`,
  ]);

  return {
    sports: [...sports],
    surfaces: [...surfaces],
    formats: [...formats],
    divisions: [...divisions],
  };
}

/** How many players ticked each sport, most first — what to add next. */
export async function loadSportDemand() {
  const rows = await sql<{ name: string; launch_status: LaunchStatus; players: number }[]>`
    select sp.name, sp.launch_status, count(a.account_id)::int as players
      from sports sp
      left join athlete_sports a on a.sport_id = sp.id
     group by sp.id, sp.name, sp.launch_status
     order by count(a.account_id) desc, sp.name`;
  return [...rows];
}

/**
 * Just the sports and their surfaces, for the organizer profile.
 *
 * loadPreferenceOptions returns formats and divisions too, which the
 * organizer screen has no use for. Same tables, same ordering, so the
 * pickers can never drift from the vocabulary the events use.
 */
export async function loadSportSurfaceOptions() {
  const [sports, surfaces] = await Promise.all([
    sql<{ slug: string; name: string }[]>`
      select slug, name from sports where is_active order by display_order, name`,
    sql<{ slug: string; name: string; sport_slug: string }[]>`
      select s.slug, s.name, sp.slug as sport_slug
        from surfaces s join sports sp on sp.id = s.sport_id
       order by sp.display_order, s.display_order`,
  ]);
  return { sports: [...sports], surfaces: [...surfaces] };
}
