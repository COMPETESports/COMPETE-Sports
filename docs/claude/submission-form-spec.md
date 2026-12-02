# Event submission form — build spec

The same form serves staff entry and organizer submission. Only the
required-field set and the final button differ.

Branch 1 of 3 settled 24 October: **Tournament**. League and open play
to follow.

---

## The principle

> One form, same line of questioning, whether Tom is entering an event he
> found on the web or an organizer is submitting their own.

The difference is **what each party actually knows**:

- An organizer is **declaring their own event** — they know the fee, the
  times, the contact.
- Tom is **recording what a public source stated** — and forcing a value
  the source did not give is the one thing this project refuses to do.

So staff mode relaxes requirements rather than changing questions.

---

## Tournament — the flow

### 1 · Type

**R** Tournament · League · Open play → *Tournament*

### 2 · Basics

| Field | Organizer | Staff |
|---|---|---|
| Event name | **R** | **R** |
| Organizer | **R** | **R** — prefilled from the partner profile |
| Sport | **R** | **R** |
| Single day or multi-day | **R** | **R** |

Single/multi-day is a **form branch, not a column**. It is derivable from
whether the event has more than one distinct bracket date, and a stored
flag could drift out of agreement with the dates.

### 3 · When

**Single day** — **R** date. The weekday is computed and displayed, never
typed or stored.

**Multi-day** — **R** each day's date, **R** expected start time per day.

**Multi-day is always one event**, with brackets tagged by date.

Per-day registration — which Tom notes is how players almost always enter
— is carried by `registration_url` **on the bracket**, where it already
lives by the 2 October decision. One event, one search result, a separate
registration link per day. No series required.

> This supersedes the 18 October decision splitting Waupaca Boatride into
> four events. `event_series` is still wanted for multi-weekend brands
> (Players Grass Series #11–14) and league sessions (Legacy's Winter 1 /
> Winter 2), but not for multi-day tournaments.

### 4 · Where

| Field | Organizer | Staff |
|---|---|---|
| Venue | **R** | **R** |
| — new venue: name, city, state | **R** | **R** |
| — new venue: address, postal code | O | O |
| Amenities — bathrooms, water, parking, shade, food, pet friendly | O | O |
| Courts / nets count | O | O |

Venue picker order: **home venues** (explicit `organizer_venues` links),
then **previously used** (derived from event history, ranked by
frequency), then **new venue**.

### 5 · Brackets — at least one required

The cascade, in order:

```
Day (multi-day only) → Surface → Gender → Format → Sub-format → Divisions
```

| Field | Organizer | Staff |
|---|---|---|
| Day *(multi-day only)* | **R** | **R** |
| Surface | **R** | **R** |
| Gender | **R** | **R** |
| Format | **R** | **R** |
| **Division** | **R** | **O** |
| Check-in time | **R** | O |
| Start time | **R** | O |
| Entry fee | **R** | O |
| Per team or per player | **R** | O |
| Sub-format | O | O |
| Team cap | O | O |
| Registration URL | O | O |

**Check-in time, start time, entry fee and fee basis all carry a "same
for all brackets" shortcut.** They are per-bracket because a big
tournament prices and starts divisions differently, but they are
identical in the common case.

Surface is **no longer its own question** — the bracket answers it. The
locked required list (*name, organization, sport, surface, dates, venue,
one bracket, entry fee*) loses one field as a result.

#### Division: required in the form, nullable in the column

`event_brackets.division_id` **stays nullable.** 136 imported 2022 events
genuinely state no tier, because that source sheet has four columns and
none is skill. Required at submission is right — an organizer knows their
own divisions. Required in the column would force a guess onto old data.

This reverses the earlier form behaviour where a blank division saved as
null. That rule was written for imports and still governs them.

#### Team cap fires the pool guidance

4, 8, 12, 16 and other multiples of four schedule evenly. Nine teams
gives a four-team and a five-team pool with different workloads. The
guidance **explains and warns, it does not block**, and records the
structure chosen.

### 6 · Money

| Field | Organizer | Staff |
|---|---|---|
| Early-bird price and cutoff | O | O |
| Payment deadline | O | O |
| Prizes — **free text** (`payout_text`) | O | O |

Structured 1st/2nd/3rd is deferred. Free text now.

All events are **one-time up-front payment**. A league fee is paid in
full by the team captain.

### 7 · Policies — optional, nudged

Cancellation · Weather · Refund · Waitlist

### 8 · Contact and copy

| Field | Organizer | Staff |
|---|---|---|
| Public contact email | **R** | O |
| Public phone | O — **off by default, opt-in only** | O |
| Description | O | O |

**All organizer phone numbers are private unless the organizer chooses to
publish.** A director's mobile on a public listing is not recoverable
once indexed.

### 9 · Review and submit

Details in **sections**, never one block of generated copy. Pool warnings
surfaced. Structured fields directly editable. Explicit confirmation.

- **Organizer** → submits for approval, lands in Tom's queue
- **Staff** → approve and publish in one step

Same form, different last button.

---

## Staff mode, stated plainly

**Required for Tom:** event name, organizer, sport, date(s), venue, and
one bracket carrying surface, gender and format.

**Optional for Tom:** division, check-in time, start time, entry fee, fee
basis, prizes, money fields, contact fields.

### Needs enrichment

Staff-entered events will carry blanks by design. A **"needs enrichment"**
view listing them — events with no fee, no times, or no contact — turns
those gaps into a worklist rather than something rediscovered months
later. Cheap, and it pairs with the daily CRM habit.

