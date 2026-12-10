/**
 * An organizer's upcoming schedule, grouped for reading (Tom, 10 Dec 2026:
 * SSOVA lists ~70 events). The next few stay as full cards; the rest go
 * into one section per month, because a season is too coarse (20+ SSOVA
 * days in one) and means something different for leagues. An organizer
 * with only a handful of events sees no grouping at all.
 */

export const NEXT_UP = 3;
/** At or under this many events, everything is shown as cards. */
export const GROUP_OVER = 6;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export interface MonthGroup<E> {
  /** "2027-01" */
  key: string;
  /** "January 2027" */
  label: string;
  events: E[];
}

/**
 * The month an event belongs under. A league or series already under way
 * started in the past, so it is filed under this month rather than the one
 * it began in.
 */
export function monthKey(startsOn: string, todayIso: string): string {
  const day = startsOn < todayIso ? todayIso : startsOn;
  return day.slice(0, 7);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Events must already be in date order (the query sorts them). */
export function groupSchedule<E extends { starts_on: string }>(
  events: E[],
  todayIso: string,
): { next: E[]; months: MonthGroup<E>[] } {
  if (events.length <= GROUP_OVER) return { next: events, months: [] };
  const next = events.slice(0, NEXT_UP);
  const months: MonthGroup<E>[] = [];
  for (const e of events.slice(NEXT_UP)) {
    const key = monthKey(e.starts_on, todayIso);
    let g = months.find((m) => m.key === key);
    if (!g) months.push((g = { key, label: monthLabel(key), events: [] }));
    g.events.push(e);
  }
  return { next, months };
}

const GENDER_ORDER = ['mens', 'womens', 'coed', 'reverse_coed'];
export const GENDER_LABEL: Record<string, string> = {
  mens: "Men's",
  womens: "Women's",
  coed: 'Co-ed',
  reverse_coed: 'Reverse Co-ed',
};

/** The genders an organizer runs, in Tom's order; chips only when 2+. */
export function gendersOffered(events: { genders: string[] }[]): string[] {
  const seen = new Set(events.flatMap((e) => e.genders ?? []));
  return GENDER_ORDER.filter((g) => seen.has(g));
}
