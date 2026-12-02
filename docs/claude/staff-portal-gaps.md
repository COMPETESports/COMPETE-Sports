# Staff portal — gaps found entering the first event

Opened 22 October 2026, when Tom entered his first event by hand.
Updated 24 October with the live `venues` schema and his decisions.

**Standing note:** SOW change-order triggers are no longer a constraint.
They related to a developer Tom was considering and did not hire. Ignore
them in all future planning.

---

## The rule this sets

> **All schema changes land before any bulk entry or duplication.**

Duplication is a multiplier. A duplicate button on a schema missing
surface and event type makes six copies of the mistake, in the one table
that matters most.

---

## `venues` — as built

Read from Supabase, 24 October.

| Column | Type | Null |
|---|---|---|
| `id` | uuid | NO |
| `name` | text | NO |
| `address_line` | text | YES |
| `city` | text | **NO** |
| `state` | text | **NO** |
| `postal_code` | text | YES |
| `latitude` | double precision | YES |
| `longitude` | double precision | YES |
| `geo_precision` | text | **NO** |
| `geocoded_at` | timestamptz | YES |
| `created_at` / `updated_at` | timestamptz | NO |

### What this settles

✅ **No `organizer_id`.** Venues are already correctly un-owned. The
many-to-many worry was unfounded — the table was built right. Nothing to
undo.

✅ **`geo_precision` already exists and is NOT NULL.** The house rule —
*record what the control did at the time it did it* — is already enforced
here. Whatever the autofill and dedupe work adds should match that
pattern rather than invent a new one.

### What is missing

| Column | For |
|---|---|
| `phone` | Tom's CRM request — venues are prospects in their own right |
| `website` | Same |
| `place_id` | Google Places identity, so one building is not re-created under three spellings |
| `courts_count` / `nets_count` | `wireframe-review.md` puts it on the organization page venue block |
| amenities | Specced as a `venue_amenities` join table; does not exist |

### ⚠️ `city` and `state` are NOT NULL — this bites during the data pass

A venue cannot be created from a name alone. Entering a partner's home
venue before the address is known is **blocked by the schema**.

That constraint is also the likely cause of the junk already in there:
**"Costa Rica, FL"**, and the two Utah rows with a park name sitting in
the city column (`Mt. Logan Park`, `Virgil Gibbons Heritage Park`). When a
column is required and the source does not say, something gets typed.

**Decision needed:** either relax `city`/`state` to nullable so a stub
venue can exist, or accept that every venue needs an address at creation.
Tom is about to hand-enter venues from partner profiles, so this is
immediate.

---

## Venue relationships — decided 24 October

Tom's model, three layers:

| Layer | What | How |
|---|---|---|
| **General venue database** | Every venue any organizer has used | The `venues` table. Exists — 138 rows. |
| **Per-partner history** | Venues *this* partner has actually used | **Derived** from event history. No new table. |
| **Home venue** | A venue the partner owns or operates | **Explicit link.** Cannot be derived. |

The third one is what needs building. Tom's example: *"Stratman Sports
owns and operates events through Legacy VTC venue."*

Proposed: `organizer_venues(organizer_id, venue_id, is_home, note)`.
Explicit rows only for claimed or home venues. The entry dropdown shows
the **union** — home venues pinned to the top, then venues used before,
ranked by frequency, then "new venue."

### ⚠️ Legacy VTC is probably a venue, not an organizer

This follows directly from Tom's own example and matters for the data
pass. The watchlist has **Legacy VTC — Fenton, MO — "Dedicated Volleyball
Facility"**. If Stratman Sports is the outfit running events there, then:

- **Legacy VTC** → a venue record
- **Stratman Sports** → the organizer/partner record
- The leagues in the screenshot → Stratman's events, at Legacy's venue

Worth confirming on the call, because the partner record and the CRM row
should be on the operator, not the building.

### ⚠️ Much of the 60-org watchlist is venues, not organizers

The same confusion runs through the whole list. Its own category column
says so:

| Category in the watchlist | Really a |
|---|---|
| Dedicated Commercial Facility, Bar Sand Hub, Sand Volleyball Venue, Multi-Sport Park, Recreation Center, Community Center, Dedicated Courts | **Venue** |
| Regional Independent Organizer, Social Sports League, Mega Event / Tournament | **Organizer** |

Many bars and facilities run their own leagues, so a row can honestly be
both. But `partner-crm-concept.md` already notes the pitch differs —
*"'let organizers host here' is a different pitch from 'list your
events'"* — so the record needs to say which.

