# The 4-hour plan — next session

Written 3 Nov after a 3-hour session that finished two things and left
three half-open. This plan is deliberately narrow: **four items, in order,
and nothing else gets started.** If something new comes up it goes in
`claude/ideas-backlog.md` and waits.

The ordering follows Tom's own argument, which was right: **Google Maps
first, because venue accuracy is what the CRM's health depends on.**

---

## Before the clock starts — you, 40 minutes

**Google Cloud keys.** Full steps are in `claude/sunday-setup.md`, Part B.
The short version:

1. console.cloud.google.com → select the project the CRM key already uses
2. Confirm billing is on
3. APIs & Services → Library → enable **Maps JavaScript API** and **Places API (New)**
4. Credentials → Create credentials → API key → name it `compete-browser-maps`
5. **Application restrictions → Websites**, add all four:
   - `http://localhost:3000/*`
   - `https://compete-sports-ashen.vercel.app/*`
   - `https://joincompete.com/*`
   - `https://www.joincompete.com/*`
6. **API restrictions → Restrict key** → Maps JavaScript API + Places API only
7. Add to `.env.local`: `NEXT_PUBLIC_GOOGLE_MAPS_KEY=AIza...`
8. Restart `npm run dev`

**This is a different key from the CRM one.** That one is server-locked.
This one runs in the browser where anyone can read it, so it needs website
restrictions instead. Two jobs, two keys.

**Do not skip step 5 or 6.** Those restrictions are the only thing
standing between a readable key and someone else's bill.

While you do this I write the parts that don't need the key, so the clock
is not wasted.

---

## 1 · Places autocomplete — 1h 50m

**What gets built:** the venue section of the submission form gets address
autocomplete. Type "Tsunami" and Google offers real places with real
addresses. Pick one and the name, street, city, state and ZIP all fill —
and so do the exact coordinates, straight from Google.

**Why it matters more than it looks:** right now **0 of 165 venues have an
exact pin.** Every one is placed from a ZIP code or a city name. Radius
search works, but every marker on your map is in the wrong place, and
"5 miles from me" is being answered from the middle of a postal district.

**Outcome you can see:** add a venue, then check it in Supabase —
`geo_precision` reads `exact` instead of `postal` for the first time.

**What you do while I build:** merge duplicates at `/admin/organizers` and
`/admin/venues`. Independent of my work, and it is the pass you have to do
anyway.

---

## 2 · Backfill the existing 165 venues — 45m

**What gets built:** an admin page that walks the venues you already have,
looks each one up against Google, and upgrades its pin from `postal` to
`exact` — one at a time, with you confirming each match, because an
automatic pass would silently put a gym on the wrong street.

**Why one at a time:** a wrong exact pin is worse than an honest
approximate one. An approximate pin says "roughly here." A wrong exact pin
says "precisely here" and is lying.

**Outcome:** the venues you care about most — the ones attached to 2026
and 2027 events — sit on real buildings. The long tail of 2022 venues can
wait; they are history, not discovery.

---

## 3 · One Organizers section — 45m

**What gets built:** `/admin/crm` and `/admin/organizers` stop being two
lists of the same idea. One section, one profile per organizer, carrying:

- A **status dropdown** — prospect / contacted / in conversation /
  converted partner — replacing the separate "partner" vocabulary
- Their **venues**, with addresses, from their events
- Their **events**, grouped by venue
- **Contacts** and **social handles** (migration 016, already written and
  waiting to be run)

**Why:** two pages for one concept is most of what made yesterday feel
messy. There is one thing — an organizer — and it has a status.

**Outcome:** click an organizer, see everything about them on one page,
during the call.

---

## 4 · Commit, push, progress page — 20m

**Outcome:** everything on GitHub, the build-progress page updated with
what landed, and a clean tree. Nothing left half-finished on your laptop.

---

## If we run late

**Item 3 is what gets dropped**, not shortened. A half-built organizer
page is worse than the two separate pages that work today.

Items 1 and 2 together are the real goal: **venue data you can trust.**

---

## Not in this session

Going in the backlog, not the plan:

- Linking the 1,310 CRM rows to organizer records
- The open play branch of the submission form
- Leagues visible on the public site
- The 46 events with no venue and 12 with no organizer
- Deadline-after-start-date validation
- Refreshing the dictionary again

All real. None of them today.
