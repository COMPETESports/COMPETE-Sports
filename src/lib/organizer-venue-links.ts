import { sql } from './db';

/**
 * Record that an organizer uses a venue because an event says so.
 *
 * Tom, 30 Nov: "all of these systems need to speak to each other." Until
 * now organizer_venues was filled once, by 018's backfill on 4 Nov, and
 * after that only when someone linked a venue by hand on the organizer
 * page. Every event saved since -- Belleville, Stratman, Missouri Sand --
 * proved a link and recorded none, so picking the organizer on the event
 * form had nothing to offer.
 *
 * Called from every place an event becomes real: staff save, and the
 * approval of a public submission. NOT from the submission itself -- a
 * pending event is a stranger's claim, and the CRM should not learn from
 * it until Tom has approved it.
 *
 * - A new pair is inserted as source 'event', the same marker 018 used,
 *   so the organizer page shows it was inferred rather than stated.
 * - An existing pair is left exactly as it is. A 'stated' link is never
 *   downgraded, and a home venue is never unset.
 * - If the organizer has no home venue yet, this one becomes it. The same
 *   guess 018 made for the backfill, and visible on the profile so it can
 *   be corrected rather than quietly believed.
 *
 * Deliberately not exported from a 'use server' file: it checks nothing,
 * and its callers have already checked who is calling.
 */
export async function linkVenueFromEvent(
  organizerId: string | null,
  venueId: string | null,
): Promise<void> {
  if (!organizerId || !venueId) return;
  await sql`
    insert into organizer_venues (organizer_id, venue_id, source, is_home)
    values (
      ${organizerId}, ${venueId}, 'event',
      not exists (select 1 from organizer_venues
                   where organizer_id = ${organizerId} and is_home)
    )
    on conflict (organizer_id, venue_id) do nothing`;
}