**Suggested:** tag every partner row **organizer / venue / both** as part
of the manual review. It costs nothing while Tom is in each record anyway,
and it decides which script he opens the call with.

---

## Submission form — the flow, decided 24 October

**Event type is the first question**, because it changes every question
after it. The parser must detect it first for the same reason.

```
   EVENT TYPE?
        │
        ├── TOURNAMENT ──→ single day or multi-day?
        │                       │
        │                       ├── SINGLE ──→ pick the date → brackets → done
        │                       │
        │                       └── MULTI ───→ day 1: date → brackets
        │                                      day 2: date → brackets
        │                                      …add another day → review → submit
        │
        ├── LEAGUE ──────→ start date (e.g. Mon 16 Nov)
        │                  how many weeks
        │                  every Monday? → generate the dates
        │                  or pick each date by hand (need not be consecutive)
        │                  → brackets → done
        │
        └── OPEN PLAY ───→ surface (required) · everything else optional
                           recurrence · drop-in fee
```

### Tournament

**The weekday is never asked.** A date implies its day of the week, so it
is computed and displayed, never stored or typed. No day-of-week field on
tournaments at all.

**Single day or multi-day is a form branch, not a column.** It is
derivable from whether the event has more than one distinct bracket date.
Storing `is_multi_day` would create a flag that can disagree with the
dates — the same drift `event_formats` and `event_divisions` are kept as
derived projections to avoid.

### ⚠️ One event or several? The form should ask

Tom's flow — *"on Saturday they'll complete those brackets, and then
submit the event, and then they will be asked the same line of
questioning on Sunday"* — reads the same whether the result is **one
event with brackets tagged by date** or **one event per day under a
series**. The clicks are identical. Only what gets written differs.

The locked test already decides it:

> **Separate registration means separate event.**

Which means the form should simply **ask the organizer**, right after
multi-day is selected:

> *Does a player register once for the whole tournament, or separately
> for each day?*

- **Once for the whole thing** → one event, brackets carry `bracket_date`
  (the Grass Nationals case)
- **Separately per day** → one event per day, grouped by an
  `event_series` (the Boatride case)

This is worth doing because today that question is answered by research —
Tom had to check the Boatride site in October to settle it. Asking the
organizer puts the answer at the only point where someone reliably knows
it, and it makes every future multi-day event self-classifying.

**It also settles outstanding question #5:** if the organizer can answer
"separately per day," the form needs `event_series` to exist. Series
moves into Wave 1 by necessity, not preference.

### ⚠️ "Submit" after each day, or once at the end?

Recommend **once at the end**, with "add another day" between days and a
review screen listing all of them before submitting. A tournament that is
half-submitted because the organizer closed the tab after Saturday is
worse than one not started, and `event-submission-spec.md` §6 already
requires explicit confirmation against a review screen rather than a
blind save.

### League

Tom's flow: start date → how many weeks → either "every Monday" or pick
each date by hand. **Dates need not be consecutive**, though they usually
will be.

Build it as **generate-then-edit**: from the start date and week count,
generate the weekly dates, show them as a list, let the organizer remove
a holiday week or add an odd one. That covers the normal case in two
clicks and the exception without a separate mode.

Because the dates are explicit, a **playoff on a different weekday** just
works — a Saturday final sits in a list of Mondays with no special
handling.

### The asymmetry worth building to

| | Brackets attach to | Dates attach to |
|---|---|---|
| **Multi-day tournament** | **the day** — Saturday's brackets differ from Sunday's | each bracket (`bracket_date`) |
| **League** | **the event** — the same teams, same division, every week | the event (`league_dates`) |

Two different shapes, and getting them the wrong way round is the main
thing to avoid. A league does not re-enter its brackets weekly; a
multi-day tournament does re-enter them daily.

### Open play

**Surface is the only required bracket field.** Gender, format and
division are optional. An organizer may select **both Quads and Sixes**,
which is normal indoors.

The current builder is *one gender, one format, many divisions, then add
another* — so Quads + Sixes is two bracket rows. Fine in the data; the
only question is whether the chip merges to **`Indoor · Co-ed · Quads,
Sixes`** for display. Recommend merging the display and leaving the
builder alone, since making format multi-select would ripple into
tournaments, which do need it single.

---

## Recurrence — decided 24 October

Open play and leagues both repeat. Model: **start date · end date · set
for X weeks**, with a hard cap.

Tom's reason is the right one and worth keeping in the file: *"I want to
avoid someone setting an indefinite event only for it to be forgotten and
not managed."* An open gym that ran in 2024 and still shows as upcoming is
worse than no listing, because it teaches players the site is stale.

