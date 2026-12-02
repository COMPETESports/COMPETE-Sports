# The work split — with Claude, and without

Rewritten 9 Nov 2026, after the organizer merge landed. Everything
outstanding, sorted by whether it needs a session with Claude or can be
done alone, with honest time estimates.

**Estimates assume nothing goes wrong.** Roughly right so far except
where noted — Google Maps was estimated at 60 minutes and took three.

---

# Where things stand, 9 Nov

Done today, in one sitting:

- **The organizer merge.** 1,310 researched records and 271 event-based
  organizers are now one table of 1,581. Nothing left unlinked, no
  orphaned call history. Legacy VTC is findable.
- **Private data split out.** Phone numbers, notes and pipeline moved to
  a table the public site cannot read. Only name, city, state, website
  and an opt-in public email are readable.
- **The Organizers page rebuilt** — searchable, filtered, paged at 50,
  with a has-events filter and a duplicate flag.
- **The organizer profile rebuilt** — Organization Information,
  Contacts, Pipeline, all editable in one place. Per-platform social
  fields. Multiple named contacts, collapsible, with a primary.
- **Confidence scale** — 0 Disqualified to 5 Victorious, filterable and
  sortable.
- **Square input fields**, fixing the rounded-pill clipping.
- **A merge data-loss bug found and fixed** before it was hit: merging
  two organizations would have destroyed the loser's phone, notes,
  status and contacts.

Migrations 020 and 021 are run. **Today's code is staged but not yet
committed.**

---

# Update, 10 Nov — leagues visible to players (A2), code written

Pulled forward from Wednesday. Code is on disk; **three steps left, all
Tom's:** run migration 023, run the checks (C1), commit and push.

What changed:
- Migration **023** adds a league's night, length, playoffs and playing
  nights to the search view.
