import { sql } from './db';
import { normalise } from './queries';
import type { DiscoveryEvent } from './types';

/**
 * Event series: the name over the days of a tournament weekend or
 * festival (Tom, 8 Dec 2026). See supabase/036_event_series.sql.
 *
 * The rule it serves: a weekend is ONE EVENT PER DAY, because each day has
 * its own offerings and a player may play only one of them. The series is
 * what lets "Waupaca Boatride 2027" read as one festival with seven days,
 * instead of seven unrelated tournaments in search.
 *
 * Reads only. The one write -- find-or-create by name when staff save an
 * event -- lives in persistEvent (admin.ts), because only a signed-in
 * staff save may make one.
 */

export interface SeriesSummary {
  id: string;
  slug: string;
  name: string;
  organizer_id: string | null;
  organizer_name: string | null;
  organizer_slug: string | null;
}

export interface SeriesOption {
  id: string;
  name: string;
  organizer_name: string | null;
  /** Every event in it, drafts included -- staff are choosing, not players. */
  days: number;
  first_on: string | null;
  last_on: string | null;
}

/** A URL-safe slug for a series name. */
export function seriesSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** The datalist on the event form, and the staff list. Newest first. */
export async function listSeriesOptions(): Promise<SeriesOption[]> {
  try {
    const rows = await sql<SeriesOption[]>`
      select s.id, s.name, o.name as organizer_name,
             count(e.id)::int as days,
             to_char(min(e.starts_on), 'YYYY-MM-DD') as first_on,
             to_char(max(coalesce(e.ends_on, e.starts_on)), 'YYYY-MM-DD') as last_on
        from event_series s
        left join organizers o on o.id = s.organizer_id
        left join events e on e.series_id = s.id
       group by s.id, o.name
       order by max(e.starts_on) desc nulls first, s.name`;
    return [...rows];
  } catch {
    return []; // 036 not run yet
  }
}

/** The series one event belongs to, for the event form. */
export async function seriesNameForEvent(eventId: string): Promise<string> {
  try {
    const [row] = await sql<{ name: string }[]>`
      select s.name from events e join event_series s on s.id = e.series_id
       where e.id = ${eventId}`;
    return row?.name ?? '';
  } catch {
    return '';
  }
}

/** Every day in a series as staff see it: all statuses, for the edit page. */
export async function staffSeriesDays(eventId: string): Promise<{
  series: { name: string; slug: string } | null;
  days: { id: string; name: string; starts_on: string; ends_on: string | null; status: string }[];
}> {
  try {
    const [series] = await sql<{ id: string; name: string; slug: string }[]>`
      select s.id, s.name, s.slug from events e join event_series s on s.id = e.series_id
       where e.id = ${eventId}`;
    if (!series) return { series: null, days: [] };
    const days = await sql<{ id: string; name: string; starts_on: string; ends_on: string | null; status: string }[]>`
      select id, name, to_char(starts_on, 'YYYY-MM-DD') as starts_on,
             to_char(ends_on, 'YYYY-MM-DD') as ends_on, status
        from events where series_id = ${series.id}
       order by starts_on, name`;
    return { series: { name: series.name, slug: series.slug }, days: [...days] };
  } catch {
    return { series: null, days: [] };
  }
}

/**
 * The public days of a series, as full discovery rows so the event page
 * and the series page can say what each day offers. Only what players may
 * see: approved, or archived once it has finished.
 */
async function publicDays(seriesId: string): Promise<DiscoveryEvent[]> {
  const rows = await sql<DiscoveryEvent[]>`
    select d.*, null::double precision as distance_miles
      from event_discovery d
      join events e on e.id = d.id
     where e.series_id = ${seriesId}
       and d.status in ('approved', 'archived')
     order by d.starts_on, d.name`;
  return rows.map(normalise);
}

async function summaryById(id: string): Promise<SeriesSummary | null> {
  const [row] = await sql<SeriesSummary[]>`
    select s.id, s.slug, s.name, s.organizer_id, o.name as organizer_name, o.slug as organizer_slug
      from event_series s
      left join organizers o on o.id = s.organizer_id
     where s.id = ${id}`;
  return row ?? null;
}

/** For the event page: the series this day belongs to, and its other days. */
export async function getSeriesForEvent(
  eventId: string,
): Promise<{ series: SeriesSummary; days: DiscoveryEvent[] } | null> {
  try {
    const [link] = await sql<{ series_id: string | null }[]>`
      select series_id from events where id = ${eventId}`;
    const series = link?.series_id ? await summaryById(link.series_id) : null;
    if (!series) return null;
    const days = await publicDays(series.id);
    // One public day is just an event; there is nothing to group.
    return days.length > 1 ? { series, days } : null;
  } catch {
    return null; // 036 not run yet
  }
}

/** For /series/[slug]. Null when it has no public days yet. */
export async function getSeriesBySlug(
  slug: string,
): Promise<{ series: SeriesSummary; days: DiscoveryEvent[] } | null> {
  try {
    const [hit] = await sql<{ id: string }[]>`select id from event_series where slug = ${slug}`;
    const series = hit ? await summaryById(hit.id) : null;
    if (!series) return null;
    const days = await publicDays(series.id);
    return days.length ? { series, days } : null;
  } catch {
    return null;
  }
}
