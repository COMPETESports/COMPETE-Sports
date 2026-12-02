import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTimeText, parseTimeText } from '../src/lib/time-text';

test('the three ways Tom asked for', () => {
  assert.equal(parseTimeText('8am'), '08:00');
  assert.equal(parseTimeText('8:30 pm'), '20:30');
  assert.equal(parseTimeText('0830'), '08:30');
});

test('the way flyers write it', () => {
  assert.equal(parseTimeText('8 AM'), '08:00');
  assert.equal(parseTimeText('8:30PM'), '20:30');
  assert.equal(parseTimeText('8.30 p.m.'), '20:30');
  assert.equal(parseTimeText('7p'), '19:00');
  assert.equal(parseTimeText('1930'), '19:30');
  assert.equal(parseTimeText('830'), '08:30');
  assert.equal(parseTimeText('noon'), '12:00');
});

test('12 o’clock is the awkward one', () => {
  assert.equal(parseTimeText('12pm'), '12:00');
  assert.equal(parseTimeText('12:15 am'), '00:15');
  assert.equal(parseTimeText('12'), '12:00');
});

test('empty is allowed, nonsense is refused', () => {
  assert.equal(parseTimeText('   '), '');
  assert.equal(parseTimeText('soon'), null);
  assert.equal(parseTimeText('13pm'), null);
  assert.equal(parseTimeText('8:75'), null);
  assert.equal(parseTimeText('2500'), null);
  assert.equal(parseTimeText('0am'), null);
});

test('tidied back as "8:30 AM"', () => {
  assert.equal(formatTimeText('08:30'), '8:30 AM');
  assert.equal(formatTimeText('19:00'), '7:00 PM');
  assert.equal(formatTimeText('00:15'), '12:15 AM');
  assert.equal(formatTimeText('12:00'), '12:00 PM');
  assert.equal(formatTimeText('07:03:00'), '7:03 AM');
  assert.equal(formatTimeText(''), '');
});
