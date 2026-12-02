# COMPETE Phase 1 — build status

Last updated: 22 September 2026

## What exists

A working Next.js application covering the full Phase 1 (Discovery MVP)
scope of the 09.2026 SOW. Built, tested and verified against a real
PostgreSQL database loaded with the 156-row Airtable export.

Delivered as `compete-sports.zip` in the conversation of 22 Sept 2026.

### Stack
- Next.js 15 (App Router) + TypeScript + Tailwind
- PostgreSQL via Supabase, queried with postgres.js
- Vercel for hosting / CI-CD / preview (staging)
- Mapbox geocoding, behind a bundled US postal-code table (local-first)

### Phase 1 deliverables covered
- Public tournament browsing with no account
- Location + radius search (10/25/50/100/250 mi)
- Closed filter list: date, surface, format, gender, division, location, radius
- Tournament detail pages with map link and Add to Calendar (.ics)
- Temporary admin-managed tournament entry workflow
- `/health` endpoint for uptime monitoring
- Retro 80s/90s design direction and reusable UI patterns
- 9 end-to-end tests covering the automatable acceptance criteria

## Key architecture decisions
- **Multi-sport from day one.** Sport is a table; surfaces/formats/divisions
  belong to a sport. Pickleball is seeded but inactive. Adding a sport is
  data entry, not a change order.
- **Adult-only enforced in the database** via a CHECK constraint on
  `events.adult_only`. No age groups anywhere in the model.
- **Surface, format and division are all many-to-many** (one event runs
  several at once).
- **Radius search without PostGIS**: bounding box on the coordinate index,
  then true great-circle distance. 1.5 ms on the launch dataset.
- **Filters are a GET form** — shareable URLs, works without JavaScript,
  crawlable.

## Performance baseline (local, full dataset)
- Radius query (50 mi of Chicago): 1.5 ms
- Discovery page, no filters: 34 ms avg
- Discovery page, filtered: 21–23 ms avg
- Detail page: 17 ms avg

## Findings on the launch data — need Tom's decisions
1. **Only 23 of 118 approved events are still in the future.** The export
   covers the 2026 season, which is nearly over. Biggest blocker to a launch
   worth promoting; needs 2027 season data.
2. 38 rows had blank Status → imported as draft, awaiting review.
3. 31 rows have a ZIP column disagreeing with the address ZIP (Chicago
   especially). Import trusts the address and reports each one.
4. All 146 flyer images were expiring Airtable links — deliberately not
   imported. Images need re-hosting to be shown.
5. One event is outside the US (SSOVA Costa Rica) — held as draft.
6. One event runs two surfaces (Mother Lode: beach + grass).
7. 37 events link to volleyballlife.com as their registration page. Linking
   out is fine; republishing their listing data is not — Tom is confirming
   listings with organizers directly.

## Outstanding
- Tom to create GitHub / Supabase / Vercel / Mapbox accounts and deploy
  (step-by-step runbook in DEPLOY.md)
- Tom to approve the Phase 1 requirements doc (`docs/phase-1-requirements.md`)
- 2027 season data to be gathered
