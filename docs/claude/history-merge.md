# Historical data merge — 2022, 2023, 2024 seasons + organization tracker

Completed 2 Oct 2026. Loaded and verified against the dev database;
36 e2e tests and 13 unit tests pass with it in place.

## What went in

| | Records |
|---|---|
| Events | **398** — 136 from 2022, 76 from 2023, 186 from 2024 |
| Organizations | **295** — 83 with event history, 212 prospects from the tracker |
| Venues | **138** — 132 placed on a map, 6 unplaced |
| Date span | 12 Mar 2022 – 15 Dec 2024, across 18 states |

Every event is written with `status = 'archived'`. All ten read paths in
`src/lib/queries.ts` filter on `status = 'approved'`, so none of this can
reach a visitor — verified directly in the database (zero archived rows
with an approved status) and by the e2e suite, where the map and
state-filter tests still pass with 398 historical events loaded in 18
states.

The point of importing it is the organizer record underneath. Three
seasons of events is the evidence that an outfit is real and recurring,
which is what matters on a sales call and on an organization page.

## Field coverage

| Season | Surface | Gender | Team size | Skill level | Entry fee | Venue address |
|---|---|---|---|---|---|---|
| 2022 (136) | — | 126 | 127 | — | — | — |
| 2023 (76) | — | 71 | 54 | 64 | 44 | 44 |
| 2024 (186) | 186 | 186 | 186 | 178 | 97 | 174 |

Blanks are where the source sheet has no such column, not where parsing
failed. The 2022 sheet has four columns total; the 2024 sheet has
twenty-three. Nothing was invented to fill a gap.

The 22 missing 2023 team sizes are rows where the Format column says only
"Coed" or "Same Sex" with no size — the sheet genuinely does not say.
Check-in and first-serve times from 2024 are parked in the event's `notes`
until the schema has columns for them, so the import is lossless even
where the schema is not ready.

## Pipeline

```
python3 scripts/merge-history.py     # 3 sheets + tracker -> data/import/*.csv
npx tsx scripts/prepare-history.ts   # -> data/history.seed.json (geocoded)
python3 scripts/build-prospects.py   # -> data/crm-seed/prospects.csv
npx tsx scripts/seed.ts data/history.seed.json
```

Or `npm run data:history` for the first three, then `npm run db:seed:history`.

Re-running is safe — the second seed run inserted 0 and updated 398.
Coordinates come from the bundled `zipcodes` table, the same source the
Phase 1 pipeline uses: no API key, no network, no rate limit.

## Problems found in the source data

**The organization tracker's State column mixes formats.** Ten rows say
`MO`, six say `Florida`. Truncating to two characters turned "Georgia"
into `GE` and "Tennessee" into `TE`, which left 21 venues unplaceable. Now
mapped by full state name.

**The tracker's Zip Code column holds region words.** Sixteen rows have
`Southeast` where a ZIP belongs. Only five-digit values are now accepted.

**Vocabulary the sheets use that a parser will not guess:** `Trips` for a
3s bracket (24 events), `RevCo` for reverse co-ed (6), `Same Sex` meaning
a men's bracket and a women's bracket side by side (6), and one `Qauds`
typo. All added to the lexicon rather than hand-edited out of the source,
so a re-import stays reproducible.

**City misspellings and nicknames:** `Ashville` → Asheville,
`Charlestown`/`Charlstown` → Charleston, `St. Petesburg` → St. Petersburg,
`Cola` → Columbia, `Fort Walton` → Fort Walton Beach. Also `St.` and `Mt.`
are retried spelled out, because the postal table writes "Saint" and
"Mount" in full.

**One test submission removed.** 2024 row 178: event and organization both
named "Boo", venue "Tom's House" at "1001 STL ST", director contact
`Tom@Tom.com`, submitted 2 Jun 2025. It is excluded by an explicit,
reviewable skip list rather than a heuristic — and excluded *before* the
organizer and venue are recorded, so it left no junk behind.

**One row genuinely unparseable:** 2022 row 93 is a repeated header row
inside the sheet.

### Judgment calls to veto if you disagree

Eight organizations were folded together as duplicate spellings:

- `Chucktown` + `Chucktown Volleyball` → one record, which is why it now
  shows all three seasons and carries the email
