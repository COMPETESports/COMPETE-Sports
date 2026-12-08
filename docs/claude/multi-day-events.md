# Multi-day events and the submission flow

Decided 6–7 October 2026, from Tom's review of the first event added
through the live admin — the 2026 USA Volleyball Adult Grass National
Championship, Nashville, 30 Oct – 1 Nov.

**Revisited 18 and 21 October, and settled properly on 28 October.** Read
Part 0 first; it supersedes the parts of this file it contradicts.

Tom's standard for the whole of this: **minimal friction for organizers.
Simple, effective, efficient.** Every decision below is measured against it.

---

> **8 Dec 2026, Tom:** back-to-back days are **always** separate events,
> one per day, including Waupaca Boatride and SSOVA weekends. One event
> across days only where one registration covers a bracket that spans the
> days. See `decisions-locked.md`, "One event per day".

## Part 0 — What "multi-day" actually means · 28 October

Three attempts went past the real distinction. Tom named it:

> *"Most events run tournaments one single day, all the brackets play out
> and award a champion. Then they host a tournament the next day, like a
> Saturday tournament and Sunday tournament back to back days with
> different bracket offerings, even though it's usually the same event
> organizer."*

So the word "multi-day" covers **two different things**, and they need
opposite handling.

| | One tournament across days | Back-to-back tournaments |
|---|---|---|
| Champions | **One**, crowned at the end | **One per day** |
| Brackets | Carry across the days — pool Saturday, playoffs Sunday | Different each day, self-contained |
| Registration | Usually once for the whole thing | Usually per day |
| Example | USAV Grass Nationals | A Saturday event and a Sunday event, same organizer |
| **Right shape** | **One event**, brackets tagged with `bracket_date` | **Separate events** |
| **Right tool** | The multi-day branch of the form | **Duplicate** |

**The second is the common case.** That is the correction. Every earlier
pass treated the first as normal and built toward a day-by-day wizard,
when most of what organizers call a two-day tournament is two tournaments.

### What follows from it

**Duplicate stops being a convenience and becomes the main path.** Tom:
*"it is better off for an organizer to create their first tournament
event, then can duplicate it, change the dates and brackets and other
minor details."* Same organizer, same venue, same contact, same policies —
only dates and brackets differ. That is exactly what duplicate copies and
exactly what it clears.

**The multi-day branch still has to exist**, because true multi-day
tournaments are real and Grass Nationals is one. But it is the smaller
case and should not set the shape of the form.

**The question that routes between them is already written.** From 24
October, asked right after multi-day is selected:

> *Does a player register once for the whole tournament, or separately for
> each day?*

- **Once for the whole thing** → one event, `bracket_date` on the brackets
- **Separately per day** → separate events; offer duplicate rather than a
  day-by-day wizard

### The calendar picker

For the genuine multi-day case, Tom asked for a calendar view: pick a
start and end — *Thursday 29 October through Sunday 1 November* — then
tick the days that actually run, since a span is not always every day in
it. Brackets are then entered per selected day.

**Build the duplicate path first.** It serves the common case, it is much
smaller, and it is the one an organizer reaches for on their second event.

---

## Part 1 — The day dimension

### The problem

A three-day event currently renders as one flat list: thirteen formats and
five divisions, with no indication of what plays when. The page is honest —
it shows everything the database knows — but `event_brackets` holds only
format, division, fee and registration link. Nothing carries a day.

Tom's framing, which is the requirement: *"if I can only play Saturday and
Sunday, I care less about what's going on Thursday and Friday, and I only
want to view what's going on on those individual days."*

### Decision: tag the bracket, do not split the event

Rejected: splitting a multi-day tournament into one listing per day.

- The organizer markets it as one tournament, with one registration page and
  one membership requirement. Splitting misrepresents the source, which is
  the rule the whole database is built on.
- Search results would repeat the same event name three times.
- Organizer history counts inflate — "47 events" for twelve tournaments.
- A player attending Sat+Sun thinks of it as one weekend, not two entries.

Adopted: a nullable day on `event_brackets`. Null keeps its usual meaning —
the source does not say — so a Facebook post with no schedule produces
exactly what is produced today.

The test for when splitting IS correct: **separate registration means
separate event.** `event_brackets.registration_url` already carries this per
bracket. One link across all days means one event.

> **Part 0 refines this**, it does not overturn it. The rule still decides;
> what changed is the recognition that most events answering "separately"
> are better served by duplicate than by a day-by-day wizard.

### What the source actually publishes

USAV's own listing, which is the layout to mirror:

- Friday, October 30: Men's & Women's Quads, Men's & Women's Doubles
- Saturday, October 31: Men's & Women's Triples, Players Party
- Sunday, November 1: Reverse Coed Quads

with divisions stated per format: Open, AA/A, BB/B.

### Three gaps this exposes

1. **Day on the bracket.** The main one. Detail page groups by day; date
   filtering matches the bracket's day rather than the event's whole span.

