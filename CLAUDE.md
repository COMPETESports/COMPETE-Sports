# COMPETE — working notes for Claude

Read this first. It is the project's memory: what COMPETE is, how Tom
works, what has already been decided, and the conventions that keep the
codebase coherent.
If something here conflicts with an instinct, this file wins — most of these
lines exist because the obvious thing was tried and was wrong.

Owner: Tom Heimrich. He addresses Claude as **Randy**.

---

## What this is

An **event discovery platform for adult recreational sports in the United
States**. **Volleyball only** — at launch and for the foreseeable future
(Tom, 7 Dec 2026); the next sport is chosen later from demand data
(Admin → Demand), not in advance. Players find tournaments,
leagues and open play in one place instead of across a dozen Facebook groups.
Organizers get their events in front of players.

**Mission** (Tom, 8 Dec 2026): serve people. Make it easier for players to
discover events to take part in, and partner with organizers to take the
administrative work off their plate so they can focus on running the event
and the player experience. And use digital technology to create and
strengthen in-person community: relationships, new friendships and
connections through what we love doing in person.

**Core operating values are founded in Christian values** (Tom, 8 Dec
2026): integrity, justice, servant leadership, excellence and diligence,
stewardship, compassion and dignity, humility and rest, with the Fruit of
the Spirit (Gal. 5:22–23) as the character behind them, and creating value
for stakeholders. Full table with Scripture in `BUSINESS-PLAN.md` §2. In
practice they back rules already here: honest data (integrity), never
charging players for discovery (justice), privacy by default (dignity),
no paid service where a free one works (stewardship). Weigh product and
business suggestions against them.

**COMPETE does not process registrations or payments.** Decided 2 Oct 2026.
It is a discovery layer that links out to whatever the organizer already
uses. The long-term vision (registration, payments, bracket generation, live
scoring) is real but explicitly later, and nothing is being built toward it
beyond keeping `registration_url` on the bracket so an internal record could
attach there one day without a migration.

**Players are the product; organizers are the customer.** Revenue is
expected from the supply side, and **nothing is charged at launch**.
**Pricing is deliberately undecided** (Tom, 7 Dec 2026): no price, tier or
who-pays-what until the site has launched and is gaining traction. The
$10/$15/$20 figures from 1 Oct are survey reference points, not a plan —
don't build toward them. Charging players for discovery is wrong:
the survey showed willingness to pay is flat across usage, and someone who
cannot spare $5 is exactly the person who most needs to find a cheap local
event.

---

## Stack

- **Next.js 15** (App Router, RSC, Server Actions), TypeScript, Tailwind v3
- **PostgreSQL** on Supabase, queried with **`postgres.js`** — no Supabase
  SDK anywhere. The app talks to a plain connection string, so moving to any
  other Postgres host is a connection-string change. Keep it that way.
- **Vercel** for hosting
- **scrypt** password hashing, server-side sessions (opaque token in cookie,
  SHA-256 stored, revocable)
- Geocoding from a **bundled US postal table** (`zipcodes` npm). No Mapbox,
  no key, no bill — deliberately removed 2 Oct.
- Playwright e2e + `node --test` units. **72 unit tests passing (7 Dec).**

### Commands
```bash
npm run dev            # local server
npm run build          # production build
npm test               # units then e2e (e2e needs a server running)
npm run data:prepare && npm run db:seed          # core seed
npm run data:history  && npm run db:seed:history # 2022-24 archive
```

---

## Taxonomy — Tom's vocabulary, do not "correct" it

| Axis | Values |
|---|---|
| **Surface** | Beach · Grass · Turf · Indoor |
| **Format** | Doubles (2v2) · Triples or Trips (3v3) · Quads (4v4) · Sixes (6v6) · Blind Draw |
| **Gender** | Men's · Women's · Co-ed · Reverse Co-ed |
| **Division** | Open · AAA · AA · A · BBB · BB · B · C, plus age divisions in a dropdown: Masters (55+), Age 40+ / 45+ / 50+ / 55+ / 60+ / 65+ (040) |

**"Division" means the competitive skill tier.** Gender is a separate axis.
An earlier pass renamed the UI to "Skill level" on the reasoning that
volleyball players say "division" for the gender bracket. They do not. It was
reverted. Do not do it again.

Each division carries a plain-English `descriptor` in the database — Open
(Semi Pro), AAA (High Competitive), AA (Competitive), A (Low Competitive),
BBB (Advanced Recreational), BB (Recreational), B (Low Recreational). These
are data, not UI decoration: "BB" means nothing to a newcomer, and a player
who cannot place themselves does not enter.

Other settled points:
- **Reverse Co-ed is its own gender value**, not a flavour of coed. The
  format inverts which positions each gender may play, so showing it to
  someone who filtered for Co-ed is a wrong answer.
- **Blind Draw is a Format** (a registration style — you enter alone and are
  assigned a partner), for both sports.
- **Fives does not exist.** Not in Tom's list, zero of 398 imported events.
- **Masters stays on the division axis**, even though age is not skill. It is
  the axis organizers print it on.
- **C and Recreational are retired but not deleted** — real Phase 1 events
  used them. `divisions.is_active = false` hides them; the data survives.

---

## Decisions that are closed

