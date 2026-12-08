# Locked product decisions

Originally decided 2 Oct 2026 in review of the nine Figma frames. **Living
document — last updated 31 Oct 2026.** These are settled, not open
questions. If a future read of the wireframe suggests otherwise, the
wireframe is out of date; this file is not.

---

## Roadmap shape — decided 31 Oct 2026

### The SOW is not a contract

The ten-phase SOW was written by a prospective developer based in Kentucky.
**It was never signed, no partnership exists, and Tom is building the
application himself.** Its fixed prices, 14-day acceptance windows,
kickoff-matrix requirements and Kentucky governing-law clause are all
meaningless. The phase *sequence* is kept only because the ordering is
sound. Tom owns every decision in it and can reorder, merge, skip or
rewrite any part without reference to that document.

Unrelated: COMPETE SPORTS LLC is registered in **Missouri**, and Missouri
law governs the site's terms. Already correct in `src/lib/legal.ts`.

### Discovery first, operations later — with intent

**Event discovery has to be excellent and free first.** Once it is proven,
features expand — and the goal is explicitly to **handle registrations so
users stay on COMPETE** rather than being sent away to an organizer's
JotForm. This is a sequencing decision, not a permanent limit. The
discovery-only scope below stands for now; the long-term destination is a
platform that keeps the player on-site through registration.

### Leagues move up

Leagues were phases 9 and 10 — dead last. **League *discovery* moves up to
join tournament discovery now.** A player looking for something to join
does not care which it is.

**League operations** — weekly scheduling, standings, forfeits,
substitutions — moves into the same future block as tournament
registration, payment processing, and pool and bracket creation. All of it
waits until discovery has proven successful.

### The roadmap as it actually stands

**Now — discovery excellence, free**

1. Discovery — *built*
2. Accounts — *built*
3. Event submission tools (admin) — *part built*
4. League discovery — *submission built 31 Oct; public surfacing next*
5. Organizer self-publishing

**Later — once discovery has proven itself**

6. Registration and payment processing (keep the player on COMPETE)
7. Pool play and bracket creation
8. Live scorekeeping
9. League operations — scheduling, standings, forfeits
10. Gamification and subscriptions

### Launch is defined as three things

The build-progress bar counts these and nothing else:

1. **2027 events in the database**
2. **joincompete.com pointed at the site**
3. **Lawyer review finished**

Explicitly *not* a launch requirement: signed organizer partners. Launch
does not wait on anyone else saying yes.

### Volleyball only at launch

Pickleball is paused. Research already gathered is kept, and pickleball
comes into scope only once volleyball is strongly built out.

**Confirmed and widened 7 Dec 2026 (Tom):** COMPETE launches with
volleyball and grows focused on volleyball for the foreseeable future.
Pickleball is no longer "next": the next sport is whichever the demand
data supports. Project description updated to match.

**Pricing, 7 Dec 2026 (Tom):** no pricing decision — what is charged, to
whom, how much — until after launch and traction. Wherever this file
mentions $10/$15/$20, read it as the 1 Oct survey reference, not a plan.

---

## Scope: discovery only, for now

**COMPETE does not process registrations or payments at launch.** It is an
event discovery platform. See the 31 Oct note above for where this is
heading.

One cheap precaution is already in place: `registration_url` lives on the
bracket rather than the event, so if registration comes in-house that
column is where an internal record attaches instead of an outbound link. No
migration cost incurred today.

### What this removes from the organizer dashboard

The wireframe showed `Total Revenue $28,450`, `Registrations 18/32`,
`Fill Rate 56%` and a **Manage Registrations** button. None of those are
knowable by a platform that doesn't take the registration — that data lives
in the organizer's JotForm or spreadsheet. All cut.

Replaced with numbers that are true and measurable:

| Wireframe metric | Actual metric |
|---|---|
| Total Revenue | *(removed)* |
| Registrations 18/32 | Clicks to your registration page |
| Fill Rate | Saves — players who bookmarked it |
| Views 234 | Views (this one was always real) |
| Total Players 342 | Players reached — unique viewers across events |

---

## Cut, and not to be revisited without a reason

