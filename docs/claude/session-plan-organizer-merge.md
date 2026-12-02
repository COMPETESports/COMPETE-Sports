# The organizer merge — next session's single item

Decided 4 Nov 2026. **One table for organizations.** The CRM's 1,310
researched prospects and the 310 organizers that events point at become
one set of records, with the private fields kept where the public cannot
read them.

**This is the one piece of work for the session.** It touches the table
every one of the 555 events points at, and a half-migrated identity
table is a bad place to stop. Nothing else gets started until it is
finished — if something new comes up it goes in
`claude/ideas-backlog.md`.

---

## Why B, when B looked risky yesterday

The two tables barely overlap:

| | |
|---|---|
| Prospects | 1,310 |
| Organizers | 310 |
| **Exact name matches** | **30** |
| **Fuzzy matches** | **72** |

So the merge is roughly:

- **~1,238 clean inserts** — a prospect with no organizer counterpart, nothing to collide with
- **30 certain** — exact name match, linked automatically
- **42 judgment calls** — the gap between fuzzy and exact, reviewed by hand

Claude argued against this before checking that number, picturing
hundreds of ambiguous merges. 42 is an afternoon. The datasets hardly
touch because the CRM is researched *facilities and prospects* while
`organizers` came out of *event history* — mostly different
organizations.

---

## The one real engineering problem

`organizers` is **publicly readable** — `for select using (true)`. The
public site reads it to show organizer pages.

The CRM holds phone numbers, named individuals, pipeline status and
private notes about conversations. Those cannot move into a table the
anonymous key can read.

**The fix:** `organizers` stays as the public identity (name, slug,
website, contact email). A new child table, keyed one-to-one on
organizer_id, holds everything private, with no public read policy. The
admin pages — which are behind sign-in — join the two and show
everything. The public site reads only `organizers`.

This is what makes the rest safe, and it is step one.

---

## Check first

**Was migration 016 ever run?** It creates `prospect_contacts` and adds
ZIP and per-platform social handles to `partner_prospects`. Migrations
015, 017, 018 and 019 are confirmed run; 016 is not.

```sql
select to_regclass('public.prospect_contacts') as contacts_table;
```

Null means 016 never ran, and it should be **superseded** by the new
migration rather than run first — no point creating a table only to move
it an hour later.

---

## The order

### 1 · The private table — 45m

New migration. `organizer_private` (or similar), one row per organizer,
no public read policy, holding: category, pipeline status, address, ZIP,
phone, email, website, Instagram, Facebook, TikTok, courts, offerings,
sports and sports_basis, source URL and file, confidence, verified_at,
notes, invite token and timestamps.

Plus `organizer_contacts` for several people per organization — what 016
was going to do, done once in the right place.

**Outcome:** somewhere safe for every CRM field to live.

### 2 · Move the 1,310 — 45m

- Every prospect with an exact name match: link to that organizer, write
  its private row.
- Every prospect with no match: insert a new organizer (no events), write
  its private row.
- Every fuzzy-but-not-exact match: insert as new, and **flag it for
  review** — never auto-merged.
- Repoint `prospect_interactions` (the call log) to organizer_id.

**Outcome:** 1,310 organizations in one table. Nothing deleted —
`partner_prospects` is left in place until the new pages are trusted.

### 3 · Review the 42 — 30m

A screen showing each flagged pair side by side: both names, both
addresses, event counts. Same organization, or not? Merging uses the
tool already built.

**Outcome:** the ambiguous cases settled by the person who knows.

### 4 · Rebuild the Organizers page — 45m

The statistics and filters currently on Outreach, over the merged set:
pipeline status, category, state, has events / no events, duplicates,
and the search already built.

**Outcome:** one list. Searching "Legacy VTC" finds them.

### 5 · Rebuild the organizer profile — 45m

Every CRM field editable, plus the venues and events already there, plus
the call log. A status dropdown — prospect through converted partner —
replacing the separate vocabulary.

**Outcome:** the page Tom described: open an organizer during a call and
change anything.

### 6 · Retire Outreach — 20m

The nav item goes. `/admin/crm` redirects to the organizer page.
`partner_prospects` stays in the database, untouched, until the new
pages have been used in anger — then it is dropped in its own migration.

**Outcome:** one concept, one page, one menu item.

---

## What is explicitly not in this session

- Open play testing — built 4 Nov, untested, waits
- Finishing the venue pins — 12 of 172 done, no rush
- The cleanup page's four lists
- Leagues on the public site
- Anything new

---

## The rule for this one

**Nothing is deleted until the replacement has been used.**
`partner_prospects` survives the migration. If the new pages are wrong,
the old data is still sitting there and the old page still works.
Dropping the table is a separate decision on a separate day.
