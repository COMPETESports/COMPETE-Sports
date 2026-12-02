# Sign-up and the player profile — spec

First written 15 Nov 2026; rewritten 19 Nov after Tom's decisions.

**Built and live 19 Nov:**
- Sports grouped Live / Next / Coming soon (migration 025, 20 coming-soon
  sports).
- A section per live sport; gender hides the other gender's formats.
- Retired options hidden; Admin → Demand.
- ZIP required at sign-up; one age confirmation; Admin → Players.

**Built 19 Nov late, to commit (migration 026):**
- Sign-up bot protection: honeypot, minimum fill time, random-name
  check, 3 sign-ups per address per hour.
- Admin player tools: edit with permission note, email change with
  re-confirmation, resend or mark confirmed, delete or close, bulk
  delete of suspected bots, and a log of every staff change.

**Not built:** everything under "Next build" below.

---

## Decisions (Tom, 19 Nov)

| Question | Decision |
|---|---|
| Minimum age | **13+ stays.** Many organizers run junior events; that is an inevitable addition |
| Age questions at sign-up | The age range only, lowest option **13–17**, plus **one confirmation tick**: "I confirm I am 13 or older and the age range above is mine" (built) |
| ZIP | **Required at sign-up** (built). It drives the Local list and targeted event news |
| Profile layout | **Three short pages**, one section each (see below) |
| Volleyball level | **Per surface.** A player chooses which surfaces they play and the divisions they play on each. Tom plays Open at most tournaments, but not at Waupaca Boatride |
| Looking for a partner / team | **Yes, per sport.** Players must be able to register as a free agent to any event; organizers match free agents by level and positions played |
| Public profiles | **No player followings.** Only organizers have followers. COMPETE is not Instagram. Top Plays entries can tag the player's own IG / TikTok handle |
| Pickleball questions | **Confirmed as proposed** (below) |
| Pickleball ratings | **Singles and doubles separately,** each optional |
| Communication preferences | **What, how and how often** (below) — confirmed |
| Staff editing accounts | Staff can edit any account **with the player's permission**, recorded with each change |
| Real-world test | Tom asks 5–10 players to sign up on their phones, unaided, and report where they stuck. He watches the results in Admin → Players |

---

## Next build: three short pages

Sign-up stays one screen: name, email, password, ZIP, age range, two
ticks. Then three pages, each one section, each with **Save and continue**
and **Skip for now**. The same sections stay editable later on the
profile page.

**1 · Where you play**
- Home ZIP (pre-filled from sign-up)
- How far you'll drive

**2 · What you play**
- Sports: Live / Next / Coming soon
- A section per ticked sport (below)

**3 · How to reach you**
- Mobile number and the text consents
- Communication preferences (below)
- Done → homepage, now showing their Local list

### Volleyball section
- **Per surface** (Beach, Grass, Turf, Indoor):
  - Do you play it?
  - Your divisions on it: several allowed, e.g. Open and AA on beach,
    B indoors.
- **Formats:** grouped Men's / Women's / Co-ed / Reverse co-ed, filtered
  by gender (built).
- **Positions** (for free-agent matching):
  - Indoor: setter, outside, middle, opposite, libero / DS.
  - Beach and grass: blocker, defender, either.
- **Free agent:** "Looking for a partner or team" toggle.

### Pickleball section (confirmed 19 Nov)
- **Ratings:** singles and doubles, each optional. For each, either:
  - a **DUPR** number (2.000–8.000), or
  - a **self-rating** on the USA Pickleball ladder, labelled like
    volleyball's divisions ([SportsEdTV][usap]):
    - 2.0 New
    - 2.5 Beginner
    - 3.0 Advanced beginner
    - 3.5 Intermediate
    - 4.0 Advanced intermediate
    - 4.5 Advanced
    - 5.0 Expert
    - 5.5+ Expert pro
- **Most players are in the middle.** Recreational players are mostly
  3.0–4.0 ([Pickleheads][ph]). DUPR's data puts 29% of rated doubles
  players at 3.0–3.49 and only 5% at 4.5 or higher ([The Dink][dink]).
- **Self-ratings run high,** so the descriptions are shown beside each
  level.
- **Self-rating and DUPR are different things.** A self-rating is a
  checklist of what you can do. DUPR is calculated from match results
  ([SportsEdTV][usap]).
- **Events are usually offered** at 3.0, 3.5, 4.0, 4.5 and 5.0+
  ([pickleball.com][pbc]).
- **Formats:** singles; doubles (men's or women's); mixed doubles.
  Filtered by gender, like volleyball.
- **Where:** indoor, outdoor.
- **Ways you like to play:** open play / drop-in, paddle stack
  (rotation), round robins, ladders, leagues, tournaments, clinics,
  socials ([Selkirk][selkirk]).
- **Free agent:** "Looking for a partner" toggle.

### Communication preferences (page 3, confirmed 19 Nov)
From the vision: curated, never spam.
- **What:**
  - New events near me that match my profile.
  - Organizers I follow.
  - Deadlines for events I saved.
  - Free-agent matches.
- **How:** text now; app push when there is an app. Organizer messages
  are push and text, not email (Tom, 18 Nov).
- **How often:** as it happens, or a weekly roundup.

## Data changes the next build needs (migration 027)
(026 is the staff account log.)
- `athlete_surface_divisions` (account, surface, division). Replaces the
  flat divisions list for volleyball.
- `athlete_sport_profile`, one row per account and sport:
  - free_agent
  - positions
  - DUPR doubles and singles
  - self-ratings for doubles and singles
  - ways to play
- `athlete_notification_prefs`: kinds, channel, frequency.

## Sources
[usap]: https://sportsedtv.com/blog/pickleball-skill-levels-explained-2-0-to-5-5-the-reference-guide-players-and-clubs-should-use
[ph]: https://www.pickleheads.com/guides/what-is-a-good-dupr-rating
[dink]: https://www.thedinkpickleball.com/dupr-rating-percentiles-where-does-your-rating-rank/
[pbc]: https://pickleball.com/docs/en/article/pickleball-skill-levels-ratings-guide-from-20-to-50-explained
[selkirk]: https://labs.selkirk.com/blogs/pickleball-education/do-i-have-to-play-with-everyone-at-pickleball-open-play-and-other-open-play-etiquette-tips
