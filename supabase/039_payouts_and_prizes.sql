-- 039_payouts_and_prizes.sql
-- ---------------------------------------------------------------------
-- Payouts and prizes, separated (Tom, 10 Dec 2026).
--
-- "What's common is for the top divisions to be paid out cash prizes and
-- other divisions at the tournament to be gifted prizes." So:
--
-- 1. PAYOUTS: cash, split like a price schedule. Each row is one bracket's
--    share of the pot, with how it splits between places:
--      $1,000 pot
--        Men's Doubles · Open    $600   1st $400 · 2nd $200
--        Women's Doubles · Open  $400   1st $300 · 2nd $100
--    The bracket is chosen from the event's own brackets on the form and
--    stored as its label, because brackets are rebuilt on every save and
--    their ids don't last. Null label = the whole event.
--    The total pot is the sum of the rows; it is not stored twice.
--
-- 2. PRIZES: things given, not cash ("backpack, volleyball, merchandise"),
--    each optionally tied to a bracket.
--
-- events.payout_text stays, relabelled "Payout notes" on the form
-- ("payouts based on 8 teams per division"). Older events keep showing it.
--
-- Before this runs the form hides nothing: a save with payouts or prizes
-- reports that they were NOT saved. Safe to run twice.
--
-- NOTE: player profile round two moves to 040.

set lock_timeout = '5s';

create table if not exists event_payouts (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references events(id) on delete cascade,
  bracket_label text check (bracket_label is null or length(bracket_label) between 1 and 120),
  amount_cents  integer not null check (amount_cents > 0 and amount_cents <= 100000000),
  -- [{"place": 1, "amount_cents": 40000}, ...], best place first.
  places        jsonb not null default '[]'::jsonb check (jsonb_typeof(places) = 'array'),
  sort_order    smallint not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists event_payouts_event_idx on event_payouts (event_id, sort_order);

comment on table event_payouts is
  'Cash payouts (039): one row per bracket''s share of the pot, with its split by place. Total = sum of amount_cents.';

create table if not exists event_prizes (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references events(id) on delete cascade,
  bracket_label text check (bracket_label is null or length(bracket_label) between 1 and 120),
  description   text not null check (length(description) between 1 and 200),
  sort_order    smallint not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists event_prizes_event_idx on event_prizes (event_id, sort_order);

comment on table event_prizes is
  'Non-cash prizes (039): what is given ("backpack, volleyball, merch") and, optionally, to which bracket.';

-- Same as every table since 032: the app connects as the database owner,
-- so RLS with no policies only shuts out the public Supabase API keys.
alter table event_payouts enable row level security;
alter table event_prizes  enable row level security;