**Ratings and reviews.** Cold start makes an empty rating worse than none;
unmoderated reviews of an organizer are a defamation liability COMPETE
inherits; and organizers are the paying customer, so publishing 2-star
reviews of the party being invoiced is a business that fights itself.
Replaced with signals that can't be gamed or litigated: *"47 players saved
this event"*, *"running since 2018"*, *"8 events this season"* — the last
two already available for 83 organizations from the 2022–24 import.

**Player ratings and rankings** (`#12`, `#8`, `Medal` badges on the
registration frame). A national player ranking is a large, contentious,
data-hungry product of its own, and inventing one from an empty database
would be worse than having none. Self-reported division is enough.

**Player "Upgrade to Premium."** Contradicts the agreed model — players are
the product, organizers are the customer, revenue comes from the supply
side at $10/$15/$20 annual and nothing at launch. Charging players for
filters also attacks the mission directly: someone who can't spare $5 is
exactly the person who most needs to find a cheap local event. The
organizer "Upgrade to Pro" card stays; that one is the business.

**Date of birth.** Age brackets only, never an exact date. Every use is
"are you 18+" or "are you masters-eligible", and a bracket answers both
without the data-protection exposure. Already how the build works.

**The Beginner / Intermediate / Advanced dropdown.** A second, incompatible
skill scale sitting in the same form as Open/AAA/AA/A/BBB/BB/B/C. Never
built; will not be.

**Emergency contact.** The frame said "automatically added to event
registrations", which only makes sense if COMPETE handles registration.
Until it does, this is sensitive personal data stored for no purpose — and
the organizer collects it on their own form anyway.

**Direct Message Director.** An inbox means spam filtering, abuse
reporting, blocking and notifications. The built `mailto:` with the event
name pre-filled does the 90% version. Upgrade path when warranted: a
server-side relay that hides the organizer's address, rate-limited.

---

## Approved to build

**"What's filling up."** Approved, with the honesty constraint attached:
COMPETE cannot measure capacity, so the numbers are organizer-reported and
the UI must say so — *"14 of 16 teams — as reported by the organizer,
updated Tuesday"*, never a bare `14/16` that implies we counted.

Implemented as `teams_registered`, `max_teams` and `capacity_updated_at` on
`event_brackets`, per bracket, because that is how the frame showed it and
how organizers think about it. A database constraint requires the timestamp
whenever a count is present: a stale number presented as current is worse
than no number, and an undated count is an unattributable claim.

**Competitive background** (adult recreational / high school / college /
semi-pro) — **optional**, never required of athletes. More honest than a
self-assigned letter grade, and it answers the question players actually
have, which is "am I going to get destroyed here".

**Per-sport athlete profiles.** A player's volleyball level and pickleball
level are unrelated, so the profile needs a per-sport child table rather
than one row. These preferences are also the alert-matching criteria — the
SMS consent machinery is already built but has nothing granular to match
against, so this is what closes that loop.

**Organization pages**, **Follow organization**, **venue amenities**,
**free-text search**, **structured prize breakdown**, **share buttons**,
**check-in / meeting times**, **early-bird pricing**. Ordered in
`claude/wireframe-review.md`.

---

## Taxonomy — settled

Tom's vocabulary, verbatim, and now the vocabulary of the database and UI.

| Axis | Values |
|---|---|
| **Surface** | Beach · Grass · Turf · Indoor |
| **Format** | Doubles · Triples · Quads · Sixes |
| **Sub-format** | KOB · QOB · Solo Blind Draw · Partner Blind Draw |
| **Gender** | Men's · Women's · Co-ed · Reverse Co-ed |
| **Division** | Open · AAA · AA · A · BBB · BB · B · C · Masters (55+) |

**"Division" means the competitive skill tier.** Gender is a separate axis.
An earlier pass renamed the skill facet to "Skill level" on the reasoning
that volleyball players say "division" for the gender bracket; Tom, who has
run these events, says otherwise. Reverted. Note the submission wireframe
uses the opposite convention — the inconsistency is in the source material.

The descriptors are part of the data, not UI decoration. "BB" means nothing
to a newcomer, and a player who can't place themselves doesn't enter:

| Division | Descriptor |
|---|---|
| Open | Semi Pro |
| AAA | High Competitive |
| AA | Competitive |
| A | Low Competitive |
| BBB | Advanced Recreational |
| BB | Recreational |
| B | Low Recreational |
| C | Beginner |
| Masters (55+) | Age 55 and over |

### Decisions inside the taxonomy

**Fives dropped.** Not in Tom's list, and zero of the 398 imported events
use a team size of 5. No format row ever existed; only a dead label.

**Reverse Co-ed is its own gender value**, not a flavour of Co-ed. 32
imported events run it, and the format inverts which positions each gender
may play — so showing it to someone who filtered for Co-ed is a wrong
answer, not a near-enough one. `reverse-coed-sixes` added to close a gap.

**Sub-format replaced Blind Draw as a format — superseded 18 Oct, built
12 Oct migration `012_sub_formats.sql`.** The 2 Oct decision made Blind
Draw a Format row. That was wrong, and Tom reversed it: a blind draw is a
*registration style* layered on a real format, not a format of its own. A
director selects Beach → Men's → Doubles → KOB → Open, so the sub-format
sits between format and division.

Four sub-formats exist, each recording how a player registers:

| Sub-format | Registers as | Shown when |
|---|---|---|
| KOB — King of the Beach | individual | Beach + Men's |
| QOB — Queen of the Beach | individual | Beach + Women's |
| Solo Blind Draw | individual | any |
| Partner Blind Draw | partner | any |

The old `blind-draw` and `king-queen-of-the-beach` format rows were
**retired, not converted** — events already using them stay editable.
Not having a partner remains the most common reason a player doesn't
enter, so this is still likely the strongest single filter on the site.

**Masters stays on the division axis** as "Masters (55+)". Strictly a
modelling error, since age is not skill — but it is the axis organizers
print it on, and matching how a flyer reads beats being right in the
abstract.

**C reinstated — superseded 30 Oct, migration `011_division_c_insert.sql`.**
The 2 Oct decision retired C. Tom reversed it: C is a real tier players
enter, and the ladder now runs Open · AAA · AA · A · BBB · BB · B · C, with
Masters alongside at rank 9. Descriptor **"Beginner"**, confirmed by Tom on
30 Oct.

Worth recording how this went wrong, because the failure mode recurs:
migration `010` tried to reactivate a `c` row on the assumption it already
existed. It did not — the row had never been inserted, so the `UPDATE`
matched nothing and **reported success while changing nothing.** Tom caught
it by checking the screen against what he had been told. `011` inserts.
*An `UPDATE` that matches no rows succeeds silently.*

**Recreational folded into BB.** Tom's descriptor for BB is literally
"Recreational", so the meaning survives.

---

## event_brackets

A bracket is the unit a player can enter: **surface · gender · format ·
sub-format · division.** Gender lives on the `formats` row, so "Men's
Doubles" is one record rather than two fields.

**Why:** three independent array-overlap tests cannot answer "is there a
Coed Quads BB bracket here?" — they match an event running coed somewhere,
quads somewhere and BB somewhere, possibly in three different brackets.
**109 of the 398 imported events carry more than one gender *and* more than
one skill tier**, so 27% of the catalogue was ambiguous.

**Surface added to the bracket — 21 Oct, migration `013_bracket_surface.sql`.**
Tom: "I have never attended an event with multiple surfaces for the exact
same gender and format." Backfilled only where unambiguous — events with
exactly one surface. Where an event had several, the bracket's surface is
left null rather than guessed, and a null passes the surface filter
deliberately.

**Honest limit:** every bracket produced by the 004 backfill carries
`confirmed = false`. The source sheets state Sex, Format and Division(s) as
independent comma lists — `Sex: "Men's, Women's"` alongside
`Division(s): "AA, BB"` — and genuinely never record which combinations
ran. A re-import would produce identical rows, which is why that work was
cancelled rather than done.

**Confirmed brackets come from a person stating them.** As of 21 Oct the
admin bracket builder is the first path in COMPETE that writes
`confirmed = true`. Editing an imported event and saving is therefore a
verification step, and the edit page warns before you do it.

`division_id` is nullable: 136 events (the entire 2022 season) state a
gender and team size but no tier, because that sheet has four columns and
none is skill. Null means "the source does not say", which is the truth.
Inventing a tier would be worse than a gap.