### The cap is 12 weeks — decided 24 October

After 12 weeks the organizer recreates the event and resets the schedule.

### Staleness — resolved 24 October

The earlier idea of flagging events with few registrations is **withdrawn
by Tom**: COMPETE does not track registrations, so it cannot see whether
an event is filling. Until registration comes in-house, **cancelling an
event is the organizer's job.**

What ships instead, both built on numbers COMPETE really has:

- **Renewal nudge** — a recurring event with two weeks left prompts the
  organizer to extend or close it
- **Saves and clicks** — tracked per event, and the honest signal of
  whether a listing is alive

---

## "Day" means two things — the re-explanation

This one was badly explained the first time. Concretely:

**A multi-day tournament.** Waupaca Boatride runs Thursday to Sunday, and
Thursday offers beach *and* grass. The bracket needs to say *which day of
this tournament it plays on* — a specific calendar date inside the event.

```
  Boatride · Thu 2 July · Beach · Co-ed · Doubles
  Boatride · Thu 2 July · Grass · Co-ed · Quads     ← same day, two surfaces
  Boatride · Fri 3 July · Beach · Men's · Doubles
```

**A league.** Legacy's Sunday league plays ten Sundays. "Sunday" is not a
date — it is *the night it repeats on*.

```
  Legacy Winter 1 · Sunday · Indoor · Co-ed · Sixes · Intermediate
                    └─ means ten Sundays, not one
```

Put both in one column and the value `Sunday` is ambiguous: the tournament
reading is **one date**, the league reading is **ten**. Nothing in the
data says which, so the site cannot know whether to show one date or ten.

### Tom's own suggestion solves it

*"Maybe they just go through week by week and select the exact dates the
league will be played."*

**That removes the problem entirely.** If a league stores its actual list
of play dates:

- The weekday is derivable — no separate field needed
- Holiday skips are handled for free, because a skipped week is simply
  not in the list
- The end date is the last date in the list, not a calculation
- Nothing is ambiguous, because every date is literal

`league_dates(event_id, play_date)`. Slightly more clicking at entry, and
it answers four questions at once. **Recommended.**

Multi-day tournaments keep `bracket_date` on the bracket — a real date,
not a weekday. Two different fields, each unambiguous.

---

## Phone and contacts — decided 24 October

**All organizer phone numbers are private by default.** Public only if the
organizer explicitly chooses to list it.

Required: a phone field for **contacts at partners** and **contacts at
venues**.

| Table | Status | Action |
|---|---|---|
| `organizers` | No phone column — confirmed in `market-map-east-coast.md`, 111 researched numbers with nowhere to land | Add |
| `venues` | No phone column — confirmed in today's SQL | Add |
| contacts | Does not exist | Create |

Contacts attach to **both** organizers and venues, so one table with
nullable `organizer_id` and `venue_id` (with a check that exactly one is
set), rather than two near-identical tables.

Per contact: name, title, phone, email, `is_primary`, `is_public`
(**default false**).

Two flags because *who we call* and *who players email* are genuinely
different people — and a director's mobile appearing on a public listing
is not recoverable once it is indexed.

---

## Sub-format — the open question, stated plainly

**What it is.** An optional extra on a bracket, so "Men's Doubles" and
"Men's Doubles · Blind Draw" are different things a player can enter.
Four values: **KOB** (King of the Beach), **QOB** (Queen of the Beach),
**Solo Blind Draw**, **Partner Blind Draw**. Most brackets have none.

**The question is only where the value lives.** Two options:

| | Option A — a text column | Option B — a reference table |
|---|---|---|
| Shape | `event_brackets.sub_format` with a check constraint | `sub_formats` table + `sub_format_id` |
| Precedent | `formats.gender` works this way | surfaces, formats, divisions all work this way |
| Effort | Slightly faster | One more table in the same migration |
| Can carry extra properties | **No** | **Yes** |

### Recommendation: Option B, the table

Because of the insight already in `event-submission-spec.md` §2 — Tom's
own clarification that the real axis is **how you register**, not what the
format is called:

- KOB, QOB, Solo Blind Draw → register **as an individual**
- Partner Blind Draw → register **with a partner**

A text column holds the name and nothing else. A table can carry
`registration_unit` alongside it, which turns **"can I enter on my own?"**
into a filter. The spec calls that *"a question COMPETE could answer that
nobody else does"*, and `decisions-locked.md` goes further — not having a
partner is **the most common reason a player doesn't enter**.

