-- 040_age_divisions.sql
-- ---------------------------------------------------------------------
-- Age groups become divisions (Tom, 10 Dec 2026).
--
-- "For divisions, we will remove Masters 55+ as a displayed option, and
-- add a drop down menu of alternative division options, including the
-- Masters 55+, age 40+, age 45+, age 50+, age 55+, age 60+."
--
-- Since 038 the organizers' own age brackets (Pottstown's 40+/50+/60+,
-- Snowbird Masters' 45+…65+) were SUB-formats. Every one of the 18
-- brackets using them has no skill division, so in practice the age was
-- the division. This makes it so:
--   1. Age 40+ … Age 65+ are added as volleyball divisions, after Masters.
--      (65+ was not in Tom's list but Snowbird Masters runs it.)
--   2. Those 18 brackets move from the age sub-format to the matching
--      age division, and event_divisions follows.
--   3. The six age sub-formats are deleted, so the sub-format search no
--      longer offers a second, competing "Age 50+".
-- The bracket builder shows Masters and the ages in an "Age divisions"
-- dropdown instead of as chips (any division whose slug is 'masters' or
-- starts 'age-').
--
-- Safe to run twice.
--
-- NOTE: player profile round two moves to 041.

set lock_timeout = '5s';

-- 1. The age divisions. skill_rank is NOT NULL; Masters uses 9 (age, not
--    skill), and so do these.
insert into divisions (sport_id, slug, name, skill_rank, display_order, descriptor, is_active)
select s.id, v.slug, v.name, 9, v.ord, v.descriptor, true
from sports s
cross join (values
  ('age-40-plus', 'Age 40+', 91, 'Age 40 and over'),
  ('age-45-plus', 'Age 45+', 92, 'Age 45 and over'),
  ('age-50-plus', 'Age 50+', 93, 'Age 50 and over'),
  ('age-55-plus', 'Age 55+', 94, 'Age 55 and over'),
  ('age-60-plus', 'Age 60+', 95, 'Age 60 and over'),
  ('age-65-plus', 'Age 65+', 96, 'Age 65 and over')
) as v(slug, name, ord, descriptor)
where s.slug = 'volleyball'
on conflict (sport_id, slug) do nothing;

-- 2. Move brackets from the age sub-format to the age division (same slug).
--    Only brackets with no division, which is all of them today.
with moved as (
  update event_brackets b
     set division_id = d.id, sub_format_id = null
    from sub_formats sf
    join divisions d on d.sport_id = sf.sport_id and d.slug = sf.slug
   where b.sub_format_id = sf.id
     and sf.slug like 'age-%-plus'
     and b.division_id is null
  returning b.event_id, b.division_id
)
insert into event_divisions (event_id, division_id)
select distinct event_id, division_id from moved
on conflict do nothing;

-- 3. Retire the age sub-formats, once nothing uses them. (A bracket that
--    somehow had both an age sub-format AND a skill division keeps its
--    sub-format, and so does the sub-format.)
delete from sub_formats sf
 where sf.slug like 'age-%-plus'
   and not exists (select 1 from event_brackets b where b.sub_format_id = sf.id);
