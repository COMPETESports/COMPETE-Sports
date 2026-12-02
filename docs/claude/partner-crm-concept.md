# Partner CRM — concept, decisions and seed data

Started 30 September 2026. Decisions and data review added 1 October.
Not a build spec yet, but the open questions are now closed.

## What this is

A tool for acquiring and managing the **supply side** of COMPETE.

The platform built so far serves players: discovery, filters, profiles,
saved events. That is the demand side, and it is largely done. None of it
matters without events to discover, and events come from people who have
to be found, contacted and convinced one at a time:

- **Tournament directors and organizers** — who run events and would list
  them on COMPETE.
- **Venues and facilities** — schools, parks departments, rec centers,
  sports complexes and clubs with floor, court or field space.

COMPETE has 22 upcoming events. The product is ready for hundreds. The
gap between those numbers is a sales problem, and this is the tool for
working it.

## Decisions (1 October 2026)

| Question | Decision |
|---|---|
| Mapping provider | **Google Maps + Places.** The job includes *discovering* schools and rec centers that are not in any database yet, which is what Places is for. |
| Where it lives | **Inside COMPETE, behind staff sign-in.** Shares the venue and organizer tables; becomes more useful as partners register accounts. |
| Calendar | Meetings are booked from `tommy@joincompete.com`. Pitch calls and in-person meetings with organizers, and later with advertising prospects. |
| Route planning | **Not needed.** The map is for orientation: locate, see status, open a profile, act. |
| Users | **Tom alone**, for the foreseeable future. No record ownership needed. |

### Also required

**Prospects that exist nowhere on a map.** It must be possible to create a
profile from scratch — name, title, organization — without picking a point
on Google Maps first. Some organizations are genuinely not a place.

**Organizations that operate in many cities.** "Out of System" runs
tournaments in several cities across a year. That is one organization with
several areas of operation, not several organizations, and not one pin.
The data model has to allow an organization to have zero, one or many
locations, and the map has to draw that honestly rather than pretending
there is a head office.

## Why a map, and what that requires

Tom navigates this work spatially, not alphabetically. A list of two
hundred rows is not usable; a map is legible at a glance. He stated this
as a working requirement, so the map is not a feature of the CRM — it
**is** the CRM.

- **The map is the home screen.** Opening the tool means seeing territory.
- **Nothing navigates away from it.** A pin opens a panel beside it;
  notes, calls and follow-ups happen there and the map stays put. Losing
  your place is the failure mode to design against.
- **One visible next action per record.** Never "what was I doing here?"
- **Neglect is visible.** Time since last contact shows as colour or fade
  on the pin, so going cold is something you see, not something you
  discover months later.
- **Capture is near-zero friction.** One tap, dictation, no required
  fields. Partial records always allowed.
- **Phone for capture, desktop for planning.**
- **Off-map prospects need somewhere to live** — a list view beside the
  map, so creating a profile with no address does not mean losing it.

## Data model

| | What it is | Notes |
|---|---|---|
| **Organization** | A league, club, series or events business | Outlives the person. May have 0, 1 or many locations. |
| **Person** | Tournament director, facility manager, athletic director | Moves between organizations; may run events at many venues |
| **Venue** | A physical place with bookable space | A prospect in its own right — "let organizers host here" is a different pitch from "list your events" |

Plus **interactions** (call, email, meeting, note — each with a date) and
**next action** (what, when).

## Pipeline

`Prospect → Contacted → In conversation → Committed → Active partner`

Off-ramps: **Dormant** (no for now, with a date to resurface) and
**Not a fit** (with a one-line reason, so the same dead end is not walked
twice next year).

This maps directly onto the tracking Tom already keeps by hand: "Survey
Sent Date" is Contacted, "Completed?" is a response.

## Seed data — review of COMPETE_DATABASE_FOR_CLAUDE (1 October 2026)

A 55-page PDF of a multi-tab Google Sheet. Extracted and reconciled
against the live database. Working CSVs are in `data/crm-seed/`.

### What is in it

| Sheet | Pages | Contents |
|---|---|---|
| Organizer outreach tracker | 4 | 62 organizations with contact names, phones, emails, cities, websites and outreach dates — **already a CRM, kept by hand** |
| National organization directory | 4–6 | 206 organization names nationwide; 18 carry city, state, region and surface |
| Player survey list | 9–26 | 541 unique player email addresses |
| Partner / media orgs | 8 | The Rec Net, Volleyball Life, YouPlaySports, TeamSnap, Florida State Golf Association |
| Tournament schedules | 27–36, 44–51 | Several years of events with organization, director, entry fee, address, links |
| Competitor fee analysis | 3 | Volleyball Life's economics — $891 in fees per 90-team tournament |
| Entity / tax notes | 2 | LLC and 1099 notes |

### Reconciled against the live database

| | Count |
|---|---|
| Distinct organizations in the workbook | **234** |
| — already in COMPETE | 10 |
| — **new** | **224** |
| COMPETE organizers *not* in the workbook | 13 |
| **Combined prospect universe** | **~247** |
| Organizations with a named human contact | 40 |
| Organizations with an email or phone | 34 |
| Already approached (survey sent) | 22 |
| Recorded as having responded | 2 |

The two datasets barely overlap, which is good news: they are additive,
not duplicative.

### Data quality

- **The tracker extracted cleanly.** Contact names, phones, emails,
  cities and websites all came through.
- **The directory is mostly names only.** 206 organizations, 18 with
  location. These are "research needed" prospects — exactly the gap
  Google Places plus a web lookup fills.
- **The player list lost its names.** Pages 13–26 printed as a bare email
  column, so roughly 430 of the 541 addresses arrived without a name,
  city or state. They almost certainly exist in the Sheet.
- **The event sheets printed with columns overlapping.** Tournament name,
  organization and director collide character by character in several
  places. Event data is only partly recoverable from this PDF.

**A PDF of a spreadsheet is the wrong transport.** Export each tab as CSV
and all of the above goes away. The event sheets in particular need it.

### The 541 player emails

Worth being precise, because the rule here is not the one that governs
SMS. Commercial email in the US is governed by CAN-SPAM, which is
**opt-out**, not opt-in: email to this list is lawful provided the sender
is accurately identified, a physical mailing address is included, and
unsubscribe works and is honoured promptly. No prior consent is required.

The real risk is deliverability rather than legality. These addresses were
collected for a survey; a cold marketing blast to a year-old survey list
invites spam complaints, and a damaged sending reputation is slow to
repair. Sending from the `joincompete.com` domain means the complaints
land on the domain the product depends on. Warm up slowly, lead with the
survey they actually filled in, and make unsubscribe obvious.

### What this changes

The response rate so far is 2 of 22, about 9%. That is the planning number
for outreach volume until there is better evidence.

## Scope and timing

A build on the order of Phase 2. It should not displace getting the
current platform deployed.

But supply is the binding constraint, not features. A tool that helps land
thirty organizers is probably worth more right now than anything else that
could be built for players — and there are now 247 named organizations
waiting for it.
