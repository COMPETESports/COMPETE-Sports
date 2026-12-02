# Figma wireframe review — six frames vs. the built app

Reviewed 2 Oct 2026. Source: six React frames exported from Tom's Figma
wireframe (App shell, Tournament Discovery, Tournament Detail, Player
Dashboard, Organizer Dashboard, Organization Page). Reference only.

Compared against the live Phase 1 + Phase 2 build (36 e2e tests, 13 unit
tests passing) and the actual database schema in `supabase/001_schema.sql`
and `003_accounts.sql`.

---

## 1. The one question the wireframe doesn't answer

**Does COMPETE take registrations, or point at them?**

The frames say both things:

- Tournament Detail: *"Registration handled externally. You'll be
  redirected to the organizer's registration page."* — and the Register
  button opens `eventorganizer.com` in a new tab. This matches what is
  built.
- Organizer Dashboard: `Total Revenue $28,450`, `Registrations 18/32`,
  `Fill Rate 56%`, a **Manage Registrations** button, and per-event
  `Views 234`.

The second set only exists if COMPETE is the registration and payment
layer. If registration stays on the organizer's own site, COMPETE cannot
know revenue, headcount, capacity or fill rate — those numbers live in
Jotform, SignUpGenius, LeagueApps or a spreadsheet, not here.

This is the biggest fork in the product and it should be decided
deliberately, not inherited from a wireframe.

**Recommendation: stay a discovery layer at launch.** Reasons:

- It is the whole reason organizers will say yes. Taking registrations
  means competing with the tool they already pay for; pointing at it
  means we are free traffic.
- Taking money means PCI scope, refunds, chargebacks, disputes, 1099-Ks
  and holding other people's funds. That is a different company.
- The survey said organizers' pain is *discovery and promotion*, not
  payment processing.

**What the organizer dashboard can honestly show instead,** with no new
infrastructure beyond a page-view counter:

| Wireframe metric | Replace with |
|---|---|
| Total Revenue | *(remove)* |
| Registrations 18/32 | **Clicks to your registration page** |
| Fill Rate | **Saves** — players who bookmarked it |
| Views 234 | Views (keep — this one is real) |
| Total Players 342 | **Players reached** — unique viewers across events |

"312 players saw your event and 47 clicked through to register" is a
genuinely useful sentence for an organizer, and it is true. Keeping
capacity as an *optional organizer-entered field* is fine; presenting it
as a measurement is not.

---

## 2. Already built — the wireframe confirms these

| Frame element | Status |
|---|---|
| Location + radius filter (ZIP, 25/50/100/200 mi) | Built — 10/25/50/100/250 |
| Date range filter | Built — plus presets, stacked popover |
| Sport filter (volleyball, pickleball) | Built |
| Surface filter (beach/grass/indoor) | Built, per-sport |
| Format filter | Built, collapsed to team size |
| Skill level filter (Open/AAA/AA/A/BB/B/C) | Built — `divisions` table, `skill_rank` |
| Gender (Men's/Women's/Co-ed) | Built — as its own facet, off `formats.gender` |
| Reverse Co-ed brackets | Built — `reverse-coed-doubles/triples/quads` formats |
| Sort by date / distance | Built (+ price) |
| Pagination | Built |
| Save / bookmark an event | Built |
| Saved / History / Upcoming tabs | Built — `/account/events` |
| Event detail: fee, deadline, payout, venue, organizer, directions | Built |
| "Registration handled externally" disclaimer | Built, same wording intent |
| Pending Review status on submitted events | Built — `events.status` |
| Organizer profile + claim your existing events | Built — `/account/host` |
| Sign in, join, Google OAuth, password reset | Built |
| Add to calendar | Built (.ics) — **not in the wireframe** |
| Interactive US map | Built — `/communities` |
| Organizer event history | Built — 2022–24 seasons imported, see `claude/history-merge.md` |

### Naming bug the wireframe caught

The wireframe correctly separates **Divisions** (Men's / Women's / Co-ed)
from **Skill Level** (AAA / AA / A / BB). The app's schema does exactly
this — `formats.gender` carries gender, `divisions` carries skill tier —
but the *UI* labelled the skill facet "Division", which to a volleyball
player means the gender bracket. Fixed 2 Oct: the filter, admin form,
profile form and event detail now read **Skill level**, and the active
filter pill reads `AA` instead of `Div AA`. The `?division=` query key is
unchanged so shared links still work.

