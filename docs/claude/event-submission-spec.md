# Event submission — brackets, sub-formats, pools, and the AI draft

Combines Tom's hands-on feedback from entering the ATX Beach and Turkey Trot
events (15–18 Oct 2026) with the Compete Sports Concept Brief. Updated
18 October after the bracket builder shipped.

---

## 1. The bracket builder — BUILT 18 October

### The problem it fixed

The form took gender, format and division as three independent checkbox
groups and left the combinations implied. Same shape as the 2022–24 import
sheets, and the same flaw: "Men's, Women's / Doubles / Open, A, BB" is six
brackets or three, and nothing said which.

Worse, the admin form **wrote no bracket rows at all**. Search is
bracket-aware: when a player picks two or more of gender, format and
division, it asks `event_brackets` for one row matching all of them. So
every event entered through the form vanished from any two-axis filter.
Silently. The Turkey Trot event had this.

### What shipped

A `BracketBuilder` component. One gender, one format, however many
divisions that bracket runs — then *add another*.

```
  Gender     ( ) Men's   (•) Women's   ( ) Co-ed   ( ) Reverse Co-ed
  Format     (•) Doubles ( ) Triples   ( ) Quads   ( ) Sixes
  Divisions  [x] Open  [ ] AAA  [ ] AA  [x] A  [ ] BBB  [x] BB

                                            [ Add this bracket ]
  ───────────────────────────────────────────────────────────────
  Men's · Doubles · Open, A                    2 brackets
  Women's · Doubles · Open, A, BB              3 brackets
                                        5 brackets total
```

**Gender and format single-choice, divisions multi-choice.** That asymmetry
is the design. Organizers announce events exactly that way and never as a
matrix.

No schema change was needed: gender already lives on the `formats` row, so
"Men's Doubles" is one record, not two fields.

### Behaviours worth knowing

- `event_formats` and `event_divisions` are now **derived** from the
  brackets, never entered. They cannot disagree with each other any more.
- Brackets built this way are **`confirmed = true`** — the first confirmed
  brackets COMPETE has ever had. All 2,574 from migration 006 are false.
- Adding the same format twice **merges** its divisions rather than
  duplicating the bracket.
- A bracket with **no division selected** saves with `division_id = null`.
  That is the never-invent rule: blank means the organizer did not say.
- Editing an imported event shows a **warning** that its brackets were
  guessed by cross product, because saving would promote a guess to a
  stated fact. Editing an old event is now a verification step.
- The **paste tool** builds a bracket only when the parse yields exactly one
  format. More than one and it leaves the builder empty, because the
  combinations would be invented.

---

## 2. Sub-format — DECIDED 18 October, NOT YET BUILT

### This reverses a locked decision, deliberately

`CLAUDE.md` records **"Blind Draw is a Format"** as settled on 2 October.
Tom reopened it on 18 October and the new model is better: as a Format,
"Blind Draw" loses the team size — you cannot tell a blind-draw doubles
from a blind-draw quads. As a sub-format, "Men's Doubles · Blind Draw"
keeps everything.

### The values

| Sub-format | Register as | Shows when |
|---|---|---|
| KOB — King of the Beach | Individual | Beach **and** Men's |
| QOB — Queen of the Beach | Individual | Beach **and** Women's |
| Solo Blind Draw | Individual | Always |
| Partner Blind Draw | With a partner | Always |

**Sub-format is optional.** Most brackets have none.

### The cascade

```
  Surface → Gender → Format → Sub-format → Divisions → Add
```

KOB appears only when Men's is selected; QOB only when Women's. Both
require a beach surface.

### The insight worth keeping

Tom's clarification — *"King and Queen of the beach is an event you attend
registered individually without a partner. Some blind draws you register as
an individual and some you register with a partner"* — says the real axis
is **how you register**, not what the format is called.

That makes "can I enter on my own?" a filter players would actually use,
and it is a question COMPETE could answer that nobody else does. Worth
carrying as a property of the sub-format rather than leaving implicit in
its name.

### Open: where it lives

Sub-format belongs on `event_brackets`, because one event can run Men's
Doubles and Men's Doubles Blind Draw as separate brackets. Either a text
column with a check constraint (precedent: `formats.gender`) or a small
`sub_formats` reference table (precedent: surfaces, formats, divisions).
The table is more consistent and carries `display_order` and the
registration-unit property; the column is faster to ship. **Not yet
decided.**

---

## 3. Surface, Waupaca Boatride, and the umbrella question — DECIDED 8 Dec 2026

> **Decided by Tom, 8 Dec 2026: one event per day.** Each day of
> Waupaca Boatride (and every SSOVA Saturday and Sunday) is its own event,
> because each day has unique offerings and players register by day. The
> event series umbrella groups them. See `decisions-locked.md`, "One event
> per day". The discussion below is kept as history.

### What Tom raised

