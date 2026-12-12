# COMPETE — Business Plan

**COMPETE SPORTS LLC · Missouri · joincompete.com**
Living document. Started 7 Dec 2026. Owner: Tom Heimrich.

> **How this document works.** This is the master business plan. It lives
> in the project folder on Tom's Mac (`~/Desktop/COMPETE-Sports/BUSINESS-PLAN.md`)
> and is updated together, in the same sessions that build the site,
> so it never drifts from what is actually built and decided.
>
> - **Decisions** go in §11 with the date they were made. A decision is
>   only changed by adding a new dated line that supersedes it; old lines
>   are kept, so the history shows how the thinking moved.
> - **Anything waiting on someone** goes in §13, with an owner and a date.
> - **Numbers** are read from the live site (`/api/stats`), never from
>   memory, and carry the date they were read.
> - The detail lives in the supporting documents listed in §12. This plan
>   summarises them and points to them; it does not copy them.
> - **Claude is not a lawyer or an accountant.** Legal and financial
>   sections are working notes to make those conversations shorter, not
>   advice.

---

## 1 · The business in one page

**What it is.** An event discovery platform for adult recreational sports
in the United States. Volleyball only, for the foreseeable future. Players find tournaments,
leagues and open play in one place instead of across a dozen Facebook
groups. Organizers get their events in front of players.

**The problem.** Adult rec events are promoted on organizers' own websites,
Instagram and Facebook, where they go unseen. 83% of surveyed organizers
named *getting enough teams to register* as their biggest pain.

**Who pays.** Players are the product; organizers are the customer.
Nothing is charged at launch, and pricing is held until after launch and traction (§4).

**What it does not do yet.** COMPETE does not take registrations or
payments. It links out to whatever the organizer already uses. That is a
sequencing choice, not a permanent limit (§6).

**Where it stands (live site, read 11 Dec 2026, 10:30 PM Central):**

| | |
|---|---|
| Upcoming events listed | **138**, in 17 states (drafts waiting, 3 of them for Sat 12 Dec) |
| Events in 2027 | **107** |
| Events, all seasons (incl. 2022–24 archive) | 693 |
| Organizations in the CRM | 1,591 (111 with a listed event) |
| Venues | 221 (72 with an exact map pin) |
| Player accounts | Test accounts only (Tom, Skylar). Skylar's account was closed and she re-registered with the same email, 7 Dec |

**Launch is defined as three things** (decided 31 Oct 2026):

| | Status, 10 Dec |
|---|---|
| 1. 2027 events in the database | 🟡 107 listed — spring/summer still thin; goal: one event in every state |
| 2. joincompete.com pointed at the site | ✅ Live |
| 3. Lawyer review of privacy policy and terms finished | 🔴 Not started — counsel not yet engaged |

Signed organizer partners are explicitly *not* a launch requirement.

---

## 2 · Mission, values and vision

### Mission

*Tom, 8 Dec 2026.*

**COMPETE exists to serve people:**
- **Players** — by making it easier to discover events to take part in.
- **Organizers** — by partnering with them to take the administrative work
  off their plate, so they can focus on running the event and on the
  player experience.

**And to build real community** (Tom, 8 Dec 2026): use digital technology
to create and strengthen *in-person* community — relationships, new
friendships and connections made through what we love doing together.
The app is the doorway; the court is where it happens.

### Core operating values

*Tom, 8 Dec 2026.* COMPETE's operating values are founded in Christian
values.

| Value | What Scripture says | In the workplace |
|---|---|---|
| **Integrity** | "You shall not have two kinds of weights" (Deut. 25:13–16); "Let your yes be yes" (Matt. 5:37) | Honest pricing, honest reporting, keeping commitments |
| **Justice** | "Do justice, love kindness, walk humbly" (Micah 6:8) | Fair pay, fair treatment, no exploiting someone's weaker position |
| **Servant leadership** | "Whoever would be great among you must be your servant" (Mark 10:42–45) | Leaders serve their teams; authority is used for others' good |
| **Excellence and diligence** | "Work heartily, as for the Lord and not for men" (Col. 3:23) | Quality work done faithfully, whether or not anyone is watching |
| **Stewardship** | The parable of the talents (Matt. 25:14–30) | Wise use of money, resources, and people's gifts |
| **Compassion and dignity** | Every person is made in God's image (Gen. 1:27); "Love one another" (John 13:34) | Respect for every employee and customer, and care for people in hard seasons |
| **Humility and rest** | "Walk humbly" (Micah 6:8); the Sabbath (Ex. 20:8–10) | Admitting mistakes, sharing credit, and honoring limits rather than grinding people down |