2. **Combined skill tiers.** "AA/A" is one bracket the organizer runs, not
   two. Storing `aa` and `a` separately is right for search — a player
   filtering A can genuinely enter — but the display must say `AA/A`,
   because that is what the organizer says. Needs a way to mark divisions
   that run combined.

3. **Non-competitive schedule items.** "Players Party" sits on the Saturday
   line and is not a format. "College Showdown Men's & Women's Triples" is a
   special bracket with no day stated. Neither has a home in the model.

---

## Part 2 — Who is submitting, and what their word is worth

Tom, 7 Oct: if organizers will enter their own events, or friends will
submit events they discover, *"why would I deny the help?"* Agreed — the
bottleneck is data, not engineering. But three different people can submit
the same event and they are not equally reliable:

| Source | What it is worth |
|---|---|
| The organizer, about their own event | Authoritative. **The only source that can set `confirmed = true`** |
| Tom or a friend, about someone else's event | Good-faith report. Right most of the time, wrong in public when wrong |
| A stranger | Unknown. Needs review before it goes live |

**The risk in row two is reputational, not technical.** A friend posting a
wrong fee for Chucktown Volleyball makes *Chucktown* look bad — and
Chucktown is the customer. They find out when a player turns up with the
wrong expectation.

### Decision

Every event records **who submitted it and in what capacity**. One field,
three jobs:

1. A third-party listing carries a quiet note — "listed from a public
   announcement, not confirmed by the organizer."
2. The approval queue sorts by how much scrutiny a submission needs.
3. It gates `confirmed = true` on the brackets.

This is a field and a filter, not a system: the approval queue already
exists (`events.status`).

**It is also the best cold-call opener available:** *"someone listed your
tournament on COMPETE — want to claim the page and correct it?"* A wrong
listing an organizer wants fixed starts a conversation a cold email never
would.

### How to ask

Not "event host / athlete-participant". The axis is **authority over the
event**, not what kind of person someone is — a club's social media manager
is not the host but speaks for them, and Tom will submit hundreds of events
he is not playing in.

> **Are you running this event, or sharing one you found?**
> → I'm running it *(or I work with whoever is)*
> → I found it and think it belongs here

**Do not ask when it is already known.** A signed-in user whose account is
attached to an organization is the host; skip the question. It appears only
for signed-out submissions and accounts with no organization.

---

## Part 3 — The submission form

Question by question, one thing per screen. Branch at the start:

> **Is this a one-day event, or does it run across multiple days?**

**One day** → pick the date, carry on, never see a day question again.

**Multiple days** → ask the registration question from Part 0 first. Once
for the whole thing → pick the days on a calendar and enter brackets per
day, as one event. Separately per day → this is two events; offer
**duplicate** instead.

Every day after the first offers **"same as Saturday"**, because most
multi-day events repeat their tiers and nobody should tick eleven boxes
twice.

**The single-day case must not get harder.** Day controls appear only on the
multi-day branch. One-day events — the large majority — see what they see
today.

Cascade is **day → surface → gender → format → sub-format → divisions**.

### Duplicate, then presets

A wizard is lovely for a first event and tedious for a fourth. The data
already shows the problem: *Players Grass Series #11, #12, #13, #14* — same
organizer, same venue, same formats, four dates.

- **Duplicate a past event.** Everything pre-filled, change the date,
  publish. Thirty seconds instead of five minutes.
- **Presets** (Tom's idea, and the better one): an organizer defines the
  kinds of event they run — "Grass Series Saturday" — and stamps out a
  season from dates alone.

**Build duplicate first**, because the data is already there and it costs
almost nothing. Then watch what people duplicate: that tells you what the
presets should be. Designing presets before anyone has submitted twice
produces a template system nobody's event fits.

> Part 0 raises duplicate from "nice to have" to the main path for
> back-to-back tournaments.

---

## Sequencing

Build the day work **before** bulk 2027 data entry, not after. Every event
entered without day information is one that has to be re-keyed.

This is SOW **Phase 3 (Tournament Publishing)** arriving early, which Tom
accepted on 7 Oct. Build it once for the admin screen and the organizer
self-serve version inherits it rather than being written twice. It is also
the only route by which `event_brackets.confirmed = true` ever becomes
possible.

> Status 28 Oct: `confirmed = true` is now reachable — the bracket builder
> ships it. `bracket_date` is still missing.

---

## Separately, from the same review

The parse tool was tested against the exact source text and read it
correctly: seven formats, five divisions, both dates, venue, city, state and
postal code, with entry fee and surface honestly reported as missing rather
than guessed. It read "Men's & Women's Quads" as two formats without
inventing a coed one, and kept "Reverse Coed Quads" distinct from coed.

The three coed formats that appeared on the live listing were added by hand
in the form after parsing, not produced by the parser. Tom removed them on
7 Oct. Worth remembering when judging the tool: the proximity pairing works.
