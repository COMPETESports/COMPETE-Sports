-- 042_crm_activity.sql
-- ---------------------------------------------------------------------
-- The Pipeline tab becomes a real CRM (Tom, 11 Dec 2026: "like
-- Salesforce, HubSpot, Pipedrive").
--
--   1. organizer_activities -- every touch point saved on its own, with
--      the date AND time it happened. Before this, the Pipeline tab had one
--      shared Notes box, so each save overwrote a single blob.
--   2. organizer_tasks -- next actions, each with a due date (and optional
--      time) and a Google Calendar link; marked done rather than deleted.
--      The earliest open one is copied onto organizer_private.next_action
--      / next_action_on by a trigger, so the Organizers list keeps sorting
--      by "what's due" without changing a single query.
--   3. organizer_private.summary -- where we stand with them: their
--      interest in listing, using the platform and partnering. Drafted from
--      the touch points by Claude on request, editable by staff.
--
-- The two rows in the old prospect_interactions log (008, tied to the
-- retired partner_prospects table) are copied across. The old table is
-- left in place.
--
-- Safe to run twice. Next free number after this: 043 (player profile
-- round two).

set lock_timeout = '5s';

-- ---------------------------------------------------------------------
-- 1 · Touch points
-- ---------------------------------------------------------------------
create table if not exists organizer_activities (
  id            uuid primary key default gen_random_uuid(),
  organizer_id  uuid not null references organizers(id) on delete cascade,
  kind          text not null
                check (kind in ('call','email','text','meeting','in_person','social','note')),
  -- When it happened, not when it was typed: a Tuesday call logged on
  -- Thursday is a Tuesday call. Defaults to now for the usual case.
  occurred_at   timestamptz not null default now(),
  body          text not null check (length(body) between 1 and 4000),
  outcome       text check (outcome is null or length(outcome) <= 120),
  -- Who it was with, when it was someone on their Contacts tab.
  contact_id    uuid references organizer_contacts(id) on delete set null,
  created_at    timestamptz not null default now()
);

create index if not exists organizer_activities_org_idx
  on organizer_activities (organizer_id, occurred_at desc);

comment on table organizer_activities is
  'Every touch point with an organizer, one row each (042). Private sales notes: RLS on, no policies.';

alter table organizer_activities enable row level security;

-- Contact resets the "last contacted" clock and moves a Prospect to
-- Contacted. A note does neither: research is not contact (same rule as 008).
create or replace function organizer_activity_touch() returns trigger
language plpgsql as $$
begin
  if new.kind <> 'note' then
    update organizer_private
       set last_contacted_at = greatest(coalesce(last_contacted_at, 'epoch'::timestamptz), new.occurred_at),
           status = case when status = 'prospect' then 'contacted' else status end
     where organizer_id = new.organizer_id;
  end if;
  return new;
end;
$$;

drop trigger if exists organizer_activities_touch on organizer_activities;
create trigger organizer_activities_touch
  after insert on organizer_activities
  for each row execute function organizer_activity_touch();

-- The old log, carried over once (noon Central on the day it was logged).
insert into organizer_activities (organizer_id, kind, occurred_at, body, outcome, created_at)
select i.organizer_id, i.kind, (i.occurred_on + time '12:00') at time zone 'America/Chicago',
       i.body, i.outcome, i.created_at
  from prospect_interactions i
 where i.organizer_id is not null
   and not exists (select 1 from organizer_activities a
                    where a.organizer_id = i.organizer_id and a.body = i.body
                      and a.created_at = i.created_at);

-- ---------------------------------------------------------------------
-- 2 · Next actions
-- ---------------------------------------------------------------------
create table if not exists organizer_tasks (
  id            uuid primary key default gen_random_uuid(),
  organizer_id  uuid not null references organizers(id) on delete cascade,
  title         text not null check (length(title) between 1 and 200),
  due_on        date,
  due_time      time,
  done_at       timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists organizer_tasks_org_idx
  on organizer_tasks (organizer_id, done_at, due_on);

comment on table organizer_tasks is
  'Next actions for an organizer (042). The earliest open one is mirrored onto organizer_private.next_action / next_action_on for the list.';

alter table organizer_tasks enable row level security;

create or replace function organizer_tasks_sync() returns trigger
language plpgsql as $$
declare
  org uuid := coalesce(new.organizer_id, old.organizer_id);
  t record;
begin
  select title, due_on into t
    from organizer_tasks
   where organizer_id = org and done_at is null
   order by due_on asc nulls last, created_at asc
   limit 1;
  update organizer_private
     set next_action = t.title, next_action_on = t.due_on
   where organizer_id = org;
  return null;
end;
$$;

drop trigger if exists organizer_tasks_sync on organizer_tasks;
create trigger organizer_tasks_sync
  after insert or update or delete on organizer_tasks
  for each row execute function organizer_tasks_sync();

-- Every next action already typed becomes the organizer's first task.
insert into organizer_tasks (organizer_id, title, due_on)
select x.organizer_id, left(x.next_action, 200), x.next_action_on
  from organizer_private x
 where nullif(trim(x.next_action), '') is not null
   and not exists (select 1 from organizer_tasks t where t.organizer_id = x.organizer_id);

-- ---------------------------------------------------------------------
-- 3 · Summary
-- ---------------------------------------------------------------------
alter table organizer_private
  add column if not exists summary text,
  add column if not exists summary_at timestamptz,
  add column if not exists summary_source text
    check (summary_source is null or summary_source in ('ai','staff'));

comment on column organizer_private.summary is
  'Where we stand with this organizer: interest in listing, using COMPETE and partnering (042). Drafted by Claude from the touch points on request, or written by staff.';
