-- 035 · Volleyball only; no sport is "next" (Tom, 7 Dec 2026)
--
-- COMPETE launches with volleyball and grows focused on volleyball for the
-- foreseeable future. The next sport is not chosen in advance; it will be
-- whichever the demand data supports (Admin → Demand).
--
-- Migration 025 marked pickleball 'next'. That told players "Pickleball is
-- next" on their profile and gave it an (empty) Communities page. This
-- makes it 'coming_soon' like every other sport, so:
--   - the profile groups it with the others under "tick to tell us you play"
--   - its empty Communities page goes away
--   - players who already ticked it keep the tick; that tick is the data
--
-- Nothing is deleted. Pickleball's surfaces, formats and divisions stay in
-- the database for the day it returns. Safe to run more than once.

-- Give up after 5 seconds if the table is busy; if so, click Run again.
set lock_timeout = '5s';

update sports set launch_status = 'coming_soon' where slug = 'pickleball';

-- What it should show: volleyball live, everything else coming soon.
select launch_status, count(*) as sports,
       string_agg(name, ', ' order by name) filter (where launch_status <> 'coming_soon') as named
  from sports
 group by launch_status
 order by launch_status;