Written up fully in `docs/claude/decisions-locked.md`.
Short version — do not rebuild these without Tom reopening them:

- **Ratings and reviews: cut.** Cold start, moderation liability, and
  publishing 2-star reviews of the customer you are invoicing. Use signals
  that cannot be gamed: "47 players saved this", "running since 2018".
- **Player rankings: cut.** Inventing a national ranking from an empty
  database is worse than having none.
- **Player "Upgrade to Premium": cut.** Contradicts the business model.
- **Date of birth: never collected.** Age brackets only.
- **Emergency contact: not collected.** Only makes sense if we took
  registrations.
- **Direct-message inbox: not built.** `mailto:` does the 90% version.
- **"What's filling up" capacity: approved, with a constraint.** COMPETE
  cannot measure it, so it is organizer-reported and the UI must say so. A
  database check rejects a count with no `capacity_updated_at`.

---

## Conventions that matter

**Honest data, always.** This is the strongest principle in the codebase.
- Never invent a value the source does not state. 136 imported events have no
  skill tier because the 2022 sheet has no such column — `division_id` is
  nullable and null means "the source does not say".
- `event_brackets.confirmed = false` marks every bracket derived by cross
  product rather than stated by an organizer. All 2,574 are currently false,
  because the source sheets list Sex, Format and Division(s) as independent
  comma lists and genuinely never record which combinations ran. **Confirmed
  brackets can only come from organizer submission.**
- Where a control fires, record what it did, at the time it did it — do not
  infer it later from state.

**Organizer skill words → divisions** (Tom, 10 Dec 2026; replaces the
9 Dec rule). When an organizer only says competitive / intermediate /
recreational: Competitive or Power → **Open**; Intermediate (alone) or
High intermediate → **A**; Low intermediate → **BB**; Recreation(al) →
**B**. A stated division (AA, BB…) always wins.

**Organizer emails on public pages** (Tom, 10 Dec 2026): a general address
with no person's name in it (info@, questions@, director@, a club-name
Gmail) is shown — tick "Show this email on their public page". An address
with a person's name (bob@, david.polk@) stays private unless Tom says
otherwise. Phones stay private.

**One event per day** (Tom, 8 Dec 2026). A tournament weekend or festival
is entered as one event per day, because each day has its own offerings and
players register by day (SSOVA: men's/women's Saturday, coed Sunday). Use
Duplicate for the next day. Only a bracket that genuinely spans days on one
registration stays a single multi-day event (e.g. Pottstown Pro: pools day
one, bracket day two). Group the days with **Part of a series** on the
event form (036, `event-series.ts`, Admin → Series, public `/series/<slug>`).

**No published registration date** on a weekend event → the form fills in
the Thursday before (Tom, 8 Dec), and it is stored as a suggestion
(`registration_deadline_suggested`, 037): players see "suggested — check
with the organizer". A date the organizer published always wins.

**Price schedules** (Tom, 8 Dec 2026; 038). The Entry fee is the
REGULAR price; earlier prices (early bird…) are rows in `event_price_tiers`
with the last day each applies. `normalise()` swaps in today's price
(`price-tiers.ts`, Eastern date) so every card and page shows what a
player would pay today; `PriceSchedule` lists the steps on the event page.

**Sub-formats: one search** (Tom, 9 Dec 2026; superseding 8 Dec's chips +
"Other"). Every sub-format is found by typing in the bracket builder's
Sub-format box; `is_common` only orders the matches. Staff can add a new
one there, and the list is meant to keep growing (High-Low Nets added
9 Dec for MSOE). A bracket is unique on format + division + sub-format.

**Colour is semantic.** Each playing surface owns a neon hue everywhere it
appears: beach orange, grass green, indoor blue, turf purple (also the
accent). Never reassign; a fifth surface needs a fifth hue. **One exception,
Tom's call on 10 Nov 2026: the US map.** It colours states by Census region
(Northeast teal, Midwest orange, South purple, Pacific lime, Mountain red),
shaded by event count. It holds because the map carries no surface chips and
its legend names the regions. See `map-scale.ts` and `map-regions.ts`; do
not let region hues leak anywhere else.

**Measure contrast, do not eyeball it.** Every pairing in `globals.css` has a
recorded ratio. Three failed a first draft at ~4.4 and were adjusted. There
is a short WCAG luminance script; re-run it before changing any colour.

**Neon decorates, off-white carries body text.** A neon may be a heading, a
number, a chip, a border or a glow. Never a paragraph.

**Fonts are self-hosted** via Fontsource (Titan One, Fredoka, Nunito), not
pulled from Google at runtime. Google Fonts is unreachable from the build
environment, so an `@import` fell back to system faces *silently* — every
design screenshot before 2 Oct was showing fallbacks. A self-hosted font
cannot fail quietly.

**Comments explain why, not what.** Especially where the obvious approach was
tried and rejected.

---

## Compliance — treat as load-bearing

Tom has stated that legal compliance around minors is of the utmost
importance. The age gate is self-reported, so the obligation is visibility
and evidence, not prevention.

- Database constraints: a minor's profile **cannot** hold a phone number, and
  no phone means no alerts. `saveProfile` revokes every live SMS consent when
  a number leaves.
