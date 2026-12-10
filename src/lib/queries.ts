import { currentPrice, sortTiers, todayEastern } from './price-tiers';
import { sql } from './db';
import { boundingBox, geocode } from './geocode';
import { today } from './dates';
import { parseFilters } from './search-params';
import type {
  DiscoveryEvent,
  FacetOption,
  Facets,
  SearchFilters,
  SearchResult,
} from './types';

export const PAGE_SIZE = 24;

type Frag = ReturnType<typeof sql>;

function andAll(parts: Frag[]): Frag {
  return parts.reduce((acc, part) => sql`${acc} and ${part}`);
}

/**
 * "Is this event on between `from` and `to`?" -- the one date test every
 * public list uses. Added 10 Nov 2026 with leagues in search.
 *
 * A tournament is on if it starts in the window. A league is on if it
 * PLAYS a night in the window: a Tuesday league that began in October is
 * still on next Tuesday, and is not on "this weekend" even though its
 * season spans it. Before this, every list tested `starts_on >= today`,
 * so a league vanished from search the day after its first night and
 * stayed gone for the rest of its season.
 *
 * A league with no stored nights (none yet, but an import could make one)
 * falls back to the tournament test rather than disappearing.
 */
function playsBetween(from: string, to: string | null): Frag {
  const upper = (col: Frag) => (to ? sql`${col} <= ${to}` : sql`true`);
  return sql`(case
    when event_type in ('league', 'open_play') and cardinality(league_nights) > 0 then exists (
      select 1 from unnest(league_nights) as n(night)
      where n.night >= ${from} and ${upper(sql`n.night`)}
    )
    else starts_on >= ${from} and ${upper(sql`starts_on`)}
  end)`;
}

/**
 * The date a list should sort an event by: a league's next night, anything
 * else's start. Without it an underway league, whose start is in the
 * past, would sit at the top of every date-sorted list forever.
 */
function nextOn(from: string): Frag {
  return sql`(case
    when event_type in ('league', 'open_play') and cardinality(league_nights) > 0 then coalesce(
      (select min(n.night) from unnest(league_nights) as n(night) where n.night >= ${from}),
      starts_on)
    else starts_on
  end)`;
}

/**
 * The Phase 1 discovery query.
 *
 * Location filtering runs a bounding box first so the planner can use the
 * (latitude, longitude) index, then refines with a true great-circle
 * distance. Facet counts are computed over the date + location + sport
 * scope, so the numbers beside each checkbox tell you what you would get
 * if you ticked it, rather than collapsing to zero as you narrow.
 */
/**
 * The WHERE clause behind a search, shared by the results list and the
 * homepage map (10 Nov 2026) so the two can never disagree: the number on
 * a state is exactly how many cards clicking it will show.
 *
 * `scopeWhere` is date + place + sport; facet counts are taken over it.
 * `fullWhere` adds the ticked boxes.
 */