**The character behind these values** is the Fruit of the Spirit
(Gal. 5:22–23): love, joy, peace, patience, kindness, goodness,
faithfulness, gentleness, and self-control. A company that lives Christian
values should show these traits in how it operates.

**Creating value for stakeholders** — players, organizers, and everyone
COMPETE works with should be better off for it.

**Where the build already reflects them** (so the values stay working
rules, not a poster):
- *Integrity* — honest data: never invent a value a source doesn't state;
  "organizer-reported" is labelled as such; numbers are read from the live
  site, never from memory.
- *Justice* — players are never charged for discovery; minors are
  protected by the database itself, not by a promise.
- *Compassion and dignity* — organizer phone and email stay private unless
  they opt in; closing an account erases the person.
- *Stewardship* — no paid service where a free one does the job (the
  bundled ZIP table instead of Mapbox); nothing charged until there is
  value to charge for.

### Vision

*From `docs/claude/vision.md`, Tom, 18 Nov 2026.*

**The vision:** the largest digital sports media platform for adult
recreational sports, where players discover events, connect with their
community and submit highlights; and organizers promote their events and
get the admin and back-office tools to run them.

**The principle that outranks engagement metrics:** practical use and the
player experience come first. Every message, notification and feed should
be something the player wanted. Tom: *"I am not in the game for money or
status."*

**Features that define the vision:**
- **Community feeds** by city, state and region: an organizer posts once
  and it flows into every community it belongs to.
- **Organizer pages with followers**: players follow an organizer and hear
  when it adds or changes an event. *(Built 7 Dec 2026; notifications
  wait on the SMS provider, §13.)*
- **Top plays**: player-submitted highlights, upvotes only, weekly /
  monthly / yearly winners.

**The goal behind it** (Tom, 21 Oct 2026): *"I don't want to treat this as
my hobby. My objective is for this to realize to a full time job one day
that provides sustainable income."*

---

## 3 · Market and validation

*From `docs/claude/survey-findings.md`. 118 player and 6 organizer
responses, April–May 2026. Stated preferences, so direction matters more
than exact numbers.*

**Players** want the product, but 69% would prefer to pay nothing, and
willingness to pay does not rise with how much they play. The few willing
payers named a median of $10. 35% asked for pickleball by name.

**Organizers** feel exactly the pain COMPETE addresses:

| Biggest pain (top 3) | |
|---|---|
| Getting enough teams to register | 83% |
| Promoting events to reach new players | 67% |
| Communicating with participants | 50% |