- `age_bracket_changes` is **append-only and enforced** — a trigger refuses
  deletes and refuses any edit except writing the delivery receipt.
- **The direction that matters is under-18 → adult**, not the reverse. Going
  *to* under-18 engages protections automatically. Going *from* it is what a
  minor would do to unlock texting.
- `/admin/compliance` is the review queue, and includes a standing check that
  no under-18 profile holds contact data. It must always read zero.
- Alerts need `RESEND_API_KEY`. Without it they log and are marked **"not
  sent"** — deliberately visible rather than silently failing.

TCPA consent evidence lives in `sms_consents` (append-only, versioned
disclosure text). COPPA is avoided by a 13+ account floor. `LEGAL_ENTITY`
and `GOVERNING_STATE` in `src/lib/legal.ts` were confirmed 6 Oct — COMPETE
SPORTS LLC, Missouri. **Neither `/privacy` nor `/terms` has been reviewed by
a lawyer**, and that is still outstanding.

---

## Where things are

```
src/app/            routes (App Router)
  admin/compliance/ the age-gate review queue
src/lib/
  queries.ts        discovery search, facets, bracket-aware filtering
  accounts.ts       sessions, registration, profiles, consent
  compliance.ts     age-bracket audit + operator alerts
  map-scale.ts      the US map's colours: region hue, shaded by count
  map-regions.ts    Census regions for the map (NOT regions.ts, the rail's 8)
  calendar.ts       .ics files + Google/Apple/Outlook links; league = whole season
  legal.ts          entity, governing state, contact address
  organizers-admin.ts  the organizer list, profile, merge, contacts, venues
  organizer-fields.ts  types + constants for the above ('use server' split)
  venues-admin.ts      venue list, merge (carries organizer links), profile, delete
  organizer-venue-links.ts    linkVenueFromEvent — every save teaches the CRM
  organizer-venue-options.ts  which venues to offer once an organizer is picked
  read-flyer.ts        the vision model that reads an event flyer
  crm.ts               RETIRED 9 Nov — reads work, all writes refuse
  crm-activity.ts      Pipeline CRM (042): touch points, next actions, Claude-drafted summary
  crm-format.ts        its pure helpers (Central times, task calendar link, summary prompt)
supabase/           001 → 042, run in order. 016 is DELETED, not missing —
                    020 superseded it; the gap in the numbering is deliberate.
docs/claude/        the long-form project docs (moved from claude.ai, 1 Dec)
docs/project-files/ the SOW PDF
scripts/            seed + the 2022-24 import pipeline
tests/              *.spec.ts = Playwright, *.test.ts = node:test
DEPLOY.md           step-by-step deployment
```

**`BUSINESS-PLAN.md` (repo root) is the living business plan** (Tom,
7 Dec 2026): dated decision log, documents built, outstanding items with
owners. Update it in any session that makes a business or product
decision, closes an item in its §13, or changes a headline number — add a
dated line, never rewrite an old decision.

**The long-form docs live in `docs/claude/`.** Since 1 Dec 2026 (the move
to Claude Code) they are ordinary files in this repo and the master copy.
Before that they lived only in the claude.ai Project "COMPETE SPORTS", and
were copied here byte for byte (all 38, verified by checksum). Wherever an
older doc or commit says `claude/<name>.md`, read `docs/claude/<name>.md`.
`docs/claude/README.md` is the index.

The ones worth reading, and only when a task needs them:
- `docs/claude/work-split.md` — everything outstanding
- `docs/claude/events-to-enter.md` — confirmed events to add, with sources,
  plus the event-entry checklist
- `docs/claude/working-with-tom.md` — Tom's full saved preferences
- `docs/claude/scheduled-tasks.md` — what runs on its own, and the session
  routines
- `docs/claude/running-locally.md` — migrations and the dev server
- `docs/claude/competitors.md` — competitors reviewed (SpikePunk, 9 Dec) and ideas for Tom to review
- `decisions-locked.md`, `design-system.md`, `dictionary.md`

The SOW PDF is `docs/project-files/COMPETE SOW _ 09.2026.pdf`. It is a
roadmap only, not a contract.

**Still on claude.ai, not in the repo** (open them while signed in):
- **Build progress page** — https://claude.ai/artifact/FW4ahP1wzYvYbCXzKF1ZR4
- **Operating agreement draft** — https://claude.ai/artifact/K1AMUUcPzSfJ1GxvMgwWKK
- **Legal scope for Polsinelli** — https://claude.ai/artifact/QMubBj7D67tDHhhtenv51c
- **Privacy and terms (21 Oct text)** — https://claude.ai/artifact/4aYLLBzdNwbpEDK4MdxSud

**The weekly "2027 schedule watch" scheduled task** (Mondays 6:47 AM
Central) still writes its report to the claude.ai Project doc
`claude/2027-schedule-watch.md`. The repo copy is a 1 Dec snapshot; see
`docs/claude/scheduled-tasks.md`.

---

## Gotchas that have already cost time

- **Stale `next start` server.** Repeatedly looked like a code bug. Always
  rebuild *and* restart; `pkill -f next-server`, not `next start`.
- **Transaction pooler, port 6543.** Not 5432. The driver is configured for
  it (`prepare: false`) and they are not interchangeable.
