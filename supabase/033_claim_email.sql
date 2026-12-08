-- 033 · The email a claimant gives (Tom, 7 Dec 2026)
--
-- A claim now asks for an email, a mobile number and a role, all required.
-- The email is the one the organization should be reached at. It often
-- differs from the address the person signed up to COMPETE with (a club
-- address versus a personal one), so it is kept separately on the claim.
--
-- Nullable because claims sent before today were never asked for it.
-- Those are left empty rather than filled from the account email: the
-- claimant never said that was the address to use. (Honest data.)
--
-- Safe to run more than once.

-- Give up after 5 seconds if the table is busy, rather than queueing every
-- page that reads it behind this change. On 7 Dec the site's claim pages
-- and Find events stalled for about ten minutes, very likely behind this
-- migration waiting for its turn. If it says "canceling statement due to
-- lock timeout", nothing changed: click Run again.
set lock_timeout = '5s';

alter table organizer_claims add column if not exists email text;

alter table organizer_claims drop constraint if exists organizer_claims_email_shape;
alter table organizer_claims add constraint organizer_claims_email_shape
  check (email is null or (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'));