async function buildSearchWhere(filters: SearchFilters) {
  const origin = filters.near ? await geocode(filters.near) : null;

  const scope: Frag[] = [sql`status = 'approved'`, sql`sport_slug = ${filters.sport}`];

  // A text search looks back as well as forward when asked to: someone
  // searching an event by name wants to know it exists, and "that was in
  // November" beats an empty page. Every other search is upcoming only.
  if (!filters.includePast) scope.push(playsBetween(filters.from ?? today(), filters.to));
  else if (filters.to) scope.push(sql`starts_on <= ${filters.to}`);

  // Free text over the three names a person might type. One box, because
  // nobody knows whether what they remember is the event, the organizer or
  // the venue — "Volleyball Beach" happens to be two of the three.
  //
  // ILIKE with wildcards both ends, so "turkey trot" finds "Anti-Turkey
  // Trot". No typo tolerance: that needs pg_trgm and is a later decision,
  // not a silent approximation now.
  if (filters.q) {
    // Loose matching, Tom's request on 27 Oct: "nshl vlly" should find
    // "Nashville Volleyball". People drop vowels when they half-remember
    // a name, and a strict substring match punishes them for it.
    //
    // Each word becomes a subsequence pattern - n%s%h%l - so its letters
    // must appear in order but need not be adjacent. Words are ANDed and
    // may land in different fields, so "nashville grass" matches an event
    // named for the city at a venue named for the surface.
    //
    // CITY is in the list, added 27 Oct. Without it "Austin" could not
    // find an Austin event whose venue happens to be called ATX Beach,
    // while it DID match "USA Volleyball Adult Grass National
    // Championship" letter by letter. Exactly backwards, and the kind of
    // thing only testing with real data shows.
    //
    // This is deliberately loose and will catch rows a person did not
    // mean; the ordering below puts the ones they did mean on top. Six
    // words is plenty, and the cap stops a pasted paragraph becoming
    // thirty LIKEs.
    const esc = (t: string) => t.replace(/[%_\\]/g, (c) => `\\${c}`);
    for (const token of filters.q.trim().split(/\s+/).filter(Boolean).slice(0, 6)) {
      const loose = `%${esc(token).split('').join('%')}%`;
      scope.push(sql`(
        name ilike ${loose}
        or coalesce(organizer_name, '') ilike ${loose}
        or coalesce(venue_name, '') ilike ${loose}
        or coalesce(city, '') ilike ${loose}
      )`);
    }
  }

  // A state chosen on the Communities map narrows the same scope the date
  // and location filters use, so the facet counts beside each checkbox stay
  // truthful within that state.
  if (filters.state) scope.push(sql`state = ${filters.state}`);

  if (origin) {
    const box = boundingBox(origin.lat, origin.lng, filters.radius);
    scope.push(sql`
      latitude is not null
      and latitude between ${box.minLat} and ${box.maxLat}
      and longitude between ${box.minLng} and ${box.maxLng}
      and miles_between(${origin.lat}, ${origin.lng}, latitude, longitude) <= ${filters.radius}
    `);
  }

  const selections: Frag[] = [];
  // Event type is a selection, not scope, so the Tournaments / Leagues
  // counts beside the checkboxes stay true when one of them is ticked.
  if (filters.types.length) selections.push(sql`event_type = any(${filters.types})`);
  if (filters.surfaces.length) selections.push(sql`surface_slugs && ${filters.surfaces}`);

  // Format, gender and division are not three independent properties of an
  // event — together they name ONE BRACKET. "Is there a Coed Quads BB
  // bracket here?" is the question a player is actually asking, and three
  // separate array-overlap tests cannot answer it: they match an event that
  // runs coed somewhere, quads somewhere and BB somewhere, which may be
  // three different brackets.
  //
  // So when two or more of the three are chosen, the filter asks
  // event_brackets for a single row satisfying all of them.
  //
  // Honest about today's precision: every bracket currently in the table
  // was derived by 004's backfill as the cross product of the event's flat
  // lists, so for now this returns the same rows the old test did. It has
  // to, because the source sheets state Sex, Format and Division(s) as
  // independent comma lists and genuinely never record which combinations
  // ran. The value is that precision arrives on its own the moment real
  // brackets land — organizer submissions record them per bracket — with
  // no further change here.
  const bracketTests: Frag[] = [];
  if (filters.formats.length) {
    // A format filter is chosen by team size — Doubles, Triples, Quads —
    // because who you play with is already the Gender filter's job.
    bracketTests.push(
      sql`coalesce('size-' || f.team_size::text, f.slug) = any(${filters.formats})`,
    );
  }
  if (filters.genders.length) bracketTests.push(sql`f.gender = any(${filters.genders})`);
  if (filters.divisions.length) bracketTests.push(sql`d.slug = any(${filters.divisions})`);

  // Surface became a property of the bracket on 21 Oct (013), so it joins
  // the same precision test: "grass coed doubles" should not match an event
  // whose coed doubles ran on sand and whose grass was something else.
  //
  // `b.surface_id is null` passes deliberately. Brackets imported before
  // 013, on events that listed more than one surface, genuinely do not
  // record which surface they ran on. Excluding them would silently drop
  // real events for want of a fact nobody ever wrote down; the event-level
  // test above still requires the event to have that surface at all.
  if (filters.surfaces.length) {
    bracketTests.push(sql`(b.surface_id is null or su.slug = any(${filters.surfaces}))`);
  }

  if (bracketTests.length > 1) {
    selections.push(sql`
      exists (
        select 1
        from event_brackets b
        join formats f on f.id = b.format_id
        left join divisions d on d.id = b.division_id
        left join surfaces su on su.id = b.surface_id
        where b.event_id = event_discovery.id
          and ${andAll(bracketTests)}
      )`);
  } else {
    // One axis on its own needs no join: the flattened arrays on the view
    // answer it directly and cheaply.
    if (filters.formats.length) {
      selections.push(sql`
        format_slugs && (
          select coalesce(array_agg(f.slug), '{}')
          from formats f
          join sports sp on sp.id = f.sport_id and sp.slug = ${filters.sport}
          where coalesce('size-' || f.team_size::text, f.slug) = any(${filters.formats})
        )`);
    }
    if (filters.genders.length) selections.push(sql`genders && ${filters.genders}`);
    if (filters.divisions.length) selections.push(sql`division_slugs && ${filters.divisions}`);
  }

  const scopeWhere = andAll(scope);
  const fullWhere = selections.length ? andAll([scopeWhere, ...selections]) : scopeWhere;

  return { origin, scopeWhere, fullWhere };
}

