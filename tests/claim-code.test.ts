import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLAIM_CODE_ALPHABET,
  claimCodeMatches,
  formatClaimCode,
  hashClaimCode,
  makeClaimCode,
  normaliseClaimCode,
} from '../src/lib/claim-code';

test('codes are six characters with nothing to mix up', () => {
  for (let i = 0; i < 500; i++) {
    const code = makeClaimCode();
    assert.equal(code.length, 6);
    assert.doesNotMatch(code, /[01OIL]/);
    for (const ch of code) assert.ok(CLAIM_CODE_ALPHABET.includes(ch));
  }
});

test('typed codes are tidied, and non-codes refused before using a try', () => {
  assert.equal(normaliseClaimCode('k7m q4r'), 'K7MQ4R');
  assert.equal(normaliseClaimCode('K7M-Q4R'), 'K7MQ4R');
  assert.equal(normaliseClaimCode('K7MQ4'), null);
  assert.equal(normaliseClaimCode('K7MQ40'), null); // zero is never in a code
  assert.equal(normaliseClaimCode('K7MQ4RR'), null);
});

test('a code only works on the claim it was made for', () => {
  const hash = hashClaimCode('claim-a', 'K7MQ4R');
  assert.ok(claimCodeMatches('claim-a', 'K7MQ4R', hash));
  assert.ok(!claimCodeMatches('claim-b', 'K7MQ4R', hash));
  assert.ok(!claimCodeMatches('claim-a', 'K7MQ4S', hash));
});

test('shown in two halves', () => {
  assert.equal(formatClaimCode('K7MQ4R'), 'K7M Q4R');
});