That property is the whole point of the feature, and only the table can
hold it. The table also gets `display_order`, so the UI orders
consistently with divisions and surfaces.

**Decided 24 October: the table.**

---

## Build order

### Wave 1 — schema, one migration

| | Change |
|---|---|
| 1 | **Surface** onto `event_brackets` |
| 2 | **Event type** — tournament / league / open play |
| 3 | **`league_dates`** — explicit play dates |
| 4 | **Recurrence** — start, end, weeks, with the cap |
| 5 | **Sub-format** onto `event_brackets` — *column vs table still open* |
| 6 | **`bracket_date`** on the bracket (tournament days) |
| 7 | **`event_series`** + `events.series_id` — *still unconfirmed for this wave* |
| 8 | **`contacts`** table, `is_primary` / `is_public` |
| 9 | **Phone** on `organizers` and `venues`; `website`, `place_id` on venues |
| 10 | **`organizer_venues`** — home-venue links |
| 11 | **`city`/`state` nullable** on venues — *if decided* |

### Wave 2 — entry efficiency

| | Change |
|---|---|
| 12 | **Type-first submission form**, branching by event type |
| 13 | **Duplicate event** — last, deliberately |
| 14 | **Add event from partner profile** |
| 15 | **Add contact / add venue** on the partner profile |
| 16 | **Image paste** in the parser |

### Not waiting

| | Change |
|---|---|
| 17 | **Back to staff home from Partners** — ~10 minutes, no schema |

---

## Parser — image paste first

Flow: paste a screenshot → vision extraction → structured draft → review
beside the image → confirm → save.

Rules, all inherited: nothing saves without confirmation; blank where
unreadable, never a guess; extract into bracket shape; **detect event type
first**, since it branches everything; group rows by start date, so
Legacy's six rows become three events with two brackets each.

**URL reading is second and weaker than it sounds.** Last week's watch run
hit the reason directly: VolleyballLife (Cardines, USAV) and CBVA both
returned nothing but *"doesn't work properly without JavaScript enabled."*
VolleyballLife is where a large share of organizer schedules live.

A screenshot works on every site, including those. Image paste is strictly
more capable and cheaper to build.

---

## Duplicate event — approved 22 October

**Copy:** organizer, venue, event type, surface, brackets (format, gender,
division, sub-format, team limits), entry fee and fee basis, registration
URL, description, contact, amenities, cancellation and weather policy.

**Clear every time:** dates and start times; `teams_registered` and
`capacity_updated_at`; status (a duplicate starts as a draft).

**Flag, don't copy:** the `confirmed` flags.

---

## Payment model

Every event is a **one-time up-front payment**. A league fee is paid in
full by the team captain at registration.

**Future, when registration comes in-house:** a captain adds players to
the roster in advance, each receives an invitation, each pays their share.

Still open: up-front answers *when*, not *who*. Per-team (Legacy) and
per-player (open-play drop-in, KOB, individual blind draw) both exist.

---

## Outstanding — ordered by what blocks Wave 1

| | Question | Since |
|---|---|---|
| 1 | **Surface backfill — null for multi-surface events?** Touches 2,574 rows | 22 Oct |
| 2 | **Multi-day: does the form ask the registration question?** | 24 Oct |
| 3 | **Can one bracket span two days?** Pool Saturday, playoffs Sunday, same division — `bracket_date` holds one date | 24 Oct |
| 4 | **Fee basis — per team or per player**, per event | 22 Oct |
| 5 | **Is Legacy VTC a venue, with Stratman as the organizer?** | 24 Oct |
| 6 | **Open play display** — merge Quads + Sixes into one chip line? | 24 Oct |
| 7 | **Pickleball taxonomy** — everything here is volleyball's | 2 Oct |
| 8 | **Division C's "Beginner" descriptor** was written by Claude, not Tom | 18 Oct |

### Closed 24 October

| Question | Answer |
|---|---|
| Recurrence cap | **12 weeks**, then recreate |
| Staleness flag | Organizer cancels. Renewal nudge + saves/clicks instead |
| `event_series` in Wave 1? | **Yes** |
| League counted by start or end date? | **Both.** A league starting 2026 and running into 2027 counts toward both years' totals |
| `city`/`state` nullable on venues? | **No change.** Keep required; Google Places fills the gap |
| Open play brackets | Surface required, everything else optional |
| "Day" collision | Solved by explicit `league_dates` |
| Change-order triggers | Ignore permanently |
| Sub-format — column or table? | **Reference table**, carrying `registration_unit` |
| Multi-surface events going forward | One bracket per surface, selected by the organizer at submission |