- **Never let queries queue for a connection** (8 Dec 2026). On 6543, a
  query waiting for a free connection in postgres.js's pool can hang for
  good. Pool max is 20 (`db.ts`); keep any one page's `Promise.all` well
  under it, or split it into batches (the edit page hung at ~10 vs 8).
- **`postgres.js` returns `date` as a Date on some load paths**, so
  `Date >= '2026-10-02'` silently evaluates false. Normalise at the query
  edge — see `asDateStrings()` in `my-events.ts`.
- **Supabase free tier pauses after one week of inactivity.** Looks like an
  outage; it is a Restore click.
- **A migration can freeze the live site.** Changing a table waits for it
  to be free, and every query on that table lines up behind it until the
  2-minute statement timeout. Hence `set lock_timeout = '5s';` at the top
  of every migration. Vercel's Logs (filter: Error) show it as "canceling
  statement due to statement timeout" across unrelated pages.
- **Server Actions must be async** — exporting a non-async helper from a
  `'use server'` file breaks the build.
- **Tests:** chips uppercase via CSS; Next's route announcer also has
  `role=alert`; visually-hidden inputs need `check({force:true})`. Never
  assert on an element that was already on screen before the action — a
  profile-save test raced for exactly that reason.

---

## How Tom works

- **Anything Tom copies goes in its own fenced code block** (Tom, 23 Nov —
  "this is huge"): each Terminal command (`cd ~/Desktop/COMPETE-Sports`,
  `npm run build`, …) in a separate block, and the GitHub Desktop commit
  summary and description each in a block too, so each has a one-click
  copy button. Never inline code for things to paste.

- **Visual and kinesthetic learner.** Show him rather than describe.
- **Any SQL or Terminal command** gets one sentence on what it does, then
  the full how-to — which file, how to open it, where to paste it. Never
  assume he knows a step. He has asked for this more than once.
- He commits and pushes through **GitHub Desktop**. Hand him a summary line
  and a description, each in its own code block. Commit frequently; that is
  his standing rule. (In Claude Code, Claude *can* commit from his Mac, but
  only when Tom asks it to. Until he says otherwise, GitHub Desktop stays
  his way.)
- **Progress update at the start and end of every session**, in the
  build-progress page format.
- Disagree *before* building, not after.
- **Claude Code runs on Tom's Mac** (since 1 Dec 2026). So `npm run build`,
  `npm run test:unit` and the e2e tests now run directly — **run the build
  and unit tests before handing over a commit**, rather than asking Tom to.
  The old rule about never running `npm install` from a Linux shell no
  longer applies. Still, don't add or upgrade packages without asking Tom.
- **Migrations:** Claude writes the numbered `.sql`; Tom pastes it into the
  Supabase SQL Editor himself. Claude never runs one. **Every migration
  starts with `set lock_timeout = '5s';`** (Tom, 7 Dec) — a migration
  waiting for a busy table queues every page that reads it; on 7 Dec that
  froze the claim pages and Find events for ~10 minutes. With the line it
  fails fast ("lock timeout") and Tom just clicks Run again.
- **Explain any new tool or term before asking him to use it.** Plain
  language, short chunks, one step at a time. Full list in
  `docs/claude/working-with-tom.md`.
- **Honest data:** only verified information goes into the database. Leave
  a field blank rather than guess.

---

## Work sessions — start and end

Tom announces when a session starts and when it ends ("I have a 3 hour
window", "time to pause"). **Either announcement triggers a quality
assurance check** — standing instruction, 15 Nov 2026.

**The QA check**, the same at both ends so the two can be compared:
1. **Code** — `git status` (anything uncommitted?), last commits, and
   `tsc` type-check (`node node_modules/typescript/bin/tsc --noEmit`).
2. **Live site — REQUIRED at both start and end, never skipped (Tom,
   21 Nov)** — open https://www.joincompete.com in the browser: the
   homepage map draws with numbers on it, search returns cards, one event
   page opens. Numbers on the map also prove the database is awake.
3. **Carry-overs** — every "Still yours" item from the last session
   report on the build-progress page: done, or still open?
4. Report it as a short ✅ / ⚠️ list. Anything ⚠️ is raised before new work.

**At the start**, after the check — standing rule, Tom, 17 Nov:
1. **Review every dated task** in "Scheduled tasks" at the top of the
   build-progress page. Ask Tom about anything due or past due: done?
2. **Reschedule anything not done by its date** — new date, and an orange
   "moved from …" tag. Tom does not work every day and pivots are normal;
   a stale date on that page is the failure, not a missed task.
3. **Keep the Google Calendar in step.** Every dated task is also an
   all-day event on **tommy@joincompete.com**'s calendar (calendarId
   `tommy@joincompete.com`). It is written through the Google Calendar
   connector. In Claude Code, claude.ai connectors appear under `/mcp` when
   Tom is logged in with his claude.ai account. If it is missing there, say
   so rather than skipping the step. The connector is signed in as Tom's
   personal Gmail and has edit rights to the
   business calendar (shared 17 Nov). Tom sees it in both accounts. NOT the
   "COMPETE" calendar inside the personal account. Moving a date on the page means
   moving the calendar event too; finishing a task means deleting it.
   Titles start "P1 ·", "P2 ·", "P3 ·". All-day, shown as free, no guests,
   no notifications.
