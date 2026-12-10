import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gendersOffered, groupSchedule, monthKey, monthLabel } from '../src/lib/schedule-groups';

const ev = (starts_on: string) => ({ starts_on });

test('a handful of events is not grouped', () => {
  const r = groupSchedule(['2027-01-09', '2027-02-06', '2027-03-06'].map(ev), '2026-12-10');
  assert.equal(r.next.length, 3);
  assert.deepEqual(r.months, []);
});

test('next three as cards, the rest by month in order', () => {
  const dates = ['2026-12-12', '2026-12-13', '2027-01-09', '2027-01-10', '2027-01-23', '2027-02-06', '2027-03-06'];
  const r = groupSchedule(dates.map(ev), '2026-12-10');
  assert.deepEqual(r.next.map((e) => e.starts_on), dates.slice(0, 3));
  assert.deepEqual(
    r.months.map((m) => [m.label, m.events.length]),
    [['January 2027', 2], ['February 2027', 1], ['March 2027', 1]],
  );
});

test('an event already under way files under this month', () => {
  assert.equal(monthKey('2026-11-18', '2026-12-10'), '2026-12');
  assert.equal(monthKey('2027-02-07', '2026-12-10'), '2027-02');
  assert.equal(monthLabel('2027-12'), 'December 2027');
});

test('genders offered, in order, only those present', () => {
  assert.deepEqual(gendersOffered([{ genders: ['coed'] }, { genders: ['womens', 'mens'] }]), ['mens', 'womens', 'coed']);
  assert.deepEqual(gendersOffered([{ genders: [] }]), []);
});
