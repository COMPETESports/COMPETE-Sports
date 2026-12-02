# Open play as a dated series — spec

Requested by Tom, 15 Nov 2026, after entering the first real open play
event. **Decided and built the same day** (session end, 15 Nov). Pushed
at session end; verify on the live site at the start of the next session.

## Why

Open play shipped 4 Nov as "runs until further notice": nights + hours,
no end date. Tested for the first time on 15 Nov. Two save bugs were fixed
that day (see below), but using it showed the model itself was wrong:

- On the site it read as one date (the next session), not a series.
- "Until further notice" never expires, so a session that quietly stopped
  stays listed forever. Players drive to an empty gym.
- An organizer could not cancel one week.

## Decisions — Tom, 15 Nov

1. **12 weeks maximum.** The form asks *"How many weeks will this open play
   be running?"*, 1 to 12. Typing more is capped to 12 on screen.
2. **Every date shown and switchable**, exactly like a league. Cancelling
   one week = switching that date off with a reason; players see it
   crossed out ("No play · gym closed").
3. **Renew = duplicate with everything copied, editable before saving.**
   The dates carry on from the night after the last session. Staff-only
   (there is no organizer login yet).
4. **Two-week warning approved** — the admin events list flags an approved
   open play series whose last session is within 14 days, with a link
   straight to Renew.
5. **Search card** reads like a league: "Tuesdays & Thursdays · next: Nov 17",
   with an *Open play* chip.
6. **A series nobody renews quietly drops off the site.** Tom stays in
   contact with organizers about renewing or their timeline.

## How it was built

Reuses the league machinery rather than a parallel system:

| Need | Where |
|---|---|
| Nights + a list of dates | `league_days` + `league_dates`, via `LeagueSchedule` (new props: `weeksLabel`, `maxWeeks`, `showPlayoffs`) |
| Date maths, usable on the server too | `src/lib/series-dates.ts` (moved out of LeagueSchedule.tsx), plus `renewalStart()` |
| Validation (1–12 weeks, ≥1 date on) | `saveEvent` schema in `admin.ts` |
| Stays in search while it runs | `playsBetween()` / `nextOn()` in queries.ts — now `league` or `open_play` |
| Card, event page, calendar | `EventCard`, `events/[slug]/page.tsx` ("Session dates"), `calendar.ts`, `AddToCalendar` ("Add all sessions to calendar") |
| Renew | Button on the admin event page → `/admin/events/new?from=<id>&renew=1` |
| Two-week warning | `admin/events/page.tsx`, `ends_in` column |
| Tests | `tests/series-dates.test.ts` — 12 weeks of Tue+Thu = 24 sessions; renewal follows on with no gap or overlap |

`is_ongoing` is no longer offered for new events. The column stays (no
data deleted). Tom's one test event entered as "until further notice" is
re-saved with 12 weeks.

## Fixed on 15 Nov while testing (before the redesign)

- The "does it end?" control was one toggle showing its current state;
  replaced with two explicit choices (since superseded by the weeks
  question).
- An ongoing session's disabled end date was sent as nothing, failed
  validation, and could never be saved. Fixed in `admin.ts`.
