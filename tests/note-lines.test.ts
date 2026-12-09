import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteLines } from '../src/lib/note-lines';

test('splits sentences into their own lines', () => {
  assert.deepEqual(noteLines('Co-ed 6s. Up to 9 teams; round robin. Ages 18+.'), [
    'Co-ed 6s.',
    'Up to 9 teams; round robin.',
    'Ages 18+.',
  ]);
});

test('keeps typed line breaks and drops source bullets', () => {
  assert.deepEqual(noteLines('• Shirts included\n- Music at games\n\nBring a ball!'), [
    'Shirts included',
    'Music at games',
    'Bring a ball!',
  ]);
});

test('does not cut after abbreviations, initials or decimals', () => {
  assert.deepEqual(noteLines('Meet at 1408 E. Pythian St. by the gym. Fee is $49.50 per team. Ask J. Smith.'), [
    'Meet at 1408 E. Pythian St. by the gym.',
    'Fee is $49.50 per team.',
    'Ask J. Smith.',
  ]);
});

test('splits a following sentence that starts with a number or price', () => {
  assert.deepEqual(noteLines('Early bird ends Dec 16. $349 after that. 7 games.'), [
    'Early bird ends Dec 16.',
    '$349 after that.',
    '7 games.',
  ]);
});

test('empty notes give no lines', () => {
  assert.deepEqual(noteLines(null), []);
  assert.deepEqual(noteLines('  \n '), []);
});