export async function searchEvents(filters: SearchFilters): Promise<SearchResult> {
  const { origin, scopeWhere, fullWhere } = await buildSearchWhere(filters);

  const distance = origin
    ? sql`miles_between(${origin.lat}, ${origin.lng}, latitude, longitude)`
    : sql`null::double precision`;

  // 1 = the typed phrase sits in the event's name, 2 = in the organizer
  // or venue name, 3 = only the loose per-word match caught it.
  const phrase = filters.q
    ? `%${filters.q.trim().replace(/[%_\\]/g, (c) => `\\${c}`)}%`
    : '';
  const relevance = sql`case
    when name ilike ${phrase} then 1
    when coalesce(organizer_name, '') ilike ${phrase}
      or coalesce(venue_name, '') ilike ${phrase}
      or coalesce(city, '') ilike ${phrase} then 2
    else 3 end`;

  const when = filters.includePast ? sql`starts_on` : nextOn(filters.from ?? today());
  const order =
    filters.sort === 'distance' && origin
      ? sql`${distance} asc nulls last, ${when} asc`
      : filters.sort === 'price'
        ? sql`entry_fee_cents asc nulls last, ${when} asc`
        : filters.includePast
          ? // Looking back, so the most recent one is the one they mean.
            sql`starts_on desc, name asc`
          : filters.q
            ? // Loose matching casts a wide net, so rank before dating:
              // the whole phrase inside the event's own name is almost
              // certainly the one they typed, then the phrase anywhere
              // else, then everything the subsequence swept up.
              sql`${relevance} asc, ${when} asc, name asc`
            : sql`${when} asc, name asc`;

  const offset = (filters.page - 1) * PAGE_SIZE;

  const [rows, countRow, facets] = await Promise.all([
    sql<DiscoveryEvent[]>`
      select *, ${distance} as distance_miles
      from event_discovery
      where ${fullWhere}
      order by ${order}
      limit ${PAGE_SIZE} offset ${offset}`,
    sql<{ total: number }[]>`
      select count(*)::int as total from event_discovery where ${fullWhere}`,
    loadFacets(scopeWhere, filters.sport),
  ]);

  return {
    events: rows.map(normalise),
    total: countRow[0]?.total ?? 0,
    facets,
    page: filters.page,
    pageSize: PAGE_SIZE,
    origin: origin ? { label: origin.label, lat: origin.lat, lng: origin.lng } : null,
  };
}

/**
 * Facet options and counts for every upcoming event in a sport.
 *
 * The homepage filter panel needs the same checkboxes the search page has,
 * but nothing has been searched yet, so there is no result set to derive
 * them from. Running a whole `searchEvents` just to throw the rows away
 * would cost a page query and a count for nothing.
 */
