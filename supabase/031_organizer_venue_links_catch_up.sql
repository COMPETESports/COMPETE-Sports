-- 031_organizer_venue_links_catch_up.sql
-- ---------------------------------------------------------------------
-- Catch the organizer -> venue links up with every event entered since
-- 018 ran on 4 Nov. 30 Nov 2026.
--
-- Tom, 30 Nov: picking an organizer on the event form should offer the
-- venues they use, and every event saved should teach the organizer's
-- profile its venue. The code now does that on every staff save and on
-- every approved submission. This fills the gap between 4 Nov and today,
-- when events were saved and no link was written.
--
-- Same rules as 018's backfill:
--   - a new pair is marked 'event', so it is clear nobody stated it;
--   - ON CONFLICT DO NOTHING, so a link a person made is never touched;
--   - an organizer with no home venue gets their most-used one as home.
-- Pending and declined public submissions are left out: they are not
-- facts until Tom approves them.
--
-- Data only, no schema change. Safe to run twice.

insert into organizer_venues (organizer_id, venue_id, source)
select distinct e.organizer_id, e.venue_id, 'event'
  from events e
 where e.organizer_id is not null
   and e.venue_id is not null
   and e.status not in ('pending', 'declined')
on conflict (organizer_id, venue_id) do nothing;

with ranked as (
  select e.organizer_id, e.venue_id,
         row_number() over (
           partition by e.organizer_id
           order by count(*) desc, max(e.starts_on) desc
         ) as rank
    from events e
   where e.organizer_id is not null
     and e.venue_id is not null
     and e.status not in ('pending', 'declined')
   group by e.organizer_id, e.venue_id
)
update organizer_venues ov
   set is_home = true
  from ranked r
 where ov.organizer_id = r.organizer_id
   and ov.venue_id = r.venue_id
   and r.rank = 1
   and not exists (
     select 1 from organizer_venues x
      where x.organizer_id = ov.organizer_id and x.is_home
   );

-- What it did, to read in the results panel.
select count(*)                          as links_total,
       count(*) filter (where is_home)   as home_venues,
       count(distinct organizer_id)      as organizers_with_venues
  from organizer_venues;