4. Read event counts from the live site, not from memory.
5. Then the start-of-session update, and a plan sized to his window.

**At the end**, after the check, in this order:
1. **Show what was built** — a screenshot or short walkthrough of each new
   feature. Tom is a visual learner; a feature he has not seen is not done.
2. **Glossary** — add any new term from the session to
   `docs/claude/dictionary.md`.
3. **Progress page** — the build-progress artifact
   (https://claude.ai/artifact/FW4ahP1wzYvYbCXzKF1ZR4) updated in place
   with two reports: this session, and the whole project. If this Claude
   Code session has no tool that can edit claude.ai artifacts, write the
   two reports in the chat instead. Tom then pastes them into a short
   claude.ai chat that updates the page.
4. **Hand-off note** — update "State, as of" below, so a brand-new
   conversation starts fully briefed. **And the business plan**
   (`BUSINESS-PLAN.md`): new dated decisions in §11, §13 items closed or
   added, §1 numbers re-read from /api/stats, a line in §15.
5. **Commit** — the build check, then the GitHub Desktop summary +
   description.
6. **End-of-day summary on the calendar** (Tom, 19 Nov) — an event on
   tommy@joincompete.com at **10:00 PM Central** that day (30 min, Tom,
   21 Nov — not all-day), titled "End of day · <date> — <theme>",
   free, no notifications: what was done, tomorrow's tasks (Tom's and the
   next session's), and the build-progress link.

## State, as of 11 Dec 2026 (end of session — Pipeline CRM)

**Live 11 Dec 10:30 PM Central (/api/stats):** 138 upcoming in 17 states,
107 in 2027, 693 all seasons, 1,591 orgs (111 listed), 221 venues (72
exact pins). Last commit 9834a8d. **Three weekend drafts still NOT
approved** (AVPA King & Queen, A Very Merry Chucktown, 6 Pack Santa's
Sixes, all Sat 12 Dec) — raise first next session. Tom left before
confirming today's dated tasks; all moved to Sat 12 / Mon 14 with
"moved from Fri 11 Dec" (calendar and progress page). Ask which got done.
Tom hasn't yet seen the CRM signed in: calendar task Sat 8:30 AM (log
SSOVA's Dec 9 text, draft the summary, delete Angry Dragon's old TEST
touch point). Possible follow-up: a Pipedrive-style board across all
organizers.

### Built 11 Dec

**Pipeline tab rebuilt as a CRM** (Tom, 11 Dec: "like Salesforce,
HubSpot, Pipedrive"). Migration **042 run 11 Dec** (next free
043; triggers tested in a rolled-back transaction, Claude draft tested): `organizer_activities` (each touch point its own row, date + time,
kind, outcome, contact), `organizer_tasks` (next actions with due date/
time, Google Calendar link, done not deleted; a trigger mirrors the
earliest open one onto `organizer_private.next_action`), and
`organizer_private.summary` (Claude drafts it from the touch points on
request; editable). Stage bar across the top. The old Notes box is now
"Background notes". `CrmPanel.tsx`; profile Save no longer writes
next_action once 042 exists. Before 042 runs the tab looks as before. EIN:
fax rejected; SS-4 going by mail (Tom, 11 Dec); Together CU moved to
18 Jan. 101 unit tests.

## State, as of 10 Dec 2026 (end of session — payouts, ages, organizer pages, map fill)

**Live 10 Dec 4:02 PM Central (/api/stats):** 138 upcoming in 17 states,
107 in 2027, 693 all seasons, 1,591 orgs (111 listed), 221 venues. **63
drafts** await Tom's approval (7 start within 3 days: Chucktown Dec
12–13, Hyden Dec 12, 6 Pack Dec 12…). Migrations 001–041 all run; next
free **042**. Moab's "Competitive" set to Open under the new rule; 6
general organizer emails switched to public.