4 of 6 already pay a platform such as Volleyball Life ($1–7 per player, or
2.5–3% card fees). Volleyball Life takes roughly **$891 from a single
90-team tournament** (Tom's competitor analysis).

**Their one objection, in three forms:** *prove there are players on it.*
That is the chicken-and-egg problem, and it sets the order: players
first, free; then charge organizers.

**Five of six organizers asked to be the launch partner:**
Fernando Zarate (Bluegrass Blaze, Lexington KY), Grant Harford (Nashville
TN), Jenna Phillips (Volleyball Paradise Club, Tampa FL), Austin Daniel
(VolleyBums, Columbia SC), Payton Litney (VolleyRx, Chicago IL). Whether
each has been contacted is an open item (§13).

Market research on file: `market-map-east-coast.md`,
`research-stl-winter-2026-27-events.md`, `watchlist-2027.md`, and the
weekly 2027 schedule watch (Mondays, claude.ai).

---

## 4 · Customers and revenue

**Settled:** players are the product, organizers are the customer, and
nothing is charged at launch (1 Oct 2026). Any feature that charges players
for basic discovery is wrong. Someone who can't spare $5 is exactly
the person who most needs to find a cheap local event.

**Revenue streams in the vision** (18 Nov 2026), roughly in the order they
could plausibly arrive:

1. **Organizer annual fee** to promote their events.
2. **Registration and payment processing**: a percentage of entry fees,
   once registration happens on COMPETE. The business that could pay a
   salary (`operating-rhythm.md`).
3. **Advertising and regional sponsorship** from partners who fit the
   player base, sold against an audience COMPETE can prove.
4. **One paid player subscription**, highly considered. Features, price and
   billing period not defined.
5. **"Registration opens" announcements** (idea, Tom, 10 Dec 2026). Big
   events publish a date when registration opens (Pottstown Rumble is the
   example). A "Coming soon · registration opens Jan 15" listing, and a
   section of them, lets an organizer promote the event before it can take
   entries and drive sign-ups on day one; players can follow it and be
   told when it opens. A natural paid promotion for organizers. Not built;
   price undecided like everything else. Needs: an "opens on" date on the
   event, a public section, and (later) a notice to followers on the day.

**Honest arithmetic** (`operating-rhythm.md`, 21 Oct): listing fees of
$10–20 a year do not reach a full-time income. 1,000 paying organizers at
$15 is $15,000 a year. Free listings are the right wedge. Revisit the
model at ~500 events and real traffic, not before.

**Pricing is deliberately undecided** (Tom, 7 Dec 2026). No price, tier
or who-pays-what is set until the site has launched and is gaining
traction, so the decision is made from real usage rather than guessed.
The $10 / $15 / $20-a-year figures from 1 Oct are a reference point from
the survey only. (Older documents call them player tiers in one place and
organizer fees in another; neither is a decision.)

---

## 5 · Product: what is built

Live at **www.joincompete.com**. Built by Tom with Claude (the SOW
developer was never engaged; see §11, 31 Oct).

**For players:** search by sport, surface, format, gender, division, date
and distance; a US map by region; event pages with share, add-to-calendar
and save; leagues and open play as well as tournaments; accounts with a
per-sport profile; text-alert consent built and recorded (sending waits on
the SMS provider).

**For organizers (7 Dec 2026):** a public page for every organization with
an event (Follow, Share, Website, upcoming events, venues, track record);
a claim process (request → COMPETE calls a number it found independently
→ 6-character code → *Verified*); an organizer home with followers, saves,
upcoming and in-review counts, venues via Google Maps and page settings;
event submission fixed to their organization. *Trusted* organizers publish
instantly, with every publish logged.

**For staff:** event entry with a flyer reader; a review queue for public
submissions and claims; an organizer CRM (contacts, pipeline, venues,
event history, merge); venue tools; player admin; an age-and-consent
compliance queue.

**Stack and running cost:** Next.js on Vercel, Postgres on Supabase, both on
free tiers. Running cost is likely under $30/month (§9).

Build history in detail: the build-progress page (claude.ai) and the git
log.

---

## 6 · Roadmap

*Decided 31 Oct 2026 (`decisions-locked.md`). The SOW's phase order is
kept only because the order is sound.*

**Now: discovery excellence, free**
1. Discovery ✅
2. Accounts ✅
3. Event submission tools (staff) ✅
4. League discovery ✅
5. Organizer self-publishing 🟡 *claims, pages and submission built 7 Dec;
   editing their own live events is next*

**Later, once discovery has proven itself**
6. Registration and payment processing (keep the player on COMPETE)
7. Pool play and bracket creation *(tournament engine pieces started 19 Nov)*
8. Live scorekeeping
9. League operations: scheduling, standings, forfeits
10. Gamification and subscriptions

**Sport scope: volleyball only** (confirmed 7 Dec 2026). COMPETE launches
with volleyball and grows focused on volleyball for the foreseeable
future. The next sport is not chosen in advance. It will be the one
the data supports. Players can tick other sports on their profile, and
Admin → Demand counts them; that is the data.

---

## 7 · Go to market

*From `docs/claude/go-to-market.md`, 17 Oct 2026.*

**The rule everything answers to: inventory → audience → spend.** A player
who searches their city and finds nothing does not come back, so money and
goodwill are not spent sending people to an empty site.

| Channel | State | Gated on |
|---|---|---|
| Facebook / Instagram communities: ask for corrections, not lists | Active | Nothing |
| Meta Pixel | Approved 17 Oct; privacy policy revised for it | — |
| Hand-written outreach email to organizers | Do now | Mailbox on the domain ✅ |
| Automated CRM outreach | After the first ~30 | Email authentication and warming |
| Paid Meta ads | Spring 2027 | 2027 inventory |
| Public launch | Pending | 2027 inventory + lawyer review |

**The one number until launch** (21 Oct): *2027 events in the database.*
Secondary: organizers contacted.

---

## 8 · Company, legal and compliance

**Entity.** COMPETE SPORTS LLC, registered in Missouri. Missouri law
governs the site's terms. Set in the code 6 Oct 2026 (`src/lib/legal.ts`).

**Company formalities** (`business-operations.md`):

| Item | Status |
|---|---|
| EIN | SS-4 faxed (ref 101), set for 30 Nov. **Confirm it arrived** |
| Business bank account (Together Credit Union) | Waits on the EIN |
| Operating agreement | Draft on claude.ai. Missouri requires one. Was due 23 Nov |
| Moving billing (Google, Workspace, Squarespace, Anthropic) to the business | Waits on the account |
| Reimbursing past personal spend | Ask an accountant how far back |

**Legal documents.** Privacy policy and terms of use were drafted
14 Oct 2026, revised 17 Oct (Meta Pixel), and are live. **Neither has been
reviewed by a lawyer.** That review is the one launch blocker that runs on
someone else's clock.
- Morgan declined, 30 Oct (consumer privacy is outside her practice).
- Pete (Polsinelli) sent a fee schedule, 26 Nov; no meeting yet.
- In parallel: BAMSL referral service (St. Louis), law school clinics.

**Compliance built into the product:**
- **Minors.** 13+ account floor, which keeps COMPETE outside COPPA. A
  database constraint stops an under-18 profile holding a phone number.
  An append-only audit of age changes, with a staff review queue.
- **Texts (TCPA).** Every consent is recorded with the exact wording shown,
  time and IP, append-only. Consent records are kept 4 years.
- **Accounts.** Deleting an account erases it. Where consent or age records
  must be kept, the account is closed instead: personal details erased,
  email released, only the legal records retained (7 Dec 2026).
- **Organizer contact details** are private (CRM) unless the organizer
  chooses to show them. No ratings, reviews or public comments.

**Items prepared for the lawyer:** `legal-review-package.md` (12 Oct, with
section E added 7 Dec on what outlives a deleted account, including a
drafted privacy §7), `legal-review-addendum-meta-pixel.md` (17 Oct), and
the "Legal scope for Polsinelli" page on claude.ai.

---

## 9 · Finances

*From `business-operations.md`, 4 Nov 2026. Figures marked ? need checking
against the bill.*

**Running cost today: likely under $30/month.** The thing to fix is the
structure (business account, billing), not the spend.

| Now | Cost |
|---|---|
| Google Cloud (Maps, Places) | $300 trial credit, **expires ~early Jan 2027** |
| Google Workspace (tommy@, hello@) | ~$7–14/user/month ? |
| Squarespace (domain) | ~$20–25/year ? |
| Anthropic API (flyer reader) | a few $ a year |
| Vercel, Supabase, Figma | $0 (free tiers) |

**Coming:** business bank account ($0–15/mo), operating agreement
($0–400), lawyer review ($0–1,500), Google Cloud after the credit, Supabase
Pro (~$25/mo) and Vercel Pro (~$20/mo) when outgrown, **an SMS provider,
the one cost that grows with users**, and accounting software.

**Not yet on anyone's list:** general liability insurance (once COMPETE is
involved in events, not just listing them), a trademark on the name, and
payment processing fees once registration comes in-house.

