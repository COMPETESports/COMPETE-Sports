import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  money,
  ordinal,
  payoutProblems,
  payoutsFromInput,
  payoutsToInput,
  prizesFromInput,
  readPayouts,
  totalPot,
} from '../src/lib/payouts';

// Tom's example, 10 Dec 2026.
const tom = payoutsFromInput([
  { bracket: "Men's Doubles · Open", amount: '$600', places: ['400', '200'] },
  { bracket: "Women's Doubles · Open", amount: '400', places: ['300', '100'] },
]);

test("Tom's example: $1,000 pot split by bracket and place", () => {
  assert.equal(totalPot(tom), 100000);
  assert.deepEqual(tom[0], {
    bracket_label: "Men's Doubles · Open",
    amount_cents: 60000,
    places: [
      { place: 1, amount_cents: 40000 },
      { place: 2, amount_cents: 20000 },
    ],
  });
  assert.equal(payoutProblems(tom), null);
});

test('a split with no pool total takes the sum; blank rows drop', () => {
  const rows = payoutsFromInput([
    { bracket: '', amount: '', places: ['150', '', '50'] },
    { bracket: 'AA', amount: '', places: [] },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].amount_cents, 20000);
  assert.equal(rows[0].bracket_label, null);
  assert.deepEqual(rows[0].places.map((p) => p.place), [1, 3]);
});

test('places adding up to more than the pool is a problem', () => {
  const rows = payoutsFromInput([{ bracket: 'Open', amount: '500', places: ['400', '200'] }]);
  assert.match(payoutProblems(rows) ?? '', /add up to \$600\.00, more than its \$500\.00/);
});

test('the same bracket twice is a problem', () => {
  const rows = payoutsFromInput([
    { bracket: 'Open', amount: '500', places: [] },
    { bracket: 'Open', amount: '100', places: [] },
  ]);
  assert.match(payoutProblems(rows) ?? '', /listed twice/);
});

test('round trip through the hidden field and back to the form', () => {
  const back = readPayouts(JSON.stringify(tom));
  assert.deepEqual(back, tom);
  assert.deepEqual(payoutsToInput(back)[1], {
    bracket: "Women's Doubles · Open",
    amount: '400.00',
    places: ['300.00', '100.00'],
  });
  assert.deepEqual(readPayouts('not json'), []);
});

test('prizes keep only rows with a description', () => {
  assert.deepEqual(
    prizesFromInput([
      { bracket: 'BB', description: ' Backpacks for 1st ' },
      { bracket: 'B', description: '' },
    ]),
    [{ bracket_label: 'BB', description: 'Backpacks for 1st' }],
  );
});

test('money and ordinals', () => {
  assert.equal(money(100000), '$1,000.00');
  assert.equal(money(7300), '$73.00');
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']);
});