---

## Schema this branch depends on

The form cannot ship before these land. Wave 1 rule: schema first.

| | Change | Table | Status |
|---|---|---|---|
| 1 | `event_type` — tournament / league / open play | `events` | **Done** — column exists, form does not use it yet |
| 2 | `surface_id` | `event_brackets` | **Done 27 Oct** — migration 013, builder ships it |
| 3 | `bracket_date` — which day of a multi-day event | `event_brackets` | Open |
| 4 | `check_in_time`, `start_time` | `event_brackets` | Open |
| 5 | `entry_fee`, `fee_basis` | `event_brackets` | Open |
| 6 | `sub_format_id` + `sub_formats` reference table | `event_brackets` | **Done 21 Oct** — migration 012, carries `registers_as` |
| 7 | `country` | `venues` | Done 24 Oct |
| 8 | `organizer_venues` — home-venue links | new | Open |
| 9 | early-bird, payment deadline, policy fields | `events` | Open |
| 10 | `venue_amenities`, courts/nets count | new / `venues` | Open |

### Verify before building

- **Does `events` already have a public contact column?** The `mailto:`
  link is built and working, so something holds it — the column name is
  not recorded in these docs.
- **Where does entry fee live today?** It moves to the bracket; the
  existing event-level column needs a backfill or a deprecation.
- **Per-day start time has no home.** With multi-day as one event there
  is no day entity. Recommended: do not add an `event_days` table — take
  the day's start time as the **earliest bracket start time on that
  date**, and present it in the form as a per-day default the brackets
  inherit. One fewer table, and it cannot disagree with the brackets.

### Surface backfill — settled 27 October

Migration 013 backfills only where there is no guess to make: an event
linked to exactly one surface has all its brackets set to it. The two
multi-surface events stay null and get re-entered by hand. Null goes on
meaning *the source does not say*.

---

## Form feedback from live use — 27 October

Four items from Tom after entering events and pasting a real post.
None are built.

### A · Section order is wrong

Current order puts the event first. It should read in the order a person
actually thinks:

```
  1. Organizer information
  2. Event information
  3. Who can play   (brackets)
  4. Venue information
```

Small change, no schema. Worth doing first because every later test of
this form runs through it.

### B · Event type is not in the form

The column exists on `events`; nothing asks for it. It has to be the
**first question**, because it decides every question after it —
tournament branches on single/multi-day, league on its date list, open
play on recurrence.

Until it is asked, every event entered is implicitly a tournament and
the league and open-play branches cannot be built against real data.

### C · No confirmation after saving

Saving with status *Approved — live on the site* returns to the form with
a green line. Tom's request: a clear confirmation with **a link straight
to the event** in the events list or its public page.

The gap it closes is trust. Publishing to a live site should not leave
you wondering whether it worked.

### D · Paste tool — images and URLs

Requested: paste a **screenshot** and paste a **URL**, not only text.

**What the parser is today.** `parse-listing.ts` is regular expressions
running in the browser. No AI, no network, no key. That is why it is
instant and free, and why it never invents — it either matches a pattern
or leaves the field blank. It is also why it is brittle: a flyer that
writes dates unusually defeats it.

**URLs are the weaker of the two, despite sounding easier.** The 19
October watch run hit the reason directly: VolleyballLife — where a large
share of organizer schedules live — and CBVA both return nothing but
*"doesn't work properly without JavaScript enabled."* A server-side fetch
gets an empty shell. URL reading would work on perhaps half of sources
and fail silently on the half that matter most.

**Images work everywhere**, including those sites, because a screenshot
does not care how the page was rendered. Strictly more capable, and the
reason `staff-portal-gaps.md` already ranks image paste first.

**Tom's actual question — "how can the paste tool act as AI to read and
discern the correct information?"** Three routes, increasing in power:

| | How | Trade-off |
|---|---|---|
| 1 | **OCR then the existing parser.** Google Vision extracts text from the image; the regex parser reads it unchanged. | Cheapest. Preserves the never-invent rule exactly. Inherits the parser's brittleness — OCR of a stylised flyer feeds it worse text than a copy-paste would. |
| 2 | **A language model reads the text** and returns structured fields. | Handles any phrasing. Costs a fraction of a cent per parse and about a second. Needs the never-invent rule enforced in the prompt and verified in the output. |
| 3 | **A vision model reads the image directly.** No OCR step. | Best accuracy — it sees layout, so it knows the thing in large type at the top is the event name. Most expensive of the three, still cents. |

Option 1 was chosen on 15 October specifically to protect the never-invent
rule. That reasoning is weaker now than it looked: a model can be held to
the same standard by **requiring a field to be null unless it can quote
the source text it came from**, which is checkable rather than hoped for.

**Recommendation: option 3, with the quote requirement.** It is the
shortest path from a flyer screenshot to a filled form, it works on the
JavaScript-only sites, and the honesty constraint survives as an output
check rather than a limitation of the tool.

Either way the existing rules hold: nothing saves without confirmation,
blank where unreadable, extract into bracket shape, detect event type
first, and group rows by start date.

---

## Open for the league branch

Carried forward, not yet settled:

- Division vocabulary. Legacy publishes **Intermediate** and
  **Recreational**; the locked ladder is Open · AAA · AA · A · BBB · BB ·
  B · C · Masters. `Recreational` was retired and folded into BB, and
  **Intermediate is not a value at all.**
- Registration deadline — leagues close before they start.
- Whether a league session needs `event_series`.
