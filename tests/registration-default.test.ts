import { test } from 'node:test';
import assert from 'node:assert/strict';
import { thursdayBefore } from '../src/lib/registration-default';

test('a Saturday event defaults to the Thursday two days before', () => {
  assert.equal(thursdayBefore('2027-01-09'), '2027-01-07'); // SSOVA Sat
  assert.equal(thursdayBefore('2027-07-10'), '2027-07-08'); // Waupaca triples
});

test('a Sunday event defaults to the Thursday three days before', () => {
  assert.equal(thursdayBefore('2027-01-10'), '2027-01-07'); // SSOVA Sun
  assert.equal(thursdayBefore('2027-08-01'), '2027-07-29'); // across a month
});

test('weekdays and bad input get no default', () => {
  assert.equal(thursdayBefore('2027-07-09'), null); // a Friday
  assert.equal(thursdayBefore(''), null);
  assert.equal(thursdayBefore('July 10'), null);
});
