-- 036 · Event series: one name over the days of a tournament weekend
--
-- Tom, 8 Dec 2026: a weekend or festival is listed as ONE EVENT PER DAY,
-- because each day has its own offerings and a player may only play one
-- (SSOVA: men's/women's doubles Saturday, coed Sunday; Waupaca Boatride:
-- four days, each different). A series is the name that ties those days
-- back together -- "Waupaca Boatride 2027" -- so seven listings read as
-- one festival, not seven unrelated tournaments.
--
--   event_series   the name, a public slug, and (optionally) the organizer
--   events.series_id   which series a day belongs to; blank for most events
--
-- Deleting a series leaves its events in place, just ungrouped.
-- Deleting an organizer leaves the series in place, without an organizer.
--
-- This number was earmarked for player profile round two, which moves
-- to 038 (037 is the suggested registration date).
--
-- Safe to run twice. Paste into the Supabase SQL editor and run, THEN push.

-- Wait at most 5 seconds for a busy table, then fail instead of queueing
-- every page behind this change (Tom, 7 Dec). If it fails, click Run again.
set lock_timeout = '5s';

create table if not exists event_series (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null check (length(btrim(name)) between 3 and 200),
  organizer_id uuid references organizers(id) on delete set null,
  created_at   timestamptz not null default now()
);

alter table event_series enable row level security;

alter table events
  add column if not exists series_id uuid references event_series(id) on delete set null;

create index if not exists events_series_id_idx
  on events (series_id) where series_id is not null;

-- Check: both lines should say 0 the first time.
select
  (select count(*) from event_series)                         as series,
  (select count(*) from events where series_id is not null)   as grouped_events;