- **A league stays in search until its last night** (Tom's call, 10 Nov),
  sorted by its next night, and marked "Night 3 of 8" while underway.
  Same rule on the homepage rails and "Also near".
- **Event type filter** — Tournaments / Leagues / Open play — first in
  the filter panel, with counts.
- **League card** — League chip, next night in the date block, and a
  line like "Tuesdays · 8 weeks · 7:00 PM · Playoffs · Jan 5 – Feb 23".
- **League event page** — night and season in the sidebar, and a Season
  schedule listing every night, with skipped nights and their notes.
- 6 new unit tests (`tests/league.test.ts`). Type-check passes.

Not covered yet, small follow-ups:
- The Communities map counts still use the old date test, so an underway
  league isn't counted there.
- "Add to calendar" on a league gives one entry, not the whole season.

---

# This week, by day

## Monday 9 Nov — done
The merge, the rebuilt pages, the confidence scale. ✓

## Tuesday 10 Nov

| | |
|---|---|
| **Retire the old CRM screens** — 20 min, with Claude | ✓ done |
| **Leagues visible to players** — with Claude | ✓ code done — run 023, check, commit |
| Get the EIN by Form SS-4 (ref. 101 closed the online path) | 30 min, alone |
| Call Pete about the lawyer lead | 15 min, alone |
| Commit and push today's work | 5 min, alone |

## Wednesday 11 Nov

| | |
|---|---|
| "Add to Google Calendar" link from the next-action date | 20 min, with Claude |
| Enter the first batch of 2027 events | 45 min, alone |

## Thursday 12 Nov

| | |
|---|---|
| Finish the 2027 events | 45 min, alone |
| Rotate the database password (**was due today**) | 10 min, alone |
| Open the business bank account | 1 h, alone |
| Venue pins for upcoming events only | 30 min, alone |

## Friday 13 Nov

| | |
|---|---|
| The public organizer page — 2–3 h, with Claude | the partner pitch |
| Review the 25 flagged duplicate organizers | 20 min, alone |

**Operating agreement due 23 Nov.** Two weeks out as of today.

---

# A · Needs a session with Claude

## A1 · Retire the old CRM screens — ✓ done 10 Nov
Removed from the nav, bannered, all five writes refuse.

## A2 · Leagues visible to players — ✓ code done 10 Nov
See the 10 Nov update above. Waiting on migration 023 and Tom's checks.

## A3 · "Add to Google Calendar" link — 20 minutes
A link generated from the next-action date. No OAuth, no Google Cloud
project. One-way and manual, but it covers the actual fear, which is
forgetting a follow-up. The full integration is a separate plan —
`claude/google-workspace-plan.md`, scheduled for the coming months.

## A4 · The public organizer page — 2–3 hours
The thing you show a partner and say "this is live, it's free." Does not
exist yet. Now has real data behind it: 1,581 organizations with venues
and event history attached.

## A5 · Pasting a URL into the flyer reader — 45 min
Built for images on 4 Nov; URLs were scoped in and cut.

## A6 · Event series — 2 hours
One umbrella record holding the individual days, for brands like Waupaca
Boatride that run several tournaments under one name.

## A7 · Smaller, whenever

| | |
|---|---|
| Test open play together — never once exercised | 20 min |
| Calendar picker for genuine multi-day events | 1 hour |
| Rename `league_days` → `recurs_on` (naming debt from 019) | 30 min |
| Meta Pixel install | 30 min |
| Delete `OrganizerList.tsx` and `OrganizerDetails.tsx`, now unused | 10 min |
| Communities map counts: count underway leagues | 15 min |
| League "Add to calendar": whole season, not one night | 30 min |

---

# B · Alone, no laptop needed

## B1 · Get an EIN — 30 minutes · **overdue**
The online application failed with reference 101, a name-conflict code,
and the phone line was too busy. The remaining route is **Form SS-4 by
fax or mail**. Check the current fax number on irs.gov at the time of
filing rather than trusting any number found in a search — most results
are resellers. Needed before the bank account.

## B2 · Open a business bank account — 1 hour
Then move Google Cloud, Workspace, Squarespace and Anthropic billing
onto it and reimburse what has gone on a personal card. Checklist in
`claude/business-operations.md`.

**Why it matters:** an LLC protects personal assets only while the
company is run as something separate. Mixing business costs onto a
personal card is the most common way that protection is lost. Spend is
under $30/month — this is about structure, not money.

## B3 · Call Pete about the lawyer lead — 15 minutes
The only launch item on someone else's clock. Morgan could not advise;
Pete produced a lead on 4 Nov.

## B4 · Draft the operating agreement — due 23 Nov
A binding internal contract covering ownership, management
responsibilities and operating rules. Single-member, so it is short, but
it is part of what keeps the liability shield real.

## B5 · Confirm two things by phone — 30 minutes
- **Players Sport & Social** — five 2027 dates appear on the tournament
  index but the event pages still show 2026. One call settles all five.
- **Flannagan's Dublin** — "week of January 3rd" states no year.
  ⚠️ Registration is already open and the season starts the first week
  of January. Call before mid-December regardless.

---

# C · Alone, with a laptop

## C1 · Run the checks Claude cannot — 10 minutes
```
cd ~/Desktop/COMPETE-Sports
npm run build
npm run test:unit
```
Claude's shell is Linux and the project's compiled tools are built for
macOS, so neither runs from that side. The build is the same check
Vercel runs, so a failure here is a failure there.

## C2 · Enter the 13 further 2027 events — 90 minutes
Nine Ann Arbor leagues, Belleville IL, Corvallis OR, Tampa YMCA,
Flannagan's. Firm dates with sources in `claude/2027-schedule-watch.md`.
Three carry a caveat worth a call first.

## C3 · Review the 25 flagged duplicates — 20 minutes
`/admin/organizers?review=yes`. The merge now carries contacts, notes
and pipeline across safely — it did not before 9 Nov.

## C4 · Venue pins — 1–2 min each, ~160 left
`/admin/venues/pins`, ordered by what is at stake. **Do not grind all of
them.** The ones with upcoming events are the job; 2022 venues are
history.

## C5 · Work the cleanup page — open-ended
46 events with no venue, 12 with no organizer, 2 with impossible
deadlines. `/admin/cleanup`, built to be deleted once empty.

## C6 · Rotate the database password — 10 minutes · **due 12 Nov**
Scheduled from the week it could not be found. Into a password manager
this time.

---

# If there is only an hour

**Run 023 + C1 + commit**, then **B1 + B3.** Leagues go live, then the
EIN and the lawyer.

# If there is only ten minutes

**B3.** Call Pete. It is the only item that starts someone else working.