export async function getFacetsForSport(sportSlug: string): Promise<Facets> {
  return loadFacets(
    andAll([
      sql`status = 'approved'`,
      sql`sport_slug = ${sportSlug}`,
      playsBetween(today(), null),
    ]),
    sportSlug,
  );
}

async function loadFacets(scopeWhere: Frag, sportSlug: string): Promise<Facets> {
  const [types, surfaces, formats, genders, divisions] = await Promise.all([
    sql<FacetOption[]>`
      with scoped as (select * from event_discovery where ${scopeWhere})
      select t.slug, t.slug as name, count(e.id)::int as count
      from (values ('tournament'),('league'),('open_play')) as t(slug)
      left join scoped e on e.event_type = t.slug
      group by t.slug
      order by array_position(array['tournament','league','open_play'], t.slug)`,
    sql<FacetOption[]>`
      with scoped as (select * from event_discovery where ${scopeWhere})
      select s.slug, s.name, count(e.id)::int as count
      from surfaces s
      join sports sp on sp.id = s.sport_id and sp.slug = ${sportSlug}
      left join scoped e on s.slug = any(e.surface_slugs)
      group by s.slug, s.name, s.display_order
      order by s.display_order`,
    // Formats collapse to team size. "Men's Doubles", "Women's Doubles",
    // "Coed Doubles" and "Reverse Coed Doubles" are one choice — Doubles —
    // and the Gender facet beside it says who is playing. A size with only
    // one format in it keeps its own name, so "King & Queen of the Beach"
    // and "Singles" do not get flattened into a meaningless "1".
    sql<FacetOption[]>`
      with scoped as (select * from event_discovery where ${scopeWhere})
      select
        coalesce('size-' || f.team_size::text, f.slug) as slug,
        case when count(distinct f.slug) = 1 then min(f.name)
             else coalesce(
               case min(f.team_size)
                 when 2 then 'Doubles' when 3 then 'Triples'
                 when 4 then 'Quads'   when 6 then 'Sixes'
               end, min(f.name))
        end as name,
        count(distinct e.id)::int as count
      from formats f
      join sports sp on sp.id = f.sport_id and sp.slug = ${sportSlug}
      left join scoped e on f.slug = any(e.format_slugs)
      group by coalesce('size-' || f.team_size::text, f.slug)
      order by min(f.display_order)`,
    sql<FacetOption[]>`
      with scoped as (select * from event_discovery where ${scopeWhere})
      select g.slug, g.slug as name, count(e.id)::int as count
      from (values ('mens'),('womens'),('coed'),('reverse_coed'),('open')) as g(slug)
      left join scoped e on g.slug = any(e.genders)
      group by g.slug
      order by array_position(
        array['mens','womens','coed','reverse_coed','open'], g.slug)`,
    // Division = competitive skill tier, in Tom's vocabulary. `is_active`
    // hides the three tiers retired by 004 (C, Recreational, Masters)
    // without deleting them, so the events that published them keep their
    // data while the picker only offers the current seven.
    sql<FacetOption[]>`
      with scoped as (select * from event_discovery where ${scopeWhere})
      select d.slug, d.name, d.descriptor, count(e.id)::int as count
      from divisions d
      join sports sp on sp.id = d.sport_id and sp.slug = ${sportSlug}
      left join scoped e on d.slug = any(e.division_slugs)
      where d.is_active
      group by d.slug, d.name, d.descriptor, d.display_order
      order by d.display_order`,
  ]);

  // A facet nobody is running is noise on the page, not a useful choice.
  const used = (xs: FacetOption[]) => xs.filter((x) => x.count > 0);
  return {
    types: used(types),
    surfaces: used(surfaces),
    formats: used(formats),
    genders: used(genders),
    divisions: used(divisions),
  };
}

export async function getEventBySlug(slug: string): Promise<DiscoveryEvent | null> {
  const [row] = await sql<DiscoveryEvent[]>`
    select *, null::double precision as distance_miles
    from event_discovery
    where slug = ${slug} and status in ('approved', 'archived')
    limit 1`;
  return row ? normalise(row) : null;
}