- `Players Sport & Social Group` + `… Club` → one record, also now three seasons
- `Angry Dragon` / `Angry Dragons`; `Pelican City Volleyball` / `… Club`;
  `Birmingham Beach Volleyball` / `Birmingham Beach Adult Volleyball`;
  `Sandstorm Beach Volleyball` / `… Club`
- `Players Beach Series #1/#3/#4/#5` → one series, since `#3` names an
  instalment rather than an organization

Deliberately **not** folded: the dozens of `<Something> Beach Volleyball`
outfits. They look similar to a string comparison and are entirely
different businesses. `KCBVA`/`CBVA`, `Setters Cincy`/`Setters City` and
`Altitude`/`Latitude Volleyball` are likewise left separate.

**Six venues could not be placed on a map:** West Dundee IL (×2),
Jeffersontown KY, Elmwood LA — real places the bundled postal table does
not index by name — plus two UT rows where a park name sits in the city
column (`Mt. Logan Park`, `Virgil Gibbons Heritage Park`). Not guessed.
The Google geocoder will finish these once the Maps key is in.

## The player list was NOT merged

The 553-row player database is held separately and deliberately. Those
people gave an email address in a different context; they have not agreed
to an account, and creating accounts nobody asked for is both rude and a
consent problem. CAN-SPAM permits emailing them with a working opt-out,
which is the right use for that list.

## New output: the prospect list

`data/crm-seed/prospects.csv` — 295 organizations, one row each, ranked by
seasons run, then recency, then volume. Deliberately not a score: an
outfit that ran events in three different years is a different prospect
from one that ran nine in a single summer and vanished, and no single
number says that.

Columns: organization, seasons, events_total, years, first/last event,
city, state, latitude, longitude, venues, median team fee, email, phone,
contact person, website, facebook, 2026 schedule acquired, survey sent,
survey responded.

This is the seed for the CRM map, and a call list that is useful now.

### Top of the list

| | Organization | Seasons | Events | Last event | Base | Reachable |
|---|---|---|---|---|---|---|
| 1 | Players Sport & Social Group | 3 | 17 | 22 Jun 2024 | West Dundee, IL | — |
| 2 | Chucktown Volleyball | 3 | 56 | 16 Jun 2024 | Charleston, SC | email, web |
| 3 | Rogue Pineapple Volleyball | 2 | 19 | 26 Oct 2024 | Chattanooga, TN | — |
| 4 | Emerald Coast Volleyball | 2 | 13 | 19 Oct 2024 | Fort Walton Beach, FL | — |
| 5 | VolleyBums | 2 | 8 | 30 Jun 2024 | Columbia, SC | email, web |
| 6 | Pottstown Rumble | 2 | 4 | 23 Jun 2024 | Pottstown, PA | — |
| 7 | G-Vegas | 2 | 8 | 26 May 2024 | Greenville, SC | — |
| 8 | Soda City Classic | 2 | 4 | 19 May 2024 | Columbia, SC | — |

Highest single-season volume: **Chucktown Volleyball** (56 events),
**Nashville Beach** (50), **SSOVA** (34).

### The real constraint

| | Count |
|---|---|
| Organizations | 295 |
| …with any event history | 83 |
| …with 2+ seasons | 14 |
| …with an email | 29 |
| …with a phone | 20 |
| **…reachable by any route at all** | **37** |
| …2026 schedule already acquired | 5 |
| …survey sent | 22 |
| …placeable on a map | 79 |

**258 of 295 organizations have no way to contact them.** That is the
bottleneck, not the event data. The tracker has 256 named organizations
and only 29 email addresses.

Two things follow:

1. The CRM's first job is not pipeline management, it is **contact
   enrichment** — which is exactly what the Google Places lookup is for.
   A Places search on organization name plus city returns phone numbers
   and websites for a large share of these.
2. The 14 two-and-three-season organizations are worth finding contacts
   for by hand today, because recurrence is the strongest buying signal
   in the dataset and there are only fourteen of them.

### A note on names

Four of the fourteen multi-season "organizations" are people —
`Tim Carlson`, `Jacob Smith`, `Ashleigh Moffett`, `Tim`. The source sheet
put a director's name in the Organization column where the organization
had no name. They are still real prospects; they just need the person and
the organization separated when the CRM is built. (`Tim` and
`Tim Carlson`, both Hendersonville TN, are very likely the same person —
not folded, because "very likely" is not good enough to merge records
without asking.)