**Migrations 001–039 all run** (039 payouts and prizes, run 10 Dec).
**040 (age divisions) run 10 Dec** (18 brackets moved, 0 age sub-formats left); next free number 041
(player profile round two). Second round 10 Dec: age groups are
divisions now (`isAgeDivision`, dropdown in the bracket builder; the six
age sub-formats are moved and deleted by 040); payouts get a Total pot
calculator (not saved) and × on any place after 1st; "Entry fee
schedule"; the "adult recreational events only" line removed from the form. Map fill (10 Dec): +3 drafts in new states —
Boulder CO (Wed coed 6s league, first night Jan 6; season length not
published), Culpeper VA (Sun coed 6s, Feb 7–Mar 21), Manchester IA (Wed
coed 6s, running). Footer now "COMPETE SPORTS" + "Discover your next
competition…". Leads not entered (format unstated): La Quinta CA league,
Palm Desert CA Men's/Women's Open Feb 21, Olympia WA 4v4 leagues. Organizer pages: over 6 upcoming
events → next 3 as cards, then one collapsible section per month of
one-line rows (`schedule-groups.ts`, `EventRow.tsx`), first month open;
gender chips (?g=mens) when an organizer runs 2+ genders. Public
organizer page: Venues panel replaced by "Find them" digital footprint
(website, Facebook, Instagram, TikTok, email; `social-links.ts`). Staff
socials in Digital presence show publicly (a claimed organizer's own win);
staff email only with "Show this email on their public page" (041 run
10 Dec; next free 042; SSOVA's email shown). From Tom's screenshots 10 Dec:
+5 drafts — Lincoln Invitational Feb 27 (Springfield IL), KC Crew Sunday
coed 6s at Hy-Vee Arena Jan 17–Mar 7, 6 Pack Santa's Sixes Dec 12
(Louisville), BG New Year Blind Draw Jan 2 (Bowling Green KY), Moab UT
coed 4v4 Jan 31 (first Utah event). Not entered: Scheels Sports Park winter
league (night/format unpublished; lead in its organizer notes), Kingdom
Beach (youth only), STL Sandbar 2027 passes (no session dates; three
duplicate STL Sandbar organizer records to merge). "Registration opens"
announcements saved as a revenue idea (BUSINESS-PLAN §4). 97 unit tests. Built 10 Dec
(committed 59ce6cc): payouts by bracket and place + prizes (`payouts.ts`,
`PayoutsPrizes.tsx` on the form, `PayoutTable.tsx` on the event page;
the old box is now "Payout notes"); bulk status change on Admin → Events
(`BulkStatus.tsx`, `setEventsStatus`); narrow cards wrap the organizer
below the price; price schedule always shows cents, prices in one
column. Competitor notes: `docs/claude/competitors.md` (T14). 91 unit
tests pass.

## State, as of 8 Dec 2026 (end of session — events, series, price schedules)

**Migrations 001–038 all run** (016 deleted on purpose). **Next is 039**
(player profile round two). Live 8 Dec 11:25 PM Central, /api/stats: 59
upcoming in 14 states, 28 in 2027, 594 all seasons, 1,581 orgs (107
listed), 196 venues (72 exact pins), 3,298 brackets.

**Built 8 Dec (all pushed; last code commit 06f4cbd):** event series (036),
suggested registration dates (037), price schedules + "Other" sub-formats
(038), SSOVA organizer merge, and the edit-page hang fix (pool 8 → 20,
see Gotchas). **89 drafts** waiting on Tom's review: SSOVA 73 (63 with
price schedules), Hyden Beach 4, Pottstown Rumble 4 (suggested Jun 24
deadlines), Waupaca 8 (from the 2026 pattern, fees blank). Entry scripts:
`scripts/one-off/enter-plan.mjs` (drafts from a JSON plan in
`scripts/one-off/entry-plans/`; dry run unless `--go`) and
`after-038.mjs`.

**9 Dec:** +38 drafts (CCA Sports 24, Springfield-Greene 3, LXC 8,
Williamson 3); every event on events-to-enter.md is now in. `enter-plan.mjs`
saves leagues, mixed-weekday seasons (`mixed_days`) and price tiers.
**132 drafts** from 8–9 Dec await Tom (148 drafts in the table in all), incl. AZ Region Dec 13, A Very Merry Chucktown Dec 12–13, Phoenix Snowbird Masters Feb 20–21 (Hyden Dec 12 and Springfield both close Fri
Dec 11). Tom's rules (superseded 10 Dec, see Conventions): Recreational → B, Intermediate → A; running events
are entered too (organizer history). UI round from Tom's feedback: event
cards (white text, organizer bottom right, no price divider, league on two
lines), organizer notes as a list (`note-lines.ts`), fee box
(`FeeHeadline` + table `PriceSchedule`), map counts white and centred
with north-east callouts (`StateMap.tsx`). Second round the same day:
one sub-format search, map numbers smaller (14, thin soft edge),
organizer shares the card's bottom row with the format line so it stays on
one line, event-page values white with the next night in blue, organizer
profile lists events one per row.

**Open for 9 Dec:** Tom reviews and gives feedback, then approval of the
drafts. Merge the two Waupaca organizer
records? Still outstanding: the security review (T1).

## State, as of 7 Dec 2026 (end of session — organizer pages, accounts, business plan)

**Live at https://www.joincompete.com.** Always use www.joincompete.com/admin
(Vercel one-off deployment URLs are not on the Google key's list). Email via
Resend works; receiving stays off.

**Data:** Migrations 001–035 run (016 deleted on purpose). **Next is 036**
(player profile round two). Live 7 Dec 10:52 PM Central, from /api/stats:
59 upcoming events in 14 states, 28 in 2027, 598 all seasons, 1,582 orgs
(108 listed), 193 venues (72 exact pins), 2,780 brackets.

**Built 7 Dec (all pushed; last code commit 2e4e25a):**
- **Organizer pages and claims** (032–034). A player claims an organization
  from /account/host (email, cell and role required). Staff call a number
  COMPETE finds itself, then text a one-time 6-character code (stored
  hashed). Approval makes them manager and adds them to Contacts
  (`addClaimantContact`). "Who claimed this page" sits at the top of the
  Organization Information tab. Trusted organizers publish instantly;
  verified ones are reviewed. Public organizer page + Follow.
- **Claims outlive accounts** (034: `account_id` on delete set null).
  **Closing an account** (`removePlayer`, when legal records exist) erases
  the person, frees the email (`closed-<id>@closed.invalid`) and keeps
  only SMS consent and age records. Tested on Skylar: she re-registered.
- **Volleyball only** (035: pickleball → coming_soon). Pricing undecided.
- **Branded emails**: `src/lib/emails.ts` (wording), `email-layout.ts`
  (look), logo PNG at `/brand/email-logo.png` (next/og, Titan One).
  Preview at /admin/email-preview. Plain-text copy always sent.
- **Show/Hide password** (`PasswordInput`), `.choice-stack` vertical
  choices, sign-in returns you to the /account page you asked for
  (middleware `x-compete-path`).
- **`BUSINESS-PLAN.md`** created — the living plan; §13 is the open list.
- Two live freezes on 7 Dec: the first a lock queue behind migration 033
  (hence the lock_timeout rule); the second right after the email push,
  recovered on its own (Tom: put it down to the deploy).

**Open from 7 Dec:** re-send a test claim and approve it (claimant → Contacts
unverified live); Tom to look at /admin/email-preview; profile one-column
layout not yet seen signed in. Then: organizers edit their own live events,
page views / registration clicks, Follow notifications (wait on SMS).

### Older state (1 Dec), kept for reference

Live 1 Dec 7:07 PM Central, from /api/stats: 63 upcoming events in 14 states, 28 in 2027, 595
all seasons, 1,582 orgs (107 listed), 195 venues (42 exact pins), 2,762
brackets.

**This chat moved to Claude Code on 1 Dec.** Everything from the claude.ai
Project is now in `docs/claude/` (see "Where things are"). The weekly watch
task keeps running in claude.ai.

**Built 30 Nov – 1 Dec (all pushed; last code commit fc3f370):**
- **Organizer ↔ venue, the boxes talk to each other.** On the event form,
  picking an organizer makes the venue box offer that organizer's venues on
  click (home first, then most used), with counts like "3 of theirs · 12 in
  all". `organizer-venue-options.ts` (pure, tested), `VenueSearch` props
  `organizerName` / `organizerVenues` / `excludeIds` / `footnote`.
- **Staff saves attach the picked organizer by id**, not by a slug of the
  name (hidden `organizer_id` on the staff form, name must still match).
- **Every staff save and every approved submission links its venue to the
  organizer** (`linkVenueFromEvent` in `organizer-venue-links.ts`,
  source 'event'; the first venue becomes home if the organizer has none).
  Pending and declined submissions teach the CRM nothing.
- **Migration 031** caught up the links for events saved since 4 Nov: 175
  links, 114 organizers, each with exactly one home.
- **Bulk move.** Organizer → Event History → "Move these N events to…" on
  every venue group, including "No venue recorded"
  (`moveOrganizerEvents`). Only that organizer's events move. It offers to
  delete the old venue once it is empty. The refresh is held back until
  that question is answered (`finishMove`). Used live: Chucktown's 20
  "Charleston" events moved to Gahagan Park (now 42).
- **Venue page: "Merge this venue into another…"** with a search, for
  city-named placeholders (`MergeInto`). `mergeVenues` now carries organizer
  links across instead of losing them to the cascade.
- 61 unit tests pass (`tests/organizer-venues.test.ts` is new).

**Checked 1 Dec — no duplicate events.** Same-name groups are different
nights: Fire Fighters Mon/Tue/Wed/Thu/Fri/Sun, Winter 1 Mon/Wed/Sun,
Washington Wed/Thu, Chucktown Sat/Sun, and KC Revco a biweekly series.
Several slugs carry the wrong weekday (e.g. the Tuesday league's slug says
"monday-league") because slugs are minted from the first name saved. That
is cosmetic, but worth knowing.

**Built 22–23 Nov (all pushed; last commit c051e67):**
- **Public "List an event" (/submit)** — verified accounts only, full EventForm in
  mode="submit" (text paste only; no links/images/flyer reader). `submitEvent` →
  `persistEvent(mode submission)`: always a NEW 'pending' event; never edits an
  existing venue/organizer; optional contact goes to organizer_contacts marked
  "Unverified"; 5/day. Review queue in Admin → Events (`reviewSubmission`
  approve/decline + email). Migrations 028 (submissions), 029 (Shorties
  sub-format), 030 (submitter_role organizer|athlete).
- **Organization type-ahead** (`matchPublicOrganizers`, PublicOrgName): ≥3
  letters, 5 results, only orgs with approved/archived events — the CRM is
  never browsable publicly.
- **+ New organization** full form (`createOrganizer`, NewOrganizerForm):
  type, website/socials, primary contact, home venue via VenueSearch,
  duplicate warning.
- Homepage = Masthead → map → Featured → rails (filters removed).
  `/api/stats` public counts. Link previews: "COMPETE Sports · Discover your
  next event" + opengraph-image. Header/footer "List an event".
- Map: three buckets 1–10 / 11–20 / 21+; Midwest lemon #FFF44F ramp.
- League final night shows "Playoffs ·" in var(--indoor).
- Entry fee: $-prefixed money input, formats to 2 decimals on blur.
- `OPEN_PLAY_MAX_WEEKS = 22` in series-dates.ts (form, validation, Renew).
- Admin → Events: organizer name links to /admin/organizers/<id>.

**Built 20–21 Nov:**
- Quick fixes (563fd83): date picker confirms, mobile date boxes fit,
  full-width Browse, sign-up tidy, Communities map legend off.
- **Organizer surfaces** stored as "sport:surface" (e.g. volleyball:indoor)
  in organizer_private.surface_slugs; `qualifySurfaces`/`surfaceKey` in
  organizer-fields.ts expand old bare slugs on load. Fixed indoor
  volleyball ticking indoor pickleball.
- **027_format_labels.sql**: `event_discovery.format_labels` = format +
  sub-format from event_brackets ("Coed Quads – Solo Blind Draw"). Event
  page and cards (audienceLine) use it; normalise() falls back to
  format_names. Sleigh, Set, Spike! must have Solo Blind Draw set on its
  bracket to show it — not yet confirmed by Tom.
- **+ New event** on each organizer page → /admin/events/new?organizer=<id>:
  copies their latest event (like Duplicate), else fills from the
  organizer record. Draft, dates blank. Tested OK by Tom (Belleville).
- **Merge any two organizers**: MergeOrganizer shows on every organizer
  page with a search (`findOrganizersToMerge`); the page you're on wins.
- **Organizers list**: clickable headers sort (name, status, confidence,
  events, last, next; second click flips, `dir` param); sort dropdown too.
- **Organizer Type**: datalist of existing types (`organizerCategories`).
- **Map**: shading by count kept but ramps narrowed; borders drawn in the
  page background (fixes missing MO/KS line). Midwest now Benjamin Moore
  Wenge #3C2D2B → Hearthstone Brown #604D44 → #7d6656 → #9b7d6c (Tom tried
  orange, then calamansi yellow — rejected). Watch whether Wenge is too
  dark on the dark map. Homepage title centered.
- Eggnog background: ON HOLD (Tom didn't like it).
- Tests: 56 unit tests passed at the time.

**Decided earlier (see specs):** tournament rules and profile decisions in
`docs/claude/tournament-engine-spec.md` and `docs/claude/sports-and-player-profile-spec.md`.

**Business (Tom's) — review at session start, dates are on the progress
page and the calendar:** SS-4 fax for the EIN (ref 101; set for 30 Nov 2 PM —
confirm it went), choose the lawyer (Pete, Polsinelli; BAMSL for referrals),
operating agreement, terms & privacy questions, rotate the DB password,
calls to Flannagan's and Players Sport & Social, Together Credit Union
business account (only once the EIN arrives).

**Left undone on 1 Dec — do these first in Claude Code:**
1. **Delete the 5 empty placeholder venues** — Tom approved this on 1 Dec.
   The admin session had signed out before it could be done. They are
   "Charleston" (Charleston SC, 0 events) and four named "Grass" (Charleston
   SC, Greenville SC, Hendersonville TN, Knoxville TN). Each venue page has
   the delete button; check it still says 0 events first.
2. **Enter the confirmed events** in `docs/claude/events-to-enter.md`: CCA
   Indianapolis (14), Springfield-Greene (3), LXC Louisville (2), Franklin TN
   (3). **The CCA Dec 4 tournament closes Dec 3.** Tom plans to enter these
   himself. Use the checklist at the top of that file.
3. **Venue pins** for venues with upcoming events (`/admin/venues/pins`).
4. **Delete `OrganizerList.tsx` and `OrganizerDetails.tsx`** if still unused
   (from work-split A7).

**New requests from Tom (1 Dec) — build these first:**
- **Share button on event pages.** On phones, open the native share sheet
  (Web Share API: Messages, WhatsApp, etc). On desktop, fall back to "Copy
  link" with a "Link copied" confirmation. The link preview (og image) is
  already built. ~30 min.
- **Typed time fields.** Check-in, Captain's meeting and First serve become
  plain text boxes, with no clock pop-up. Tom didn't like the look. Accept
  "8am", "8:30 pm" and "0830", and tidy to "8:30 AM" on blur. Proposed doing
  the same for the league start/end time — **confirm with Tom.** He may
  brainstorm a nicer design later. ~30 min.
- **"+ New organization" laid out like the organizer profile.** Same tabs
  and fields — Organization Information, Contacts, Pipeline, Venues (Event
  History appears after the first event). Fill any tab and save once. Keep
  the duplicate-name warning. It replaces NewOrganizerForm. 2–3 hours.

**Next, in order, after those:**
0. **SECURITY & DATA PROTECTION REVIEW — highest priority (Tom, 19 Nov),
   still not started.** Sign-up/sign-in abuse (Turnstile), admin auth
   (single shared ADMIN_PASSWORD?), secrets and the unrotated DB password,
   Supabase RLS and exposed keys, per-instance-memory rate limits, email
   abuse, personal data and who sees it, logging/alerts, backups. Ranked
   list, fix the top items that session.
1. **"My submitted events"** page (status, edit/cancel/reschedule) and the
   **organizer "claim" flow** for people who tick "I run this event".
2. **Explain Cloudflare Turnstile** (Tom asked).
3. **Player profile round two** — three pages, migration **032**.
4. Tournament engine pieces 4–7 while Tom works.
5. Organizer pages → `VenueSearch` (15 min).
6. **Tom asked to be reminded** to decide on a recurring progress-page
   check-in (a scheduled task). Ask once.

Dated tasks: build-progress artifact (top) and tommy@joincompete.com's calendar.
