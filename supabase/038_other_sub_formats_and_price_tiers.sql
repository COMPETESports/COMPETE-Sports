-- 038_other_sub_formats_and_price_tiers.sql
-- ---------------------------------------------------------------------
-- Two requests from Tom, 8 Dec 2026.
--
-- 1. "Other" sub-formats. "We are encountering more and more formats
--    that are not the norm or common but do occur often enough or
--    annually within some of the major organizer events." The common
--    sub-formats (KOB, QOB, the two blind draws, Shorties) stay as chips
--    on the bracket builder; everything else goes in a searchable "Other
--    sub-format" box, and staff can add a new one from that box.
--    Seeded with the ones met while entering real events:
--      Gender-blind          Pottstown Rumble quads, "any mix of players"
--      King & Queen of the Court   Hyden Beach (rotating partners)
--      King & Queen of the Grass   Pottstown Rumble 60+
--      Age 40+ / 50+ / 60+   Pottstown Rumble masters doubles. (The
--                            Masters DIVISION means 55+; these are the
--                            organizer's own age brackets.)
--
-- 2. Price schedules. "Early bird: $100 per team if registered by 12/12
--    ... Final pricing: $150 per team if registered after 12/19", and the
--    listed price changes by itself when a date passes.
--    events.entry_fee_cents stays the REGULAR (final) price. Each earlier
--    price is a row here: price, optional label, and the last day it
--    applies ("if registered by"). The app shows whichever applies today.
--
-- Also fixes a rule that blocked two brackets differing only by
-- sub-format ("Men's Doubles AA" and "Men's Doubles AA – Gender-blind"):
-- the unique key now includes sub_format_id. The builder already treats
-- those as separate brackets; the database refused them.
--
-- Before this runs, the app hides the Other box and the price schedule
-- quietly. Safe to run twice.
--
-- NOTE: player profile round two moves to 039.

set lock_timeout = '5s';

-- ---- 1. Common vs other sub-formats --------------------------------
alter table sub_formats
  add column if not exists is_common boolean not null default false;

comment on column sub_formats.is_common is
  'True: offered as a chip on the bracket builder. False: in the searchable "Other sub-format" box (038).';

update sub_formats sf set is_common = true
  from sports s
 where s.id = sf.sport_id and s.slug = 'volleyball'
   and sf.slug in ('kob', 'qob', 'solo-blind-draw', 'partner-blind-draw', 'shorties');

insert into sub_formats (sport_id, slug, name, registers_as, requires_surface, requires_gender, display_order, is_common)
select s.id, v.slug, v.name, v.registers_as, v.surface, null, v.ord, false
from sports s
cross join (values
  ('gender-blind',            'Gender-blind (any mix of players)', 'partner',    null,    100),
  ('king-queen-of-the-court', 'King & Queen of the Court',         'individual', null,    110),
  ('king-queen-of-the-grass', 'King & Queen of the Grass',         'individual', 'grass', 120),
  ('age-40-plus',             'Age 40+',                           'partner',    null,    130),
  ('age-50-plus',             'Age 50+',                           'partner',    null,    140),
  ('age-60-plus',             'Age 60+',                           'partner',    null,    150)
) as v(slug, name, registers_as, surface, ord)
where s.slug = 'volleyball'
on conflict (sport_id, slug) do nothing;

-- ---- 2. A bracket is format + division + sub-format -----------------
alter table event_brackets drop constraint if exists event_brackets_unique;
alter table event_brackets
  add constraint event_brackets_unique
  unique nulls not distinct (event_id, format_id, division_id, sub_format_id);

-- ---- 3. Price schedule --------------------------------------------
create table if not exists event_price_tiers (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references events(id) on delete cascade,
  label       text check (label is null or char_length(label) between 1 and 60),
  price_cents integer not null check (price_cents >= 0),
  -- The last day this price applies: "if registered by 12/12".
  ends_on     date not null,
  created_at  timestamptz not null default now(),
  unique (event_id, ends_on)
);

comment on table event_price_tiers is
  'Earlier prices for an event (early bird etc). events.entry_fee_cents is the regular price after the last of these ends (038).';

create index if not exists event_price_tiers_event_idx on event_price_tiers (event_id);
alter table event_price_tiers enable row level security;

-- ---- 4. The public view carries the schedule ----------------------
-- Every column copied from 027 unchanged; price_tiers appended at the end
-- (create or replace view can only add columns at the end).
create or replace view event_discovery as
select
  e.id,
  e.slug,
  e.name,
  e.event_type,
  e.starts_on,
  e.ends_on,
  e.start_time,
  e.registration_deadline,
  e.entry_fee_cents,
  e.fee_basis,
  e.payout_text,
  e.event_page_url,
  e.flyer_url,
  e.notes,
  e.status,
  e.featured,
  e.featured_rank,
  e.featured_until,
  sp.slug  as sport_slug,
  sp.name  as sport_name,
  coalesce(su.surface_slugs, '{}') as surface_slugs,
  coalesce(su.surface_names, '{}') as surface_names,
  o.name   as organizer_name,
  o.contact_email as organizer_email,
  v.name   as venue_name,
  v.address_line,
  v.city,
  v.state,
  v.postal_code,
  v.latitude,
  v.longitude,
  v.geo_precision,
  coalesce(f.format_slugs, '{}')    as format_slugs,
  coalesce(f.format_names, '{}')    as format_names,
  coalesce(f.genders, '{}')         as genders,
  coalesce(d.division_slugs, '{}')  as division_slugs,
  coalesce(d.division_names, '{}')  as division_names,
  d.top_skill_rank,
  e.league_days,
  e.league_weeks,
  e.playoffs,
  coalesce(ln.league_nights, '{}') as league_nights,
  coalesce(fl.format_labels, '{}') as format_labels,
  -- 038: the price schedule, earliest first. Empty for most events.
  coalesce(pt.price_tiers, '[]'::jsonb) as price_tiers
from events e
join sports sp       on sp.id = e.sport_id
left join organizers o on o.id = e.organizer_id
left join venues v    on v.id = e.venue_id
left join lateral (
  select array_agg(sf.slug order by sf.display_order) as surface_slugs,
         array_agg(sf.name order by sf.display_order) as surface_names
  from event_surfaces es join surfaces sf on sf.id = es.surface_id
  where es.event_id = e.id
) su on true
left join lateral (
  select array_agg(fm.slug order by fm.display_order) as format_slugs,
         array_agg(fm.name order by fm.display_order) as format_names,
         array_agg(distinct fm.gender)                as genders
  from event_formats ef join formats fm on fm.id = ef.format_id
  where ef.event_id = e.id
) f on true
left join lateral (
  select array_agg(dv.slug order by dv.display_order) as division_slugs,
         array_agg(dv.name order by dv.display_order) as division_names,
         min(dv.skill_rank)                           as top_skill_rank
  from event_divisions ed join divisions dv on dv.id = ed.division_id
  where ed.event_id = e.id
) d on true
left join lateral (
  select array_agg(ld.plays_on order by ld.plays_on) as league_nights
  from league_dates ld
  where ld.event_id = e.id and not ld.skipped
) ln on true
left join lateral (
  select array_agg(label order by ord, label) as format_labels
  from (
    select distinct
           fm.name || coalesce(' – ' || sf.name, '') as label,
           fm.display_order as ord
      from event_brackets b
      join formats fm          on fm.id = b.format_id
      left join sub_formats sf on sf.id = b.sub_format_id
     where b.event_id = e.id
  ) x
) fl on true
left join lateral (
  select jsonb_agg(jsonb_build_object(
           'label', t.label, 'price_cents', t.price_cents, 'ends_on', t.ends_on)
         order by t.ends_on) as price_tiers
  from event_price_tiers t
  where t.event_id = e.id
) pt on true;

-- Check: the new sub-formats, and an empty price table.
select
  (select count(*) from sub_formats where not is_common) as other_sub_formats,
  (select count(*) from event_price_tiers)              as price_steps;