export async function getNearbyEvents(
  event: DiscoveryEvent,
  limit = 3,
): Promise<DiscoveryEvent[]> {
  if (event.latitude === null || event.longitude === null) return [];
  const rows = await sql<DiscoveryEvent[]>`
    select *, miles_between(${event.latitude}, ${event.longitude}, latitude, longitude) as distance_miles
    from event_discovery
    where status = 'approved'
      and id <> ${event.id}
      and ${playsBetween(today(), null)}
      and latitude is not null
      and miles_between(${event.latitude}, ${event.longitude}, latitude, longitude) <= 150
    order by distance_miles asc, ${nextOn(today())} asc
    limit ${limit}`;
  return rows.map(normalise);
}

export interface StateCount {
  state: string;
  upcoming: number;
  /** Everything ever listed there, used to mark a dormant community. */
  total: number;
  organizers: number;
}

/**
 * Per-state counts for the Communities map.
 *
 * `upcoming` drives the shading. `total` lets the map distinguish "no
 * volleyball here" from "there is a scene here, nothing on the calendar
 * right now", which is a real and useful difference to a player deciding
 * whether a state is worth watching.
 */
/**
 * Events per state, for the map.
 *
 * `upcoming` is what the map colours by. Since 10 Nov it is counted with
 * the search's own WHERE clause, so ticking "Leagues" or "Beach" on the
 * homepage recolours the map to exactly those events -- and an underway
 * league is counted, which the old `starts_on >= today` test missed.
 *
 * `total` stays everything ever listed there, unfiltered: it is what tells
 * a state with a scene but nothing matching apart from one with nothing.
 *
 * `filters.state` is ignored. The map is how a state gets chosen; counting
 * only the chosen one would grey out the rest of the country.
 */
export async function getStateCounts(
  sportSlug: string,
  filters?: SearchFilters,
): Promise<StateCount[]> {
  const f: SearchFilters = { ...(filters ?? parseFilters({})), sport: sportSlug, state: null, page: 1 };
  const { fullWhere } = await buildSearchWhere(f);
  const rows = await sql<StateCount[]>`
    select
      state,
      count(*) filter (where ${fullWhere})::int                       as upcoming,
      count(*)::int                                                   as total,
      count(distinct organizer_name) filter (where ${fullWhere})::int as organizers
    from event_discovery
    where status = 'approved' and sport_slug = ${sportSlug} and state is not null
    group by state`;
  return [...rows];
}

export interface VenueCluster {
  id: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  geo_precision: string;
  event_count: number;
  next_on: string;
  events: Array<{ slug: string; name: string; starts_on: string }>;
}

/**
 * Venues in one state that have upcoming events, for the zoomed state map.
 *
 * Grouped by venue rather than returned per event, because a weekly series
 * at one park is one pin with seven dates behind it, not seven pins stacked
 * on the same pixel.
 */
export async function getStateVenues(
  sportSlug: string,
  state: string,
): Promise<VenueCluster[]> {
  const rows = await sql<VenueCluster[]>`
    select
      v.id, v.name, v.city, v.latitude, v.longitude, v.geo_precision,
      count(e.id)::int as event_count,
      min(e.starts_on)  as next_on,
      json_agg(
        json_build_object('slug', e.slug, 'name', e.name, 'starts_on', e.starts_on)
        order by e.starts_on
      ) as events
    from venues v
    join events e on e.venue_id = v.id
    join sports sp on sp.id = e.sport_id
    where sp.slug = ${sportSlug}
      and v.state = ${state}
      and e.status = 'approved'
      and e.starts_on >= ${today()}
      and v.latitude is not null
      and v.longitude is not null
    group by v.id
    order by count(e.id) desc, min(e.starts_on) asc`;

  return rows.map((r) => ({
    ...r,
    next_on: asIsoDate(r.next_on),
    events: r.events.map((e) => ({ ...e, starts_on: asIsoDate(e.starts_on) })),
  }));
}

