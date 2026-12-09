import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentPrice, tierProblems, todayEastern } from '../src/lib/price-tiers';

// Tom's example, 8 Dec 2026: event 12/26, $100 by 12/12, $125 by 12/19, then $150.
const tiers = [
  { label: 'Price increase 1', price_cents: 12500, ends_on: '2026-12-19' },
  { label: 'Early bird', price_cents: 10000, ends_on: '2026-12-12' },
];

test('the earliest step that has not ended applies, inclusive of its date', () => {
  assert.deepEqual(currentPrice(15000, tiers, '2026-12-01'), {
    cents: 10000, label: 'Early bird', ends_on: '2026-12-12', early: true,
  });
  assert.equal(currentPrice(15000, tiers, '2026-12-12').cents, 10000); // "registered by 12/12"
  assert.equal(currentPrice(15000, tiers, '2026-12-13').cents, 12500);
  assert.equal(currentPrice(15000, tiers, '2026-12-19').cents, 12500);
});

test('after the last step, the regular price applies', () => {
  assert.deepEqual(currentPrice(15000, tiers, '2026-12-20'), {
    cents: 15000, label: null, ends_on: null, early: false,
  });
  assert.equal(currentPrice(15000, [], '2026-12-01').cents, 15000);
  assert.equal(currentPrice(null, null, '2026-12-01').cents, null);
});

test('today is the Eastern date, not UTC', () => {
  // 03:30 UTC on 13 Dec is still 12 Dec in New York: early bird holds.
  assert.equal(todayEastern(new Date('2026-12-13T03:30:00Z')), '2026-12-12');
  assert.equal(todayEastern(new Date('2026-12-13T05:30:00Z')), '2026-12-13');
});

test('a schedule is checked before it is saved', () => {
  assert.equal(tierProblems([], '2026-12-26', null), null);
  assert.match(tierProblems([{ price_cents: 100, ends_on: '2026-12-12' }], '2026-12-26', null)!, /regular price/);
  assert.match(tierProblems([{ price_cents: null, ends_on: '2026-12-12' }], '2026-12-26', 15000)!, /needs a price/);
  assert.match(tierProblems([{ price_cents: 100, ends_on: '' }], '2026-12-26', 15000)!, /date/);
  assert.match(
    tierProblems([{ price_cents: 100, ends_on: '2026-12-12' }, { price_cents: 120, ends_on: '2026-12-12' }], '2026-12-26', 15000)!,
    /same day/,
  );
  assert.match(tierProblems([{ price_cents: 100, ends_on: '2026-12-27' }], '2026-12-26', 15000)!, /after the event starts/);
  assert.equal(tierProblems(tiers, '2026-12-26', 15000), null);
});
