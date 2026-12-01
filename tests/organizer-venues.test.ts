import { test } from 'node:test';
import assert from 'node:assert/strict';
import { venueCountLabel, venuesForOrganizer } from '../src/lib/organizer-venue-options';

const venues = [
  { id: 'a', name: 'Arena', event_count: 12 },
  { id: 'b', name: 'Beach Club', event_count: 3 },
  { id: 'c', name: 'Community Gym', event_count: 7 },
];

test('home venue first, then where they play most, then by name', () => {
  const out = venuesForOrganizer(
    [
      { venue_id: 'a', is_home: false, source: 'event', events_here: 2 },
      { venue_id: 'b', is_home: true, source: 'stated', events_here: 0 },
      { venue_id: 'c', is_home: false, source: 'event', events_here: 5 },
    ],
    venues,
  );
  assert.deepEqual(out.map((o) => o.venue.id), ['b', 'c', 'a']);
});

test('ties on count fall back to the venue name', () => {
  const out = venuesForOrganizer(
    [
      { venue_id: 'c', is_home: false, source: 'event', events_here: 1 },
      { venue_id: 'a', is_home: false, source: 'event', events_here: 1 },
    ],
    venues,
  );
  assert.deepEqual(out.map((o) => o.venue.id), ['a', 'c']);
});

test('a link to a venue that is gone is dropped, not shown blank', () => {
  const out = venuesForOrganizer(
    [{ venue_id: 'zzz', is_home: true, source: 'stated', events_here: 4 }],
    venues,
  );
  assert.equal(out.length, 0);
});

test('no organizer, or no links, offers nothing', () => {
  assert.deepEqual(venuesForOrganizer(undefined, venues), []);
  assert.deepEqual(venuesForOrganizer([], venues), []);
});

test('the count reads plainly', () => {
  assert.equal(venueCountLabel(0, 0), 'No events yet');
  assert.equal(venueCountLabel(4, 4), '4 events');
  assert.equal(venueCountLabel(1, 1), '1 event');
  assert.equal(venueCountLabel(3, 12), '3 of theirs · 12 events in all');
  assert.equal(venueCountLabel(0, 5), '5 events, none of theirs');
});