---

## 3. Missing from the app — ranked by value

### Tier 1 — build next

**1. Organization page.** The strongest idea in the set, and the one with
the clearest business case. It is the organizer's reason to care, the
player's reason to come back, and the thing to sell on a cold call:
*"here's your page, it's free, here's your 2026 schedule already on it."*

From the frame, worth keeping:
- Logo, cover image, tagline, description
- **Announcements / message board** with pinned posts — organizers
  currently do this on Facebook where players miss it
- **Season schedule by month** with per-month event counts and status.
  This maps exactly onto the data already collected: the Organizations CSV
  tracks `2026 Schedule Acquired` per organization.
- Their events, featured ones highlighted
- Director contact card
- **Sponsors by tier** (Premier / Gold / Silver / Bronze). Smart: it gives
  organizers something *they* can monetize, which makes COMPETE valuable
  without COMPETE charging. A sponsor logo block is cheap to build and is
  a real retention hook.
- Stats: events/year, players reached, years active

The 2022–24 import means these pages will not launch empty: 83
organizations already have event history attached, 14 of them across two
or three seasons.

**2. Follow organization.** One button, and it is the feed for the SMS and
email alert machinery already built (`sms_consents`, versioned disclosure,
STOP/SNOOZE). Right now a player can consent to alerts but has nothing
granular to follow. This closes that loop.

**3. List / Map toggle on search results.** The wireframe puts a pin map
with a radius circle next to the list. The built map is a national states
choropleth at `/communities` — a different job. Both should exist: the
national map for browsing, a local pin map for "what's near me." Needs the
Google Maps key from the CRM work, so it lands with the CRM.

**4. Free-text search.** The frame has *"Search by tournament name,
organizer, or location."* The app only searches location (`?near=`).
Players look up events by name ("Gateway Grass Fest") and by organizer.
Cheap to add: a Postgres trigram or full-text index over
`events.name` + `organizers.name` + `venues.name`.

### Tier 2 — cheap, high value

**5. Venue amenities.** Bathrooms, water, parking, shade/covered seating,
food vendors, pet friendly. Not in the schema. Trivial to add as a
`venue_amenities` join table, organizer-fillable, and genuinely decides
whether someone brings their kid or their dog to an all-day grass
tournament. Add **courts/nets count** too — the frame has it on the
Organization page venue block.

**6. Structured prize breakdown.** Schema has `payout_text` (free text).
The frame shows 1st/2nd/3rd/4th with amounts and a note on payout
percentage. Structured prizes sort and filter; free text does not. Keep
`payout_text` as the fallback for imported events, add optional structured
rows.

**7. Check-in time.** Schema has `start_time` but no check-in column. The
2024 sheet has a Check-In column, so the data is in hand — the import
currently parks it in `notes` rather than losing it.

**8. Share button.** Event and organization pages. One line of code, and
it is how events actually spread in group chats.

**9. Notification bell.** Header slot in three frames. Needs the alert
system to have something to say first — so it follows Follow.

### Tier 3 — later phases

- **Organizer self-serve event submission** (`TournamentSubmission` frame,
  not supplied). This is the Phase 3 centrepiece and the paid-tier hook.
  `events.source` already accepts `'host'` and `events.status` already has
  a `draft` → `approved` path, so the schema is ready.
- **Drafts** for part-finished submissions.
- **Find a partner** — the frame already marks it Phase 2/3.
- **Avatars / profile photos** — needs image storage and moderation.
- **Analytics charts** — the frame marks it Phase 3.
- **In-app athlete survey** — the Player Dashboard has an "Action
  Required: Complete Athlete Survey" card. The survey has already been run
  externally (118 responses). Worth rebuilding in-app only when there is a
  second survey to run.

---

## 4. What I'd change or drop

**Player "Upgrade to Premium" card.** Appears in the Player Dashboard
offering "advanced filters, calendar sync, and more." This contradicts the
agreed model — players are the product, organizers are the customer, and
revenue comes from the supply side at $10/$15/$20 annual, free at launch.
Charging players for filters also directly attacks the mission: a player
who can't afford $5 is exactly the person who most needs to find a cheap
local event. **Recommend cutting it entirely.** The organizer "Upgrade to
Pro" card stays — that one is the actual business.