The flat `event_formats` / `event_divisions` tables are kept as a derived
projection, so the two representations cannot drift.

---

## Leagues — 31 Oct 2026

A league is not a tournament with a longer end date. It has a **night**, a
season length in weeks, and a list of actual dates that is almost never a
clean run — Thanksgiving, Christmas week and the gym being double-booked
all put holes in it.

So the dates are **stored, not computed**. A computed schedule cannot have
a hole in it, and the hole is the part players need to know about. The form
generates the list from night + weeks + first night, and the director
clicks the nights that do not play. A skipped night is kept rather than
deleted: *"no play 27 Nov"* answers the question a gap only raises.

`starts_on` and `ends_on` stay the season's real first and last **playing**
night, derived on save. That keeps the live/past filter, the date sort and
search working without any of them learning what a league is.

Built in migration `015_league_schedule.sql`.

---

## Multi-day events — 28 Oct 2026

Most of what gets called a two-day tournament is really **two tournaments
on consecutive days**, each crowning its own champion, with different
brackets, run by the same organizer at the same venue. Waupaca Boatride is
the example: registration is per day, because a player rarely knows their
roster for all three.

So **duplicate is the main path**, not a day-by-day wizard. Copy the first
event, change the date and the brackets. What carries over is everything
describing the operation — organizer, venue, contact, money, policies,
brackets. What does not is anything specific to one running of it: the
dates, the registration deadline, and the status, which resets to draft so
a copy cannot go live carrying last weekend's dates.

A genuine calendar picker is still wanted for the minority of events that
really do run one bracket across several days.

---

## One event per day — 8 Dec 2026

Tom, settling the Waupaca Boatride question left open in
`event-submission-spec.md` §3: *"Saturday and Sunday events although similar, need to be listed as individual events because a player may only want to view one day and play - they may not register for both days."*

**A tournament weekend or festival is entered as one event per day.** Each
day has its own offerings (SSOVA: men's/women's Saturday, coed Sunday;
Waupaca: grass doubles and coed quads Friday, triples Saturday, coed and
reverse coed Sunday). A player looking for "this Saturday" should see only
Saturday. This applies to large organizers too: SSOVA's ~35 weekends are
~70 events.

- Make the next day with **Duplicate** (the 28 Oct main path).
- An event has one venue, so a day split across venues is one event per
  venue.
- **Still one event:** a bracket that genuinely spans days on one
  registration (pool Saturday, playoffs Sunday; AVP qualifier → main draw).
  That keeps the multi-day branch and `bracket_date`.
- The **event series umbrella** is now the way to group the days under one
  name ("Waupaca Boatride 2027"), so seventy SSOVA listings don't read as
  seventy unrelated tournaments. Not built yet.

---

## Submission form — one change from the wireframe

The frame marks **every** section Required, amenities included. An organizer
who hits a wall of mandatory fields does not list. Required should be: name,
organization, sport, surface, dates, venue, one bracket, entry fee.
Everything else optional with a "your listing is stronger with…" nudge. The
entire pitch is that listing with COMPETE is easier than not listing.

The "required 7 days before the event" rule for schedule times is a good
idea but is a reminder job, not a form rule — it needs something to send the
reminder.

**Pick, don't type.** Where the right answer already exists in the database,
the form offers it rather than asking for it. Venues are matched on name +
city + state *exactly*, so retyping a known gym creates a second venue, a
second map pin, and a radius search that finds one of them. The venue picker
(31 Oct) searches existing venues and fills the address fields; the fields
stay editable, and a correction writes back to the same venue rather than
forking a new one.

---

## Open — needs Tom

- **Age brackets as their own axis.** Masters now lives on the division
  axis by decision, which works for discovery. If age-graded play grows
  (35+, 45+, 55+ running as separate brackets at the same event) it needs
  its own dimension rather than more division rows.
- **Pickleball taxonomy.** Deferred, not open — pickleball is out of scope
  until volleyball is strongly built out (31 Oct). When it returns, the
  current placeholder values (Open/5.0+/4.5/4.0/3.5/3.0, indoor/outdoor,
  singles/doubles/mixed) have never been reviewed with Tom.
