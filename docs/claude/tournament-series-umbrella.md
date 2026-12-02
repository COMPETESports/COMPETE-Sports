# Tournament series — the umbrella above events

Decided 18 October 2026. Supersedes the open question in section 3 of
`event-submission-spec.md`, and refines — does not overturn — the 6–7
October decision in `multi-day-events.md`.

---

## The decision

**Waupaca Boatride takes separate registration per day.** Tom confirmed it
on 18 October, which means by the test already written down —

> separate registration means separate event

— Boatride's four days are four events, not one. The October decision that
rejected splitting multi-day tournaments stands; it simply does not apply
here, because it was written about tournaments with *one* registration
across all days (the USAV Grass Nationals case). The rule did its job: it
sorted two situations that look identical from outside.

So COMPETE needs a **series**: a grouping entity above events, so four
Boatride listings read as one tournament with four days rather than four
unrelated tournaments.

---

## Why separate registration exists, which is the part worth keeping

Tom, as a player rather than as the operator:

> *"If I want to play on Thursday, Friday and Saturday, I'm typically
> registering for individual days because I don't know my roster for
> Friday, or someone else might be registering our team for that day."*

Rosters churn across a long tournament. A team that plays Thursday is not
necessarily the same team on Friday, and the person holding the credit card
changes too. Per-day registration is not an accident of how the organizer
built their site — it is the shape of the thing.

That matters for discovery: a player browsing Boatride is deciding **which
days to enter**, not whether to enter. The series page has to make the days
comparable at a glance — surface, formats and divisions per day — because
that is the actual decision being made.

---

## What a series is, and is not

A series is **not** the organizer. Waupaca Boatride is an event brand that
an organization runs; the same organization may run others, and a brand can
outlive whoever runs it.

A series is **not** a recurring template either. "Players Grass Series
#11–14" are four separate weekends under one brand — arguably also a
series, but that overlaps with the *presets* idea in
`multi-day-events.md`. Worth watching whether these turn out to be the same
feature. They may well be.

Minimum shape:

- `event_series` — id, slug, name, organizer_id, description, website
- `events.series_id` — nullable. Most events belong to no series and must
  stay exactly as simple as they are today.

Discovery implications, all of which need deciding before building:

- Search results group a series rather than repeating its name four times —
  the October objection, which the series is what answers.
- A series page lists its days with surface, formats and divisions.
- Organizer event counts need a rule: four days is one tournament for
  "running since 2018" purposes, four events for everything else.

---

## Still needed regardless: surface on the bracket

The series answers grouping. It does **not** answer precision, and the two
were being conflated.

Surface currently sits on the event as a many-to-many list. That carries
the exact flaw the bracket builder fixed on 18 October, one level up:
filter *grass + coed + doubles* and an event with beach and grass courts
matches "grass" even if its coed doubles ran on sand.

Boatride happens to avoid this by splitting per day, but any single event
offering two surfaces hits it, and nothing stops that.

So surface moves onto `event_brackets`, alongside the nullable day already
specced in October. The full bracket then reads:

> **day · surface · gender · format · sub-format · divisions**

which is precisely "one thing a player can enter." That is the unit the
whole discovery experience should be built on.

---

## Sequencing

1. **Surface on the bracket.** Needed either way, small, and it finishes
   the precision work started on 18 October.
2. **Sub-format.** Already specced and decided.
3. **The series.** Larger — a table, a page, a grouping rule in search, and
   a decision about organizer counts. Worth doing before bulk 2027 entry,
   because Boatride-shaped tournaments entered without it have to be
   re-keyed.

None of the three is urgent ahead of getting 2027 events into the database,
but all three are cheaper before that than after.