**Revenue today: $0, by design.**

---

## 10 · How the work runs

*From `operating-rhythm.md`, 21 Oct 2026, and CLAUDE.md.*

- **Daily, weeknights, ~45 min:** event entry and organizer outreach.
- **Weekly:** Monday, read the 2027 schedule-watch report. One build
  session of 60–90 minutes. Sunday, close the week.
- **Monthly, first Sunday, ~45 min:** review.
- **Every Claude session:** a QA check at the start and end, dated tasks
  kept in step with tommy@joincompete.com's Google Calendar, and an
  end-of-day calendar note.
- **This plan** is updated at the end of any session that makes a
  decision, finishes an item in §13, or changes a number in §1.

---

## 11 · Decision log

Dated, newest last. A later line can supersede an earlier one; both stay.

| Date | Decision | Source |
|---|---|---|
| 1 Oct 2026 | Players are the product, organizers the customer. Nothing charged at launch | survey-findings |
| 1 Oct 2026 | Tiers repriced to $10 / $15 / $20 a year (was $20 lifetime and $3–5/month) | survey-findings |
| 2 Oct 2026 | COMPETE does not process registrations or payments at launch; links out | decisions-locked |
| 2 Oct 2026 | Cut: ratings and reviews, player rankings, player "Upgrade to Premium", date of birth, emergency contact, direct-message inbox | decisions-locked |
| 2 Oct 2026 | "What's filling up" approved only as organizer-reported, dated counts | decisions-locked |
| 2 Oct 2026 | No paid geocoding (Mapbox removed); bundled US postal table instead | CLAUDE.md |
| 6 Oct 2026 | Entity COMPETE SPORTS LLC; Missouri governing law | legal-counsel-search |
| 14 Oct 2026 | Privacy policy and terms drafted from what the software does, not a template | go-to-market |
| 17 Oct 2026 | Go-to-market order: inventory → audience → spend. Paid ads wait for spring 2027 | go-to-market |
| 17 Oct 2026 | Meta Pixel approved; privacy policy revised for it | go-to-market |
| 21 Oct 2026 | The one number until launch: 2027 events in the database | operating-rhythm |
| 30 Oct 2026 | Division C reinstated as a real tier | decisions-locked |
| 31 Oct 2026 | The SOW is not a contract; Tom builds COMPETE himself | decisions-locked |
| 31 Oct 2026 | Discovery first and free; registrations later, to keep players on COMPETE | decisions-locked |
| 31 Oct 2026 | League discovery moves up beside tournaments | decisions-locked |
| 31 Oct 2026 | Launch = 2027 events + domain live + lawyer review. Partners not required | decisions-locked |
| 31 Oct 2026 | Volleyball only at launch; pickleball paused | decisions-locked |
| 10 Nov 2026 | The US map may colour by Census region (the only exception to surface colours) | CLAUDE.md |
| 18 Nov 2026 | Vision and four revenue streams set (organizer fee, advertising, processing fees, maybe one player subscription) | vision |
| 19 Nov 2026 | Security and data-protection review is the top technical priority | CLAUDE.md |
| 1 Dec 2026 | Build moves to Claude Code; project docs live in the repo | CLAUDE.md |
| 7 Dec 2026 | Organizer pages: claims verified by a phone call to a number COMPETE finds itself, then a one-time 6-character code | this session |
| 7 Dec 2026 | Verified managers' events are reviewed; Trusted organizers publish instantly, every publish logged | this session |
| 7 Dec 2026 | Follow is a must-have: it notifies players and shows organizers COMPETE's impact | this session |
| 7 Dec 2026 | Organizer email and phone stay off public pages unless the organizer opts in. No public comments; in-app messaging later | this session |
| 7 Dec 2026 | Notifications by text before email. SMS waits until the business account exists; trial internally until then | this session |
| 7 Dec 2026 | Claim call notes are logged to the organization's CRM notes | this session |
| 7 Dec 2026 | A claim requires email, cell phone and role. The claimant joins the organization's contacts when approved | this session |
| 7 Dec 2026 | Claim history is kept permanently, including after the account is deleted | this session |
| 7 Dec 2026 | Closing an account erases the person and frees the email; only legal records stay | this session |
| 7 Dec 2026 | Every database migration starts with a 5-second lock limit, after one froze the site for ~10 minutes | this session |
| 7 Dec 2026 | This business plan becomes the living master, kept in the project folder | this session |
| 7 Dec 2026 | **Pricing undecided until after launch and traction.** Supersedes treating the 1 Oct $10/$15/$20 tiers as a plan | Tom |
| 7 Dec 2026 | **Volleyball only** at launch and for the foreseeable future. The next sport is chosen from data, not in advance. Pickleball is no longer "next" | Tom |
| 7 Dec 2026 | The plan starts here; no earlier business plan is merged in | Tom |
| 7 Dec 2026 | Player and organizer emails are branded: the COMPETE logo, one look, a plain-text copy always sent with them | Tom |
| 7 Dec 2026 | Password fields get a Show / Hide button; profile choices stack in one column on desktop and phone | Tom |
| 8 Dec 2026 | **Mission** set: serve players by making events easier to discover, and serve organizers by taking the admin work off their plate so they can focus on the event and the player experience | Tom |
| 8 Dec 2026 | Mission adds the goal of using digital technology to create in-person community: relationships, friendships and connections through playing together | Tom |
| 8 Dec 2026 | **Core operating values founded in Christian values** (seven values, the Fruit of the Spirit, creating value for stakeholders), §2 | Tom |
| 8 Dec 2026 | **One event per day.** Weekends and festivals are listed one event per day, because each day has its own offerings and players register by day (settles the Waupaca question from 28 Oct). The event series umbrella groups them | Tom |
| 8 Dec 2026 | No published registration date on a weekend event → default to the Thursday before, shown to players as "suggested — check with the organizer" | Tom |
| 8 Dec 2026 | College club tournaments (SSOVA College Club Nationals) are not listed for now: restricted to college club teams | Tom |
| 8 Dec 2026 | **"Other" sub-formats**: a searchable list for formats that aren't common but recur at major events (gender-blind, age brackets, King & Queen of the Court…); staff can add new ones (038) | Tom |
| 8 Dec 2026 | **Price schedules**: organizers set earlier prices (early bird, price increase 1…) with "if registered by" dates; the price players see changes by itself when a date passes (038) | Tom |
| 8 Dec 2026 | One organizer profile per organization: the duplicate SSOVA record merged into the main one (144 events) | Tom |
| 8 Dec 2026 | Waupaca Boatride 2027 entered now from the 2026 pattern rather than waiting for spring registration; fees left blank until published | Tom |
| 9 Dec 2026 | Organizer skill levels map to divisions by default: Recreational → B, Intermediate → A | Tom |
| 9 Dec 2026 | Events already under way are still entered: they become history on the organizer's profile, which shows prospective partners that COMPETE already holds their data | Tom |
| 9 Dec 2026 | **One sub-format search** replaces the common chips + "Other" box: surface, gender, format and division cover the basics; every other sub-format is found by search and the list keeps growing (first new one: High-Low Nets, for MSOE's Friday coed quads) | Tom |
| 9 Dec 2026 | Event cards in the same off-white as the title, organizer bottom right, no divider beside the price, league shape and date range on separate lines. Organizer notes shown as a list. Map counts white and centred, small north-east states labelled from the Atlantic | Tom |
| 10 Dec 2026 | **Payouts and prizes are separate** (039): cash payouts per bracket with the pool and its split by place (e.g. $1,000 pot: Men's Open $600 = 1st $400 / 2nd $200; Women's Open $400 = 1st $300 / 2nd $100), total pot added up; non-cash prizes as descriptions per bracket. The old text box stays as "Payout notes" | Tom |
| 10 Dec 2026 | Staff can change many events' status at once (tick boxes on Admin → Events). Price schedules always show cents so the column lines up | Tom |
| 10 Dec 2026 | **Age groups are divisions** (040): Masters (55+) and Age 40+–65+ chosen from an "Age divisions" dropdown, no longer sub-formats. Price schedule renamed "Entry fee schedule". Payout form gets a Total pot that counts down as brackets are assigned (a calculator; players see the assigned total) | Tom |
| 10 Dec 2026 | Long organizer schedules: next 3 events as cards, then month by month (collapsed, first month open) as one-line rows; gender chips when an organizer runs several. Month, not season. Footer: COMPETE SPORTS, "Discover your next competition" | Tom |
| 10 Dec 2026 | Public organizer page shows their **digital footprint** (website, Facebook, Instagram, TikTok, email) instead of venues. Socials are public by nature and show from staff research; an email shows only when staff or the organizer choose to (041) | Tom |
| 10 Dec 2026 | Revenue idea recorded: **"Registration opens" announcements** — a future-event listing and section that promotes an event before registration opens (e.g. Pottstown Rumble). §4 item 5; not built, no price | Tom |
| 11 Dec 2026 | Organizer pipeline becomes a real CRM (Salesforce/HubSpot/Pipedrive pattern): each touch point saved on its own with date and time, next actions with calendar links, a Claude-drafted summary of interest in listing and partnering (042) | Tom |
| 11 Dec 2026 | EIN: online, fax and phone all failed; SS-4 goes by mail. Business bank account waits on it (moved to 18 Jan) | Tom |
| 8 Dec 2026 | Drafts are approved only after Tom's own review and feedback (not approved on 8 Dec) | Tom |

---

## 12 · Packages and documents built

All in `docs/claude/` unless noted.

| Document | What it is | Date | State |
|---|---|---|---|
| `survey-findings.md` | Player and organizer survey results; pricing revision | 1 Oct 2026 | Final |
| `decisions-locked.md` | Closed product decisions and the roadmap | 2 Oct, updated 31 Oct | Living |
| `legal-review-package.md` | Privacy policy and terms with review notes for counsel | 12 Oct; §E added 7 Dec | **Ready to send** |
| `legal-review-addendum-meta-pixel.md` | Meta Pixel addendum for counsel | 17 Oct 2026 | Ready to send |
| `go-to-market.md` | Channels, order, what gates what | 17 Oct 2026 | Needs a refresh |
| `operating-rhythm.md` | Daily / weekly / monthly schedule; the one number | 21 Oct 2026 | Living |
| `legal-counsel-search.md` | Finding a lawyer: routes, costs, what to send | 31 Oct, updated 26 Nov | Open |
| `business-operations.md` | Expenses, accounts, LLC vocabulary, to-do | 4 Nov 2026 | Living |
| `vision.md` | The end vision and revenue streams | 18 Nov 2026 | Living |
| `market-map-east-coast.md`, `outreach-queue.md`, `partner-crm-concept.md` | Market and outreach | Oct–Nov 2026 | Working |
| `tournament-engine-spec.md`, `sports-and-player-profile-spec.md` | Product specs for later phases | Nov 2026 | Working |
| `open-questions.md` | Six CRM and organizer questions waiting on Tom | Nov 2026 | Open |
| Build progress page | Session reports, dated tasks (claude.ai) | ongoing | Living |
| Operating agreement draft | claude.ai artifact K1AMUUcPzSfJ1GxvMgwWKK | Nov 2026 | Draft, unsigned |
| Legal scope for Polsinelli | claude.ai artifact QMubBj7D67tDHhhtenv51c | Nov 2026 | Ready |
| Privacy and terms (21 Oct text) | claude.ai artifact 4aYLLBzdNwbpEDK4MdxSud | 21 Oct 2026 | Live on site, unreviewed |
| SOW PDF | `docs/project-files/` | Sep 2026 | Roadmap only; not a contract |

---

## 13 · Outstanding items for review

Owner: **T** = Tom, **C** = with Claude. Dates are targets; anything past
its date is moved, with a "moved from" note, rather than left stale.

### Launch blockers

| # | Item | Owner | Target | Status |
|---|---|---|---|---|
| L1 | Engage a lawyer for privacy policy and terms (Pete / Polsinelli, BAMSL, clinic) | T | Dec 2026 | 🔴 Fee schedule in hand; no meeting |
| L2 | Send the legal package, including §E and the drafted privacy §7 | T | when L1 is engaged | Ready |
| L3 | 2027 events: enter the confirmed ones in `events-to-enter.md` and keep adding | T + C | ongoing | 🟡 28 in 2027 |

### Company

| # | Item | Owner | Target | Status |
|---|---|---|---|---|
| B1 | Confirm the EIN arrived (SS-4 ref 101) | T | now | ? |
| B2 | Open the business account (Together Credit Union) | T | after B1 | Waiting |
| B3 | Adopt and sign the operating agreement (Missouri requires one) | T | was 23 Nov | ? |
| B4 | Move billing to the business card; reimburse past spend with receipts | T | after B2 | Waiting |
| B5 | Google Cloud budget alert before the trial credit ends | T | before early Jan | Open |
| B6 | SMS provider and carrier registration (A2P 10DLC) | T + C | after B2 | Waiting |
| B7 | Note the Missouri LLC annual registration month | T | — | Open |

### Decisions needed from Tom

| # | Question | Raised |
|---|---|---|
| D1 | Pricing: what is charged, to whom, how much. **Held until after launch and traction** (Tom, 7 Dec) | 7 Dec 2026 |
| ~~D2~~ | ~~Pickleball at launch?~~ **Decided 7 Dec: volleyball only** (§11) | 7 Dec 2026 |
| D7 | Which sport comes after volleyball, when the demand data supports one | 7 Dec 2026 |
| D3 | Player subscription: features, price, monthly or annual | 18 Nov 2026 |
| D4 | How a city-level community feed is defined | 18 Nov 2026 |
| D5 | The six CRM and organizer questions in `open-questions.md` | Nov 2026 |
| D6 | Organizer claim roles: are Owner / director, Tournament director and Staff enough? | 7 Dec 2026 |

### Outreach and partners

| # | Item | Owner | Status |
|---|---|---|---|
| P1 | Contact the five survey organizers who asked to be launch partners | T | ? (responses are from April–May) |
| P2 | Calls to Flannagan's and Players Sport & Social | T | Open |

### Technical, with business impact

| # | Item | Owner | Status |
|---|---|---|---|
| T1 | Security and data-protection review (sign-up abuse, admin sign-in, secrets, database password rotation, backups) | C | 🔴 Top priority, not started |
| T2 | Organizers edit their own live events | C | Next |
| T3 | Page views and registration clicks for organizers | C | Not built |
| T4 | Follow notifications | C | Waits on B6 |
| T5 | Delete the 5 empty placeholder venues | T + C | Approved 1 Dec |
| ~~T6~~ | ~~Run migration 034~~ **Done 7 Dec** | T | ✅ |
| ~~T7~~ | ~~Run migration 035~~ **Done 7 Dec** (Volleyball live; 21 sports coming soon) | T | ✅ |
| T8 | Re-send a test claim and approve it: check the claimant lands in Contacts | T + C | Open |
| T9 | Check the email preview page (Admin → /admin/email-preview) and a real confirm email | T | Open |
| T10 | Event series umbrella: group per-day events under one name (Waupaca Boatride 2027; SSOVA's ~70 days) | C | Built and pushed 8 Dec (036) |
| T11 | Price schedules and "Other" sub-formats: run 038, then `scripts/one-off/after-038.mjs` loads SSOVA's early-bird prices | T + C | ✅ Done 8 Dec: 037 + 038 run, 63 SSOVA schedules, Pottstown deadlines |
| T12 | Review and approve the 132 drafted events (SSOVA 73, Hyden 4, Pottstown 4, Waupaca 8, CCA 24, Springfield 3, LXC 8, Williamson 3, AZ Region 1 — Dec 13, Chucktown 2 — Dec 12–13, Snowbird Masters 2). Hyden's Dec 12 event and Springfield's leagues both close Fri Dec 11 | T | Open — Tom reviewing |
| T14 | Review the ideas from SpikePunk (competitor, reviewed 9 Dec) in `docs/claude/competitors.md`: visible "not confirmed by the organizer" source label + Report-a-problem link, search content (guides, scene pages), brand voice, "I'm going" count, browse-by-state list. Decide which to build | T + C | Open |
| T15 | Run migration 039 (payouts and prizes) in the Supabase SQL Editor | T | ✅ Done 10 Dec |
| T16 | Run migration 040 (age divisions) | T | ✅ Done 10 Dec |
| T17 | Run migration 041 (public footprint: staff email toggle, TikTok for claimed organizers) | T | ✅ Done 10 Dec |
| T18 | Run migration 042 (CRM: touch points, next actions, summary) | T | ✅ Done 11 Dec |
| T13 | Waupaca has two organizer records ("Waupaca Boatride", "Waupaca Boatride Volleyball Tournament"): merge? | T | Open |

### For the lawyer, when engaged

From `legal-review-package.md`: DMCA agent and takedown process (the
largest gap, since organizers upload flyers); minors and contract capacity;
dispute resolution; standard clauses; server-log retention; state privacy
request mechanics; SMS terms in the terms of use; what outlives a deleted
account (§E). Also: highlights (user video) before that feature is built.

---

## 14 · Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Empty spring/summer inventory | A player who finds nothing doesn't return | The one number; weekly schedule watch; organizer submissions |
| Chicken and egg | Organizers won't pay until players are there | Free for players for longer; free listings as the wedge |
| Revenue ceiling of listing fees | Fees alone don't make a salary | Registration and payments later; sponsorship |
| Unreviewed legal terms | Personal data collected under unreviewed terms | L1 is a launch blocker |
| Fake organizer claims | Someone hijacks an organization's page | Independent call plus single-use code; every step logged |
| Single person, part-time | Everything depends on Tom's hours | Operating rhythm; Claude sessions; scheduled tasks |
| Free-tier limits | The database pauses after a week idle; traffic limits | Budget for Supabase / Vercel Pro (§9) |

---

## 15 · Change log

| Date | Change |
|---|---|
| 7 Dec 2026 | Created from the project documents, the 7 Dec decisions and live numbers |
| 7 Dec 2026 | D1 held until after launch; D2 decided (volleyball only); no earlier plan to merge |
| 7 Dec 2026 | End of session: T6/T7 closed, T8/T9 added, branded emails and Show/Hide logged, §1 numbers re-read |
| 8 Dec 2026 | §2 becomes Mission, values and vision: the mission and core operating values added |
| 8 Dec 2026 | One-event-per-day rule logged; T10 (event series) added |
| 8 Dec 2026 | Events entered (81 drafts); SSOVA records merged; "Other" sub-formats and price schedules decided and built (038); T11, T12 added |
| 8 Dec 2026 | End of session: T11 closed; Waupaca entered (8 drafts), T12 widened to 89, T13 added; edit-page hang fixed (pool 20) |
| 10 Dec 2026 | Competitor note added (SpikePunk, `docs/claude/competitors.md`); T14 added. Payouts/prizes split (039 written, not yet run), bulk status change, card and price-schedule fixes |
| 10 Dec 2026 | 039, 040, 041 run. Age divisions, payouts Total pot, organizer schedules by month, digital footprint on organizer pages. Map fill: +8 drafts (CO, VA, IA, UT new). Rules: organizer skill words → divisions; general emails shown publicly. Revenue idea 5 ("Registration opens"). §1 numbers re-read |
| 11 Dec 2026 | Pipeline CRM built and 042 run (T18 closed); EIN by mail, bank to 18 Jan; §1 numbers re-read; Fri 11 tasks moved to Sat 12 / Mon 14 |
