/**
 * Which venues to offer once an organizer is picked on the event form.
 *
 * Pure, so it can be unit tested and run in the browser: the form already
 * holds every venue and every organizer, and this only puts them together.
 */

export interface OrganizerVenueLink {
  venue_id: string;
  is_home: boolean;
  source: 'stated' | 'event';
  /** This organizer's events at this venue -- not everyone's. */
  events_here: number;
}

export interface VenueLike {
  id: string;
  name: string;
  event_count: number;
}

export interface OfferedVenue<V extends VenueLike> {
  venue: V;
  is_home: boolean;
  source: 'stated' | 'event';
  events_here: number;
}

/**
 * Home first, then where they run the most, then the name. A link whose
 * venue is missing from the list (deleted since the page loaded) is
 * dropped rather than shown as a blank row.
 */
export function venuesForOrganizer<V extends VenueLike>(
  links: OrganizerVenueLink[] | null | undefined,
  venues: V[],
): OfferedVenue<V>[] {
  if (!links?.length) return [];
  const byId = new Map(venues.map((v) => [v.id, v]));
  return links
    .map((l) => {
      const venue = byId.get(l.venue_id);
      return venue
        ? { venue, is_home: l.is_home, source: l.source, events_here: l.events_here }
        : null;
    })
    .filter((x): x is OfferedVenue<V> => x !== null)
    .sort(
      (a, b) =>
        Number(b.is_home) - Number(a.is_home) ||
        b.events_here - a.events_here ||
        a.venue.name.localeCompare(b.venue.name),
    );
}

/** "3 events here · 12 in all", or just one of them when they agree. */
export function venueCountLabel(eventsHere: number, eventsAll: number): string {
  const n = (k: number) => `${k} event${k === 1 ? '' : 's'}`;
  if (eventsAll === 0) return 'No events yet';
  if (eventsHere === eventsAll) return n(eventsAll);
  if (eventsHere === 0) return `${n(eventsAll)}, none of theirs`;
  return `${eventsHere} of theirs · ${n(eventsAll)} in all`;
}