Waupaca Boatride runs four days, and on Thursday and Friday it offers beach
*and* grass. His conclusion: submit each day and surface as its own event,
all of them *"mini tournaments under the umbrella of one large tournament
or tournament brand."*

### This runs into a decision already made

`multi-day-events.md`, 6–7 October, **explicitly rejected** one listing per
day, for four reasons that still hold: the organizer markets it as one
tournament; search results repeat the same name; organizer event counts
inflate; and a player attending Saturday and Sunday thinks of it as one
weekend.

That same decision set the test, and the test is the way through:

> **Separate registration means separate event.**

### The better fix for the surface half

The Thursday beach-and-grass problem does not need the event split. It
needs **surface on the bracket**.

Surface currently sits on the event as a many-to-many list, which has the
exact flaw the bracket builder just fixed, one level up. Filter *grass +
coed + doubles* today and an event with beach and grass courts matches
"grass" even if its coed doubles ran on sand.

Move surface onto `event_brackets` and:

- Waupaca Boatride stays **one event**, honouring the October decision
- Thursday's beach doubles and Thursday's grass quads are two brackets
- *grass + coed + doubles* returns a precise answer
- No duplicate listings, no inflated counts, no umbrella needed for this

The full bracket then reads: **day · surface · gender · format ·
sub-format · divisions** — which is exactly "one thing a player can enter."
Day was already specced as a nullable bracket column in October; surface
joins it.

### The umbrella may still be needed, for a different reason

If Boatride sells **separate registration per day**, then by Tom's own test
those genuinely are separate events — and a grouping entity above them is
the right answer, so four listings do not read as four unrelated
tournaments.

So the two ideas are not in conflict:

- **Surface on the bracket** is the precision fix. Needed either way.
- **The umbrella** is the grouping fix. Needed only where registration is
  genuinely separate.

### The question that decides it

**Does Waupaca Boatride take one registration for the whole tournament, or
a separate registration per day?** Tom will know, or can check the Boatride
site. The answer picks the model, and the rule is already written down.

---

## 4. Divisions — C reinstated 18 October

Migration `010_division_c.sql`. C was never missing: migration 004 retired
it (`is_active = false`, display_order 900) because it was not in the
2 October taxonomy, which is why it sat at the bottom of the admin list and
was invisible to players — the public filter reads `where d.is_active`, the
admin form does not.

New ladder: **Open · AAA · AA · A · BBB · BB · B · C**, then Masters (55+).

`recreational` stays retired. The descriptor "Beginner" was written by
Claude, not Tom — **every other descriptor in that table came from him
directly, so this one needs confirming.**

---

## 5. Tournament-structure guidance (from the Concept Brief)

### Four-team pools as the fairness baseline

Divisions schedule cleanly when the team count divides into four-team
pools; with one round-robin per pool, every team plays three pool matches.

Nine teams break it: a four-team and a five-team pool give different
workloads under the same format, affecting schedule length, rest, court
usage and whether standings compare across pools.

### The guidance explains, it does not block

- Recommend 4, 8, 12, 16 and other totals supporting equal pools
- Show the proposed breakdown and each team's expected match count
- Warn when pools are uneven, and explain the difference
- Let the organizer revise caps, combine or split divisions, or knowingly
  accept the exception
- **Record the chosen structure**, per the house rule: where a control
  fires, record what it did at the time it did it

---

## 6. The AI draft conversation (from the Concept Brief)

An organizer begins in speech or text. COMPETE extracts what was supplied
and asks only for real gaps:

- Exact date, start time, check-in time, expected end time
- Whether a price is per player or per team, and when payment is due
- Team caps per division, and pool structure
- Competition level and eligibility rules per division
- Guarantees for pool play and bracket play
- Cancellation, weather, refund and waitlist policies
- Public event contact and what contact information appears
- Amenities and venue details worth highlighting

Review screen: details in **sections**, never one block of generated copy;
unresolved items and pool warnings highlighted; structured fields directly
editable with promotional copy regenerated separately from the facts;
explicit confirmation before submission.

---

## 7. The approval workflow

```
  organizer drafts → organizer confirms → CEO approves → published
```

Organizer confirmation does not publish. It moves the draft to Tom's queue:
approve and publish, return with requested changes, or decline with a
reason — every status change recording who and when.

Mostly fits the existing `events.status` and `/admin/events` queue. Missing:
the *return with changes* path and the per-change audit trail.

---

## Notes

- **Vocabulary.** Doubles (2v2) · Triples or Trips (3v3) · Quads (4v4) ·
  Sixes (6v6) · Blind Draw. Recorded in `CLAUDE.md` 17 Oct. The concept
  brief's "3v3 / 4v4" is accepted as parser input; Triples and Quads are
  what display.
- **Voice input** (`ideas-backlog.md`) layers on this form. The form must
  work typed first.