/** Venues in a state whose events cannot be placed on the map. */
export async function countUnmappedVenues(
  sportSlug: string,
  state: string,
): Promise<number> {
  const [row] = await sql<{ n: number }[]>`
    select count(distinct v.id)::int as n
    from venues v
    join events e on e.venue_id = v.id
    join sports sp on sp.id = e.sport_id
    where sp.slug = ${sportSlug}
      and v.state = ${state}
      and e.status = 'approved'
      and e.starts_on >= ${today()}
      and (v.latitude is null or v.longitude is null)`;
  return row?.n ?? 0;
}

export async function getActiveSports() {
  const rows = await sql<{ slug: string; name: string; is_active: boolean }[]>`
    select slug, name, is_active from sports
     -- Coming-soon sports collect demand on the profile only; they are not
     -- communities until they have events (025).
     where launch_status in ('live', 'next')
     order by display_order`;
  return [...rows];
}

/** Counts for the landing strip. Cheap enough to run on every request. */
export async function getSiteStats() {
  const [row] = await sql<{ events: number; states: number; organizers: number }[]>`
    select
      count(*)::int                                   as events,
      count(distinct state)::int                      as states,
      count(distinct organizer_name)::int             as organizers
    from event_discovery
    where status = 'approved' and ${playsBetween(today(), null)}`;
  return row ?? { events: 0, states: 0, organizers: 0 };
}

export function normalise(row: DiscoveryEvent): DiscoveryEvent {
  // A price schedule (038) means the fee shown is the one that applies
  // today; the regular price is kept beside it. Before 038 the column is
  // absent and nothing changes.
  const tiers = sortTiers(row.price_tiers);
  const regular = row.entry_fee_cents === null || row.entry_fee_cents === undefined ? null : Number(row.entry_fee_cents);
  const now = currentPrice(regular, tiers, todayEastern());
  return {
    ...row,
    entry_fee_cents: now.cents,
    regular_fee_cents: regular,
    price_tiers: tiers,
    fee_tier_label: now.early ? now.label : null,
    fee_tier_ends_on: now.ends_on,
    starts_on: asIsoDate(row.starts_on),
    ends_on: row.ends_on ? asIsoDate(row.ends_on) : null,
    registration_deadline: row.registration_deadline
      ? asIsoDate(row.registration_deadline)
      : null,
    surface_slugs: row.surface_slugs ?? [],
    surface_names: row.surface_names ?? [],
    format_slugs: row.format_slugs ?? [],
    format_names: row.format_names ?? [],
    // From 027. Before that migration runs the column is absent, and an
    // event with no brackets has none -- both fall back to the plain names.
    format_labels: row.format_labels?.length ? row.format_labels : (row.format_names ?? []),
    genders: row.genders ?? [],
    division_slugs: row.division_slugs ?? [],
    division_names: row.division_names ?? [],
    league_days: row.league_days ? row.league_days.map(Number) : null,
    league_weeks: row.league_weeks === null || row.league_weeks === undefined ? null : Number(row.league_weeks),
    playoffs: !!row.playoffs,
    league_nights: asIsoDates(row.league_nights),
    distance_miles:
      row.distance_miles === null || row.distance_miles === undefined
        ? null
        : Number(row.distance_miles),
  };
}

/**
 * postgres.js hands back `date` columns as JS Date objects in UTC. Reading
 * them with local getters would shift an event a day backwards for anyone
 * west of Greenwich, so the UTC parts are used deliberately.
 */
