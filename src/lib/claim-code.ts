import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

/**
 * The claim code Tom texts an organizer once he has called them (7 Dec).
 *
 * Six characters from an alphabet with no 0, O, 1, I or L, so it can be
 * read aloud or copied off a phone without a "was that a zero?" moment.
 * 31 characters to the sixth power is about 887 million codes; with five
 * tries before a lock, guessing is not a strategy.
 *
 * Only a hash is stored, salted with the claim's id, so a code is useless
 * on any other claim and a copy of the database does not hold live codes.
 */

export const CLAIM_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CLAIM_CODE_LENGTH = 6;
export const CLAIM_CODE_DAYS = 7;
export const CLAIM_CODE_MAX_TRIES = 5;

export function makeClaimCode(): string {
  let code = '';
  for (let i = 0; i < CLAIM_CODE_LENGTH; i++) {
    code += CLAIM_CODE_ALPHABET[randomInt(CLAIM_CODE_ALPHABET.length)];
  }
  return code;
}

/**
 * What the organizer typed, tidied: capitals, no spaces or dashes.
 * Null if it cannot be a code at all, so a typo like "K7M-Q4" is told
 * "that's not six characters" rather than spending one of their tries.
 */
export function normaliseClaimCode(raw: string): string | null {
  const code = raw.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== CLAIM_CODE_LENGTH) return null;
  for (const ch of code) if (!CLAIM_CODE_ALPHABET.includes(ch)) return null;
  return code;
}

export function hashClaimCode(claimId: string, code: string): string {
  return createHash('sha256').update(`${claimId}:${code}`).digest('hex');
}

export function claimCodeMatches(claimId: string, code: string, storedHash: string): boolean {
  const a = Buffer.from(hashClaimCode(claimId, code), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** "K7MQ4R" → "K7M Q4R", the way it is shown to Tom to read out or text. */
export function formatClaimCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}
