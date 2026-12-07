-- 032 · Organizer pages: claims, claim codes, trust, follows
--
-- Tom, 7 Dec 2026. An organizer gets their own page on COMPETE, like a
-- Facebook page for their club, and runs it from their account. Getting
-- that page is a claim that a real person checks:
--
--   1. The organizer asks (name, role, mobile, a link that shows they run it).
--      Nothing public changes and none of the CRM is shown to them.
--   2. Tom calls them on a number he found himself (website, Facebook,
--      flyer, CRM) -- not only the number they typed.
--   3. Tom approves and the site makes a 6-character claim code. Tom texts
--      it. The code works once, for that account, for 7 days, and locks
--      after 5 wrong tries. Only a hash of it is stored.
--   4. Entering the code makes the account the organizer's manager
--      ("Verified"). Their events still go through review.
--   5. Later, Tom switches on "Trusted" by hand and their events go live
--      as soon as they post them. Every such publish is logged.
--
-- This replaces matching an account to an organizer by email address
-- (claimOwnOrganizer), which is switched off in the same change.
--
-- Also here: players following an organizer, and the organizer's choice to
-- show their email or phone publicly (both off unless they turn them on).
--
-- Safe to run twice. Paste into the Supabase SQL editor and run, THEN push.

-- ---------------------------------------------------------------------
-- 1 · Claims
-- ---------------------------------------------------------------------

create table if not exists organizer_claims (
  id                uuid primary key default gen_random_uuid(),
  account_id        uuid not null references accounts(id) on delete cascade,
  -- Null when the organization is not on COMPETE yet; Tom creates or picks
  -- the record when he approves.
  organizer_id      uuid references organizers(id) on delete set null,
  organization_name text not null check (length(organization_name) between 2 and 120),

  full_name         text not null check (length(full_name) between 2 and 120),
  role              text not null check (role in ('owner', 'director', 'staff')),
  phone_e164        text not null check (phone_e164 ~ '^\+1[0-9]{10}$'),
  proof_url         text check (proof_url is null or length(proof_url) <= 500),
  adult_confirmed   boolean not null check (adult_confirmed),

  status            text not null default 'requested'
                    check (status in ('requested', 'needs_info', 'approved',
                                      'denied', 'claimed', 'expired', 'withdrawn')),
  -- Tom's ticks on the review page: { "called_independent": true, ... }
  checklist         jsonb not null default '{}'::jsonb,
  -- What the organizer is told when a claim is denied or needs more.
  message           text check (message is null or length(message) <= 1000),

  code_hash         text,
  code_issued_at    timestamptz,
  code_expires_at   timestamptz,
  code_attempts     int not null default 0,

  decided_at        timestamptz,
  claimed_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- One open claim per account at a time. Keeps the queue honest and stops
-- one person spraying requests across every organization.
create unique index if not exists organizer_claims_one_open
  on organizer_claims (account_id)
  where status in ('requested', 'needs_info', 'approved');

create index if not exists organizer_claims_status_idx
  on organizer_claims (status, created_at);
create index if not exists organizer_claims_organizer_idx
  on organizer_claims (organizer_id);

drop trigger if exists organizer_claims_set_updated_at on organizer_claims;
create trigger organizer_claims_set_updated_at before update on organizer_claims
  for each row execute function set_updated_at();

alter table organizer_claims enable row level security;

-- ---------------------------------------------------------------------
-- 2 · History: every claim step, every trust change, every instant publish
-- ---------------------------------------------------------------------
-- Append-only. Deleting is refused outright. Updating is refused unless the
-- only change is a link being cleared because the organizer, claim or
-- account it pointed at was deleted -- otherwise merging two organizers
-- would be blocked by their own history.

create table if not exists organizer_access_log (
  id           uuid primary key default gen_random_uuid(),
  organizer_id uuid references organizers(id) on delete set null,
  claim_id     uuid references organizer_claims(id) on delete set null,
  account_id   uuid references accounts(id) on delete set null,
  actor        text not null check (actor in ('organizer', 'staff', 'system')),
  action       text not null check (length(action) between 1 and 60),
  detail       text check (detail is null or length(detail) <= 4000),
  occurred_at  timestamptz not null default now()
);

create index if not exists organizer_access_log_org_idx
  on organizer_access_log (organizer_id, occurred_at desc);
create index if not exists organizer_access_log_claim_idx
  on organizer_access_log (claim_id, occurred_at);

create or replace function organizer_access_log_guard() returns trigger as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'organizer_access_log is append-only';
  end if;
  if new.actor is distinct from old.actor
     or new.action is distinct from old.action
     or new.detail is distinct from old.detail
     or new.occurred_at is distinct from old.occurred_at
     or (new.organizer_id is not null and new.organizer_id is distinct from old.organizer_id)
     or (new.claim_id is not null and new.claim_id is distinct from old.claim_id)
     or (new.account_id is not null and new.account_id is distinct from old.account_id) then
    raise exception 'organizer_access_log is append-only';
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists organizer_access_log_guard on organizer_access_log;
create trigger organizer_access_log_guard before update or delete on organizer_access_log
  for each row execute function organizer_access_log_guard();

alter table organizer_access_log enable row level security;

-- ---------------------------------------------------------------------
-- 3 · Trusted organizers
-- ---------------------------------------------------------------------
-- Private, like the rest of organizer_private. Null = Verified only.

alter table organizer_private add column if not exists trusted_at timestamptz;
alter table organizer_private add column if not exists trusted_note text;

-- ---------------------------------------------------------------------
-- 4 · What the organizer chooses to show publicly
-- ---------------------------------------------------------------------
-- Email and phone stay off the public page unless the organizer turns
-- them on (Tom, 7 Dec). Instagram and Facebook are links they publish
-- themselves, so they live here rather than in the private CRM columns.

alter table host_profiles add column if not exists show_email boolean not null default false;
alter table host_profiles add column if not exists show_phone boolean not null default false;
alter table host_profiles add column if not exists instagram_url text
  check (instagram_url is null or length(instagram_url) <= 300);
alter table host_profiles add column if not exists facebook_url text
  check (facebook_url is null or length(facebook_url) <= 300);

-- ---------------------------------------------------------------------
-- 5 · Players following an organizer
-- ---------------------------------------------------------------------
-- Notifications about new and changed events come later, once texting is
-- set up. The follow itself, and the count the organizer sees, work now.

create table if not exists organizer_follows (
  account_id   uuid not null references accounts(id) on delete cascade,
  organizer_id uuid not null references organizers(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (account_id, organizer_id)
);

create index if not exists organizer_follows_org_idx
  on organizer_follows (organizer_id, created_at);

alter table organizer_follows enable row level security;

select 'organizer claims, trust and follows ready' as result;