function asIsoDate(value: string | Date): string {
  if (value instanceof Date) {
    return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(
      value.getUTCDate(),
    ).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

/**
 * A `date[]` column. postgres.js parses it into Dates when it knows the
 * array type and leaves the raw `{2026-11-17,...}` text when it does not,
 * so both are handled rather than trusting one load path.
 */
function asIsoDates(value: unknown): string[] {
  if (!value) return [];
  const list: Array<string | Date> = Array.isArray(value)
    ? value
    : String(value).replace(/^\{|\}$/g, '').split(',').filter(Boolean);
  return list.map(asIsoDate);
}

/** Every night a league is scheduled, skipped ones included, for its page. */
export async function getLeagueSchedule(
  eventId: string,
): Promise<Array<{ plays_on: string; skipped: boolean; note: string | null }>> {
  const rows = await sql<{ plays_on: string | Date; skipped: boolean; note: string | null }[]>`
    select plays_on, skipped, note
    from league_dates
    where event_id = ${eventId}
    order by plays_on`;
  return rows.map((r) => ({ plays_on: asIsoDate(r.plays_on), skipped: r.skipped, note: r.note }));
}

export { today };

/**
 * The two homepage rails.
 *
 * Featuring is editorial first: staff-flagged events lead, in the order
 * staff set. When there are fewer flagged events than slots — which is
 * most weeks on a young platform — the remainder is filled automatically
 * rather than leaving a half-empty rail. The automatic picks favour
 * events that are worth a player's attention: a real payout, a wide
 * division spread, and soon enough to still enter.
 *
 * A filled slot is never passed off as a staff pick; the caller gets the
 * `featured` flag per row and labels them differently.
 */
export async function getFeaturedEvents(
  sportSlug: string,
  limit = 3,
): Promise<DiscoveryEvent[]> {
  const rows = await sql<DiscoveryEvent[]>`
    with picked as (
      select *, null::double precision as distance_miles
      from event_discovery
      where status = 'approved'
        and sport_slug = ${sportSlug}
        and ${playsBetween(today(), null)}
        and featured
        and (featured_until is null or featured_until >= ${today()})
      order by featured_rank nulls last, starts_on
      limit ${limit}
    ),
    filler as (
      select *, null::double precision as distance_miles
      from event_discovery
      where status = 'approved'
        and sport_slug = ${sportSlug}
        and ${playsBetween(today(), null)}
        and id not in (select id from picked)
      order by
        (payout_text is not null) desc,
        coalesce(array_length(division_slugs, 1), 0) desc,
        starts_on
      limit ${limit}
    )
    select * from (
      select *, 0 as tier from picked
      union all
      select *, 1 as tier from filler
    ) combined
    order by tier, featured_rank nulls last, starts_on
    limit ${limit}`;
  return rows.map(normalise);
}

/** Upcoming events near a point, for the "near you" rail. */
export async function getLocalEvents(
  sportSlug: string,
  lat: number,
  lng: number,
  radiusMiles: number,
  limit = 6,
): Promise<DiscoveryEvent[]> {
  const box = boundingBox(lat, lng, radiusMiles);
  const rows = await sql<DiscoveryEvent[]>`
    select *, miles_between(${lat}, ${lng}, latitude, longitude) as distance_miles
    from event_discovery
    where status = 'approved'
      and sport_slug = ${sportSlug}
      and ${playsBetween(today(), null)}
      and latitude is not null
      and latitude between ${box.minLat} and ${box.maxLat}
      and longitude between ${box.minLng} and ${box.maxLng}
      and miles_between(${lat}, ${lng}, latitude, longitude) <= ${radiusMiles}
    order by ${nextOn(today())}, distance_miles
    limit ${limit}`;
  return rows.map(normalise);
}

/**
 * Upcoming events across a whole region, for the "Upcoming in the Midwest"
 * rail — the step between "within 90 miles of me" and the national map.
 *
 * `excludeIds` takes whatever the local rail already showed, so the two
 * sections do not print the same tournament twice. Without it, a visitor in
 * Columbus sees the same Ohio event under both headings and the page looks
 * like it has less in it than it does.
 *
 * Ordered by date alone. There is no distance here: the point of a region
 * is that it is somewhere you'd travel to, so "soonest" is the useful sort,
 * not "nearest".
 */
export async function getRegionalEvents(
  sportSlug: string,
  stateCodes: readonly string[],
  excludeIds: readonly string[] = [],
  limit = 6,
): Promise<DiscoveryEvent[]> {
  if (stateCodes.length === 0) return [];

  // postgres.js expands an empty array to `in ()`, which is a syntax error,
  // so the no-exclusions case gets a sentinel that matches no uuid.
  const excluded = excludeIds.length > 0 ? excludeIds : ['00000000-0000-0000-0000-000000000000'];

  const rows = await sql<DiscoveryEvent[]>`
    select *, null::double precision as distance_miles
    from event_discovery
    where status = 'approved'
      and sport_slug = ${sportSlug}
      and ${playsBetween(today(), null)}
      and state = any(${stateCodes as string[]})
      and id <> all(${excluded as string[]}::uuid[])
    order by ${nextOn(today())}
    limit ${limit}`;
  return rows.map(normalise);
}

/** Toggles the editorial flag. Used by the admin list. */
export async function setEventFeatured(id: string, featured: boolean): Promise<void> {
  await sql`
    update events
    set featured = ${featured},
        featured_rank = case when ${featured}
          then coalesce((select max(featured_rank) + 1 from events where featured), 1)
          else null end
    where id = ${id}`;
}

/**
 * An organizer's upcoming events, for their public page (7 Dec). The
 * discovery view carries no organizer id, so the filter is a subquery
 * on events (a join would make playsBetween's bare column names
 * ambiguous); everything shown is still read from the view, the same way a
 * search result is.
 */
export async function getOrganizerUpcomingEvents(organizerId: string): Promise<DiscoveryEvent[]> {
  const rows = await sql<DiscoveryEvent[]>`
    select *, null::double precision as distance_miles
      from event_discovery
     where id in (select id from events where organizer_id = ${organizerId})
       and status = 'approved'
       and ${playsBetween(today(), null)}
     order by ${nextOn(today())}
     limit 60`;
  return rows.map(normalise);
}

/**
 * Whether an event's registration date is COMPETE's suggestion rather than
 * the organizer's (037, Tom 8 Dec 2026). False before 037 has run.
 */
export async function isDeadlineSuggested(eventId: string): Promise<boolean> {
  try {
    const [row] = await sql<{ s: boolean }[]>`
      select registration_deadline_suggested as s from events where id = ${eventId}`;
    return !!row?.s;
  } catch {
    return false;
  }
}

/**
 * An event's price schedule (038) in the shape the event form edits:
 * dollars as text, earliest first. Empty before the migration has run.
 */
export async function getPriceSteps(
  eventId: string,
): Promise<{ label: string; price: string; ends_on: string }[]> {
  try {
    const rows = await sql<{ label: string | null; price_cents: number; ends_on: string | Date }[]>`
      select label, price_cents, ends_on from event_price_tiers
      where event_id = ${eventId} order by ends_on`;
    return rows.map((r) => ({
      label: r.label ?? '',
      price: (r.price_cents / 100).toFixed(2),
      ends_on: asIsoDate(r.ends_on),
    }));
  } catch {
    return [];
  }
}

/**
 * An event's payouts and prizes (039), in display order. Empty before the
 * migration has run.
 */
export async function getPayoutsAndPrizes(
  eventId: string,
): Promise<{ payouts: import('./payouts').Payout[]; prizes: import('./payouts').Prize[] }> {
  try {
    const [payouts, prizes] = await Promise.all([
      sql<{ bracket_label: string | null; amount_cents: number; places: unknown }[]>`
        select bracket_label, amount_cents, places from event_payouts
        where event_id = ${eventId} order by sort_order, created_at`,
      sql<{ bracket_label: string | null; description: string }[]>`
        select bracket_label, description from event_prizes
        where event_id = ${eventId} order by sort_order, created_at`,
    ]);
    return {
      payouts: payouts.map((r) => ({
        bracket_label: r.bracket_label,
        amount_cents: Number(r.amount_cents),
        places: (Array.isArray(r.places) ? r.places : typeof r.places === 'string' ? JSON.parse(r.places) : [])
          .map((p: { place: number; amount_cents: number }) => ({ place: Number(p.place), amount_cents: Number(p.amount_cents) }))
          .sort((a: { place: number }, b: { place: number }) => a.place - b.place),
      })),
      prizes: prizes.map((r) => ({ bracket_label: r.bracket_label, description: r.description })),
    };
  } catch {
    return { payouts: [], prizes: [] };
  }
}
