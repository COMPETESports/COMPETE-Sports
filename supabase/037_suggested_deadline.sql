-- 037 · A registration date COMPETE suggested, marked as such
--
-- Tom, 8 Dec 2026: when an organizer publishes no registration date for a
-- weekend event, the form fills in the Thursday before (organizers usually
-- take late sign-ups). That is our date, not theirs, so players see it as
-- "Suggested — check with the organizer" rather than a firm deadline.
-- Honest data: a value the source never stated must say so.
--
--   events.registration_deadline_suggested   true when COMPETE filled it in
--
-- Player profile round two moves to 038.
--
-- Safe to run twice. Paste into the Supabase SQL editor and run, THEN push.

-- Wait at most 5 seconds for a busy table, then fail instead of queueing
-- every page behind this change (Tom, 7 Dec). If it fails, click Run again.
set lock_timeout = '5s';

alter table events
  add column if not exists registration_deadline_suggested boolean not null default false;

-- Check: should say 0 the first time.
select count(*) as suggested_deadlines from events where registration_deadline_suggested;