**Ratings and reviews.** The frames show 4.5 stars / 12 reviews on events
and 4.7 avg on organizers. Three problems:
1. Cold start — an empty or 1-review rating is worse than none.
2. Moderation liability. An unmoderated review calling an organizer a
   thief is a defamation problem COMPETE inherits.
3. **Strategic conflict.** Organizers are the paying customer. Publishing
   2-star reviews of the customer you are invoicing is a hard business to
   run, and the pressure to bury bad reviews will be constant.

Recommend deferring, and starting with signals that can't be gamed or
litigated: **"47 players saved this event"**, **"running since 2018"**,
**"8 events this season"**. The import already supplies the second and
third of those for 83 organizations. Revisit reviews once there is volume
and a moderation policy written by a lawyer.

**"Direct Message Director."** The frame has a full modal with name,
email, message. Building an inbox means building spam filtering, abuse
reporting, blocking and a notification system. The built app already does
the 90% version — a `mailto:` with the event name pre-filled in the
subject. Upgrade path when it is worth it: a server-side contact form that
relays to the organizer's email without exposing it, rate-limited.

**"Reverse Co-ed" and "Blind Draw"** appear as divisions in the Discovery
frame. Reverse co-ed is already modelled — correcting an earlier draft of
this review, which said it was not: `reverse-coed-doubles`, `-triples` and
`-quads` all exist in the reference data, and 32 events in the imported
history use them. Two real gaps remain:

- There is no `reverse-coed-sixes`, so a six-a-side reverse co-ed event
  cannot be recorded. Nothing in the 2022–24 data needs it, but it is a
  one-line addition.
- Those formats carry `gender = 'coed'`, so the **Gender facet shows them
  as plain "Coed"** and a player cannot filter for reverse co-ed
  specifically. Given 32 events in three seasons, it deserves its own
  value in the facet.

**Blind draw** genuinely does not fit anywhere: it is a *registration
style* (you enter alone and are assigned a partner), not a gender bracket
or a skill tier. It should be its own boolean on the event, and it is a
strong filter — entering alone is the single biggest barrier for a player
without a partner.

**Sport filters as checkboxes.** The frame lets a player select volleyball
*and* pickleball at once, then tags the conditional filters
`(Volleyball)` / `(Pickleball)` so it is clear which sport a given option
belongs to. The built app uses a single-sport tab instead. The frame's
approach is better for a player who plays both, which the survey says is
common. Worth adopting — it is a query change plus facet provenance, not a
rewrite.

---

## 5. Design direction

The wireframe is internally inconsistent on colour: Tournament Detail,
Player Dashboard and Organizer Dashboard use `blue-600`; Discovery and
Organization Page use **black with gold `#D4AF37`**. The gold-on-black is
clearly the more deliberate of the two.

Both are superseded by the direction given on 2 Oct: **1970s/80s retro
psychedelic**, per the two reference images — a warm ecru ground with
brick/burnt-orange/mustard/avocado/cornflower/teal stripe bands and paper
grain for the working surfaces, and a dark magenta/purple/orange chevron
treatment with layered outline display type for hero and poster moments.

So the frames should be read as **information architecture and feature
scope, not visual direction**. What to take from them is the *structure* —
sidebar + stats + tabs on the dashboards, left-rail filters on discovery,
sticky registration card on detail, two-column organization page. All of
that is sound and most of it is already how the app is laid out.

One structural idea worth stealing outright: the **sticky registration
card** in the right column of Tournament Detail. Fee, deadline, spots,
Register, Save — pinned while the visitor scrolls the details. That is
better than the current layout, where the register button scrolls away.

---

## 6. Proposed order

1. ~~Merge the historical sheets into events + organizers~~ — **done 2 Oct**,
   see `claude/history-merge.md`
2. Retro re-skin — tokens, type, pattern classes
3. Deploy
4. Partner CRM *(needs Google Maps key)*
5. Organization pages + Follow + sponsors block
6. Free-text search, amenities, check-in time, share, structured prizes
7. List/Map toggle on results
8. Organizer self-serve submission + approval queue
9. Blind draw; reverse co-ed as its own gender facet value; multi-sport
   filter selection
