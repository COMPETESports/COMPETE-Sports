# Open questions — decisions waiting on Tom

Written 6 Nov 2026, because Claude referred to "open design questions"
without ever writing them down. That is not a list.

**Nothing here blocks the organizer merge.** Every one has a working
default already in the code, named below. These are refinements to
settle when there is time — not gates.

Each has a recommendation, so the fast path is reading it and saying
yes or no.

---

## 1 · Pipeline statuses

**Today the database allows seven**, set when the CRM was built in
October and never reviewed against how you actually sell:

`prospect` → `contacted` → `in_conversation` → `committed` → `active`
→ `dormant` → `not_a_fit`

**Questions:**

- Do those seven match the real stages, or are some never used?
- What is the difference between **committed** and **active**? As
  written, committed looks like "said yes" and active like "has events
  on COMPETE" — but if that is the distinction, active could be derived
  from the event count rather than set by hand.
- Is **dormant** a status, or a date? "Last contacted six months ago" is
  a fact the system can work out; "dormant" is a judgment someone has to
  remember to make.
- Does anything sit between contacted and in_conversation — a "left a
  voicemail" state?

**Recommendation:** drop to five — `prospect`, `contacted`,
`in_conversation`, `partner`, `not_a_fit` — and derive the rest. Fewer
statuses get kept accurate; seven stages invite a pipeline that lies.

**Current default if undecided:** all seven stay.

---

## 2 · Can a venue belong to more than one organizer?

**Today: yes.** `organizer_venues` is a many-to-many table, so any
number of organizers can be linked to one venue and vice versa.

That is almost certainly right — a municipal gym hosts several leagues,
and a bar with sand courts rents to anyone.

**The real questions underneath it:**

- Should a venue have **one owning organizer** — the organization that
  runs the place, as distinct from the ones that rent it? A bar that
  owns its courts *and* hosts other people's tournaments is both.
- When a venue is itself the prospect — a parks department, a facility
  — is it an organizer with a venue attached, or a venue with no
  organizer? The directory has both kinds mixed together.

**Recommendation:** add an `owner_organizer_id` to venues, nullable.
Null means "nobody owns it, people rent it." It answers "whose gym is
this" without disturbing the many-to-many for who plays there.

**Current default if undecided:** no ownership concept; every link is
equal.

---

## 3 · Can an organizer have more than one home venue?

**Today: yes.** Deliberately not constrained — an organizer with two
genuine home courts is a real thing, and a database rule would have made
it unrecordable rather than merely unusual.

**Question:** is that right, or should "home" mean exactly one, with the
second-most-used shown as something else?

**Recommendation:** leave it. The cost of being wrong is cosmetic.

---

## 4 · What is public on an organizer page?

The admin organizer page is behind sign-in and can show everything. The
**public** organizer page — the thing you show a partner and say "this
is live, it's free" — has never been specified.

**Almost certainly public:** name, website, their events, the venues
those events were at.

**Almost certainly not:** pipeline status, your call notes, named
individuals and their phone numbers, research provenance, confidence
ratings.

**Genuinely open:** a general contact email. Useful to a player trying
to ask a question; also a scrapeable address on a public page.

**Recommendation:** no email on the public page at launch. Add a contact
form later if organizers ask for one.

**Current default if undecided:** the public page does not exist yet, so
nothing leaks either way.

---

## 5 · What does the CRM still not track?

Worth walking the whole thing once you have an hour. Known gaps:

- **Multiple people per organization** — migration 016 was written for
  this on 3 Nov and never run. It gets folded into the merge instead.
- **Per-platform social handles** — Instagram, Facebook, TikTok as their
  own fields instead of one free-text blob. Same migration.
- **A next action with a date.** The pipeline says where someone *is*;
  nothing says what you promised to do and when. This is the gap most
  likely to lose a deal.
- **Which venue a conversation was about**, when an organization uses
  several.

**Recommendation:** the next-action date is the one worth building. The
others are tidy-up.

---

## 6 · What does "converted partner" mean operationally?

You asked for a prospect / converted-partner distinction on the
organizer profile. Before it is built, it needs a definition that can be
checked rather than felt:

- Have they **claimed their page** through an invite link?
- Have they **given you 2027 dates**?
- Have they **agreed to send dates going forward** — the actual
  relationship?

These can be true in any order, and the third is the one that matters
commercially.

**Recommendation:** "partner" means they have agreed to keep sending
dates. Claiming the page is a separate flag, since it is a fact the
system can check for itself.

**Current default if undecided:** the seven statuses above, with
`committed` doing this job vaguely.

---

## How to use this

When there is an hour, go through it top to bottom. Most answers are
one word. The merge does not wait on any of them — but 1, 2 and 6 shape
what the rebuilt organizer page shows, so settling them **before** the
merge saves rework afterwards.
