# COMPETE dictionary

Look-up reference for terms that come up while building COMPETE. Written
for Tom, 10 Oct 2026. **Refreshed 9 Nov 2026** — a business and legal
section, plus migration and Google Cloud entries brought up to date.
**15 Nov 2026** — a new section for domains, DNS and email, the AI-cost
terms, and dated series. **18 Nov 2026** — the IRS and EIN terms, nightly
jobs, sorting, the merged venue search. **19 Nov 2026** — new sections for
tournaments and for players and account safety (bots, free agents, DUPR).
**21 Nov 2026** — psql, Homebrew and pbcopy; how migrations are run; merging
organizers; type-and-search lists; sub-format labels; colour terms (hex,
LRV) and the new map colours.
**23 Nov 2026** — a new section for public submissions and the site's
public face (List an event, the review queue, submitter role, link
previews, the counts page, money fields, copy boxes); Submitted and
Declined statuses; Shorties; the three-step map; open play to 22 weeks.
**1 Dec 2026** — a new section for the organizer–venue link, bulk moves,
placeholder venues, the share sheet, and Claude Code.
**7 Dec 2026** — a new section for organizer pages and claims, account
closing, branded emails, the business plan and the lock limit on
migrations.
New terms are added at the end of every work session. Grouped by where
you'd meet the word, not alphabetically — you usually know *where* you
saw it.

Anything marked **COMPETE:** is specific to this project and overrides the
generic definition.

---

## Domains, DNS and email

*New section, 15 Nov 2026 — the day joincompete.com moved from Softr to
the new build on Vercel, and sign-up email started working.*

**Domain** — the name people type to reach a website. **COMPETE:**
joincompete.com, registered through Squarespace.

**DNS** — the internet's address book. It turns a name like
joincompete.com into the address of the computer that serves it. Changes
take minutes to a few hours to spread.

**DNS record** — one line in that address book. Each has a *type*:
- **A record** — points a name at a server's numeric address.
- **CNAME** — points a name at *another name* (www → Vercel).
- **MX** — where email for the domain is delivered.
- **TXT** — notes other services check, such as SPF, DKIM and DMARC.
**COMPETE:** on 15 Nov only the A and CNAME records for the website
changed. The MX and TXT records carry hello@joincompete.com and were left
untouched — a test email from Gmail arrived afterwards.

**Preset vs custom record (Squarespace)** — presets are ready-made bundles
for a service (Google Workspace's MX records live in one). Custom records
are added one at a time. **COMPETE:** everything for Vercel and Resend went
in as custom records; the Google preset is left alone.

**Apex vs www** — `joincompete.com` (the apex) and `www.joincompete.com`
are two different addresses as far as computers are concerned.
**COMPETE:** Vercel forwards the apex to www, so www is the real address.
That is why the Google venue box broke: its key listed joincompete.com
but not www.joincompete.com, and Google treats them as strangers.

**Redirect (301/308)** — an instruction that says "this page lives at
another address now, go there". **COMPETE:** the 308 on the Vercel domains
screen is joincompete.com forwarding to www.

**Valid Configuration** — Vercel's green light that a domain's DNS records
point at it correctly. "Invalid Configuration" usually means the old
records are gone and the new ones are not added yet.

**Transactional email** — an email the site sends because of something a
person just did: a sign-up confirmation, a password reset, an alert. The
opposite of a newsletter. **COMPETE:** sent through Resend, not through
hello@'s Google Workspace mailbox.

**Resend** — the service that sends COMPETE's transactional email. Set up
15 Nov 2026. It needs the domain **verified** (proof you own it, via DNS
records) before it will send "from" an address on it. **COMPETE:** the
settings `RESEND_API_KEY` and `MAIL_FROM` live on Vercel. **Receiving is
off on purpose** — it would need MX records that clash with Google
Workspace and could break the hello@ inbox.

**Resend Forge** — part of Resend's setup: the `send` and `rsend` CNAME
records pointing to `forge.rmta.net`. **`resend._domainkey`** is Resend's
signature record, unique to each domain.

**Verified (domain)** — the service found your DNS records and accepts
that you own the domain. Until then it refuses to send. **COMPETE:** the
first attempt never verified because the domain had been typed
"joincomplete.com".

**Sender reputation** — how much email providers (Gmail, Outlook) trust
mail from your domain. Mail sent to people who never asked for it, bounces
and spam complaints all lower it, and a low reputation sends even genuine
mail to spam. **COMPETE:** why the bot sign-ups of 19 Nov mattered — each
one emailed a stranger from joincompete.com.

---

## Public submissions and the site's public face

*New section, 23 Nov 2026 — the week outside people started adding events.*

**List an event (/submit)** — the public form where anyone with a
**verified** COMPETE account can send in an event, on the same full form
staff use. **COMPETE:** live since 22 Nov, linked from the header, footer,
About and Organizers pages. Text paste only: links, images and the flyer
reader stay staff-only. Five submissions a day per account.

**Submission / review queue** — an event someone outside the staff sent in,
waiting for a decision. **COMPETE:** it arrives as **Submitted** (status
`pending`) and is invisible to players. Admin → Events shows a banner
("N submitted events waiting for review"); open one to **Approve** (it goes
live) or **Decline** (a reason is required). The submitter gets an email
either way. A submission always creates a *new* event and can never change
an existing venue's address or pin, or an organization's details.

**Submitter role** — *migration 030, 23 Nov.* The "Who's submitting?"
answer on List an event: **I run this event** (organizer) or **I'm a
player** (athlete). Organizers raising their hand are future customers;
the planned "claim" flow will link their account to their organization.

**Unverified contact** — a name, email or phone typed in by a submitter.
**COMPETE:** all optional since 23 Nov, saved to the organization's
private contacts marked "Unverified — from a public submission", and never
shown publicly. Staff confirm before relying on it.

**Organization match (type-ahead)** — as a submitter types the
organization name (3 letters or more), up to five existing organizations
are suggested. **COMPETE:** only organizations that already have events on
the site are suggested, so the 1,588-record CRM can never be browsed by
the public. Picking one links the event to it; typing a new name creates a
new organization for review.

**Link preview (Open Graph)** — the title, picture and line of text a
phone or Facebook shows when someone pastes a link. Set by tags in the
page called **Open Graph**. **COMPETE:** since 23 Nov a link to the site
shows "COMPETE Sports · Discover your next event" with a COMPETE picture.
Apps keep old previews for a while, so a change can take days to show.

**Public counts page (/api/stats)** — a small page on the live site that
returns COMPETE's totals as plain data: upcoming events, states, 2027
events, organizations, venues and pins, brackets, submissions waiting.
**COMPETE:** added 22 Nov so the build-progress page's numbers are exact.
Counts only, no names or contacts.

**Money field** — an input meant for an amount of money: a **$** shown in
front, numbers only, and rounded to cents. **COMPETE:** the entry fee since
23 Nov — type 75 and it becomes 75.00 when you click away.

**Copy box** — *Tom's rule, 23 Nov.* Anything Tom will copy (a Terminal
command, a commit summary, a commit description) comes in its own box with
a copy button, one box per thing.

---

## AI and costs

*New section, 15 Nov 2026.*

**Token** — the unit an AI service charges by: roughly a short word or a
piece of one. Reading and writing both count. An image is counted as the
tokens it would take to describe it.

**Per-use billing** — paying for each request rather than a subscription.
**COMPETE:** the flyer reader costs about **a cent per image**, from a
pay-as-you-go Anthropic developer account that is separate from the Claude
subscription Tom chats with. Pasted text is free: it is read by patterns
on the computer, with no AI.

**Vision model** — a model that can read an image, not just text.
**COMPETE:** what reads a flyer and fills the submission form. Built 4 Nov
with one rule: a field is dropped unless the model can quote the source
text for it. Takes up to five images at once since 14 Nov.

**Quote verification** — checking that what the AI says it read really is
in the source. **COMPETE:** possible for pasted text and pasted links,
which the reader can search; impossible for an image, so image quotes are
shown for Tom to check instead.

---

## Business and legal

*New section, 9 Nov 2026. Fuller versions of these, with the practical
checklists, live in `claude/business-operations.md` — if the two ever
disagree, that one is right.*

**Operating agreement** — *in Tom's words:* "An LLC operating agreement is
a binding internal legal contract that outlines the ownership structure,
management responsibilities, and operational rules of a Limited
Liability [Company]."

It covers who owns what share, who can decide and sign, how money comes
out, what happens if an owner leaves or dies, and how the company would
be wound up.

**COMPETE:** **Missouri requires one** — most states only recommend it.
It is not filed with the state; it lives signed and dated in your
records. It matters most for a single-owner LLC, which is the easiest
kind for a court to look at and call "just him" — *failure to observe
formalities* is the third thing courts weigh before reaching personal
assets, and this is the first formality anyone looks for. Banks often ask
for it alongside the EIN. **Due 23 Nov 2026.**

**LLC** — a structure that makes the company a separate legal person from
you, so what is at risk when it is sued is what the company owns.
**COMPETE SPORTS LLC**, registered in Missouri, whose law governs the
site's terms.

**Piercing the corporate veil** — a court deciding that separation was
never real, and letting a creditor reach your personal assets anyway.
Driven mostly by commingling, undercapitalisation, missing formalities,
or fraud.

**Commingling** — mixing business and personal money so the two cannot be
told apart. The most common reason veils get pierced, because it is the
cleanest possible evidence.

**EIN** — Employer Identification Number, a tax ID for the business from
the IRS. Needed to open a business bank account. Free on irs.gov — never
pay a website for one. **COMPETE:** the online route refused twice with
reference 101, so it goes by fax (still to send as of 21 Nov).

**Form SS-4** — the IRS's paper application for an EIN. The online
application asks the same questions. Faxed to 855-641-6935, the EIN comes
back by fax in about four business days; by mail, about four weeks. Send
it **once**: a second copy while the first is pending causes duplicates.

**Reference 101 (IRS)** — the online EIN application found a business name
in its nationwide records that is the same as or too similar to yours.
Not a mistake on your part: a name approved by Missouri can still match a
company in another state. A person at the IRS reviews it by hand instead,
which is what the SS-4 is for. **COMPETE:** COMPETE SPORTS LLC hit this
in November 2026.

**Responsible party** — the person the IRS treats as controlling the
business, identified by their own SSN. **COMPETE:** Tom.

**Disregarded entity** — the IRS's term for a one-owner LLC that has not
asked to be taxed as a corporation. Its profit and loss go on the owner's
personal return, while the LLC still protects the owner legally.
**COMPETE:** SS-4 line 9a — "Other: Disregarded entity – sole
proprietorship".

**Return fax number** — the number the IRS faxes your EIN back to. Use one
that is yours alone (an online fax service), not a shop's shared machine.
Leave it off and the EIN comes by mail instead.

**Flat-fee review** — paying a lawyer a fixed price to review documents
that already exist, rather than hourly drafting. **COMPETE:** Polsinelli's
schedule lists basic terms and privacy at $1,500 and click-through terms
at $3,000–5,000. The full scope is in the *Legal Scope for Polsinelli* doc.

**Click-through terms** — terms a person must actively accept (a tick box
or "I agree" button) before using an account or paying. Stronger legally
than terms that are merely linked at the bottom of a page, and priced
higher by lawyers to draft. **COMPETE:** sign-up already has an "I agree
to the terms" tick, which likely puts COMPETE in Polsinelli's higher tier.

**Permission (staff edits)** — the player's say-so for staff to change
their account. **COMPETE:** since 19 Nov every staff edit in Admin →
Players requires a note saying how the player gave it, and the note is
kept with the change.

---

## Places things live

**Sandbox** — a walled-off environment where a program can run without
reaching the rest of your computer. A test kitchen: real equipment, but
nothing you burn affects the house. Used for safety (untrusted code can't
touch your files) and for consistency (same setup every time).
**COMPETE:** when I run a command "on your Mac," it goes through a sandbox
with limited network access. That's why the key-verification script failed
with a DNS error there but worked instantly in your own Terminal — the
sandbox couldn't reach Google. Your Terminal is not a sandbox.

**Local** — on your own machine. "Running locally" means the site is on
your Mac and only you can see it.

**Production** — the real, live site that the public uses. The opposite of
local. "In prod" means it's affecting actual players.

**localhost** — a name that always means "this computer." `localhost:3000`
is a site served by your own Mac on channel 3000. Unreachable from any
other device; no internet required.

**Port** — a numbered channel on a computer, so several programs can
listen at once without colliding. Next.js uses 3000 by default. Postgres
uses 5432, or 6543 for Supabase's pooler.

**Cloud** — someone else's computer, rented. Vercel and Supabase are both
cloud services.

**Container** — a lightweight, disposable computer-within-a-computer. Where
I do most of my work. It vanishes when the session ends, which is why
anything you need has to be sent to you or written to your Mac.

---

## The platforms we use

**GitHub** — stores the code plus every version it has ever been. Not a
backup (one snapshot) but a full history, so any change is reversible.
**COMPETE:** `github.com/COMPETESports/COMPETE-Sports`

**Vercel** — watches GitHub and automatically publishes the public website
whenever new code arrives. You never upload anything to it.
**COMPETE:** because `.env.local` is blocked from GitHub by design, Vercel
has its own separate copy of every secret, set under Settings →
Environment Variables. A key that only exists on your Mac does not exist
on the live site — and new variables are only read at build time, so a
redeploy is required. Serves www.joincompete.com since 15 Nov; its own
address is compete-sports-ashen.vercel.app.

**Deployment URL (Vercel)** — every build also gets its own one-off
address, a long name ending in `.vercel.app`. **COMPETE:** use
www.joincompete.com/admin, never those. Google's key does not list them,
so the venue search fails there (17 Nov).

**Vercel logs** — the record of what the live site did and printed,
searchable by word. **COMPETE:** where "Resend rejected the message" would
show if email fails, and since 19 Nov where refused bot sign-ups are
noted ("[signup] refused as a bot").

**Supabase** — hosts our PostgreSQL database. **COMPETE:** we use it as a
plain database and nothing more, deliberately, so we could move to another
Postgres host by changing one connection string. One exception since
17 Nov: its built-in **Cron** runs the nightly archive. Tom uses it in the
browser; migrations are run in its web **SQL Editor**.

**Google Cloud** — Google's platform for paid services. **COMPETE:** two
uses, with two separate keys. A *server* key calls the Places API to look
up organizer contact details. A *browser* key powers the venue search on
the submission form — that one is readable by anyone who visits, so it is
restricted to a list of our web addresses.

**Google Calendar (business)** — **COMPETE:** dated build tasks are
mirrored on **tommy@joincompete.com**'s calendar since 17 Nov, as all-day
"P1 · …" entries shown as free. They move when their dates move and are
deleted when done. Tom's personal Gmail can see and edit that calendar.
Since 19 Nov each session also ends with an "End of day · …" entry, at
10 PM Central.

**OAuth / consent screen** — how "Sign in with Google" works: Google asks
the person to approve sharing their name and email with the site, on a
consent screen the site owner configures. **COMPETE:** the code is built
but switched off — no OAuth client exists yet. Planned for after the
lawyer review, because Google asks for the privacy policy and terms.

**Cloudflare Turnstile** — a free check from Cloudflare that tells people
from bots, usually without the person doing anything (no picture puzzles).
**COMPETE:** not set up. It is the next step only if bots get past the
four checks built on 19 Nov; Tom asked for it to be explained.

---

## Files you'll see in the project

**`package.json`** — the project's ingredient list: its name, its
dependencies, and the shortcut commands (`npm run dev` and friends). Small,
human-written, committed to GitHub. **It is how npm knows it is inside the
project** — see `ENOENT … package.json` under output.

**`package-lock.json`** — records the *exact* version of every package
installed, including packages your packages depend on. Guarantees your Mac
and Vercel build from identical parts. Machine-written; never edit it.

**`node_modules/`** — the actual downloaded code of every dependency.
Hundreds of folders, large, regenerated by `npm install`. Never committed
to GitHub, because `package.json` plus `package-lock.json` can recreate it
exactly. **COMPETE:** yours holds macOS binaries, which is why I can run
`tsc` against the project from my Linux shell but not the project's own
test runner or a production build — and why I must never run `npm install`
there. Since 21 Nov I run the tests with a separate copy of the test tool
kept outside the project.

**Compiled binary** — a program translated ahead of time into machine code
for one specific operating system *and* processor. Machine code built for
one combination will not run on another. **COMPETE:** Next.js compiles with
SWC, a Rust program shipped this way. Your Mac has the macOS/Apple-Silicon
build; my shell is Linux and needs a different one. Same tool, two shapes.

**`.env.local`** — your real secrets: database password, API keys. Lives
only on your Mac, excluded from GitHub by `.gitignore`.

**`.env.example`** — the public template showing *which* settings exist,
with blanks instead of values. Committed to GitHub as documentation. Never
put real values here.

**`.gitignore`** — a list of files git must never commit. How `.env.local`
stays private.

**`.DS_Store`** — macOS junk file remembering Finder window positions.
Harmless; ignored.

**`CLAUDE.md`** — the project's working notes for me: decisions already
made, conventions, traps already hit, and since 15 Nov the session
routine. Read at the start of every session.

**`DEPLOY.md`** — step-by-step deployment instructions.

**Dotfile** — any file whose name starts with a dot. The Unix convention
for "configuration, not content." macOS hides them in Finder; **Cmd + Shift
+ .** toggles visibility.

---

## Terminal

**Terminal** — an app for typing commands instead of clicking. Open with
**Cmd + Space**, type `Terminal`, press Enter.

**Shell** — the program inside Terminal that interprets what you type.
Modern Macs use `zsh`.

**Command line / CLI** — the general name for this way of working.

**`cd`** — "change directory." Moves Terminal into a folder, like
double-clicking into it. `cd ~/Desktop/COMPETE-Sports`
**COMPETE:** every new Terminal window starts in your home folder
(`tom@Mac ~ %`), so **`cd ~/Desktop/COMPETE-Sports` comes first, every
time**, before any `npm` or `git` command. The prompt then reads
`tom@Mac COMPETE-Sports %`.

**`ls`** — lists files in the current folder. `ls -la` includes hidden ones.

**`~`** (tilde) — shorthand for your home folder, `/Users/tom`.

**Path** — a file's address. `~/Desktop/COMPETE-Sports/package.json`
**COMPETE:** any path Claude names is relative to the project folder, so
`open -e ~/Desktop/COMPETE-Sports/` plus that path opens anything.

**`PATH`** (capitals) — the list of folders your shell searches for
programs. Why `command not found: node` can happen even when Node is
installed, and why you must **quit and reopen Terminal** after installing
something new.

**Flag** — an option after a command, usually starting with `-` or `--`.
In `npm install --silent`, `--silent` is a flag.

**Argument** — a value you hand a command. In `cd ~/Desktop`, the path is
the argument.

**`pbcopy`** — built into every Mac: puts a file's text on the clipboard,
like ⌘C. `pbcopy < file.sql`. It prints nothing, so it looks as if nothing
happened. **COMPETE:** optional — opening the file and copying by hand does
the same thing.

**Homebrew (`brew`)** — an installer for command-line tools on a Mac.
**COMPETE:** not used and not needed (21 Nov). Mentioned once for psql,
then dropped.

**psql** — PostgreSQL's own command-line tool: type database commands in
Terminal instead of the Supabase website. Full access to the live
database, same as the SQL Editor. **COMPETE:** not used (21 Nov) — Tom runs
everything database-related in the Supabase web app.

---

## Node and npm

**Node.js** — runs JavaScript outside a browser. Required for everything in
this project.

**npm** — Node Package Manager. Installs dependencies and runs the shortcut
commands. Ships with Node.

**`npm install`** — reads `package.json` and downloads everything into
`node_modules`. Run once per project, and again whenever dependencies
change.

**`npm run dev`** — starts the development server. **COMPETE:** serves the
site at `localhost:3000` and reloads automatically when a file changes.
Environment variables are read **once, at startup** — a key added while it
is running will not be seen until you stop and start it.

**`npm run build`** — produces the optimised version for production. The
same check Vercel runs, so a failure here is a failure there.

**`npm run test:unit`** — runs the unit test suite. **COMPETE:** run from
inside the project folder (`cd` first). 56 tests as of 23 Nov, including
the tournament engine, bot check and map colours.

**Dependency** — someone else's code we rely on. **Dev dependency** — one
needed only while building or testing, never shipped to visitors.

**Package** — one unit of shared code.

**`npm audit`** — reports known security problems in dependencies. Noisy
and frequently irrelevant: most findings are in build tools that never
reach a visitor. **Never run `npm audit fix --force`** without asking — it
installs breaking versions.

**`npm warn`** — a warning line in a build log, shown in orange on Vercel.
**COMPETE:** "Unknown env config cache-dir" and "install-scripts … esbuild"
appear on every build and are harmless.

---

## Git

**Repository (repo)** — the project folder plus its entire history.

**Commit** — a saved checkpoint with a note on what changed. Local to your
machine until pushed.

**Push** — send commits up to GitHub. **Pull** — bring GitHub's version
down.

**Branch** — a parallel line of work. `main` is the real one.

**Clone** — download a repo for the first time.

**Diff** — the precise lines that changed between two versions.

**Working tree clean** — every change you've made is committed. Nothing is
sitting unsaved. What you want to see before ending a session.

**Merge conflict** — two people changed the same lines and git needs a
human to choose.

---

## Databases

**Database** — organised, queryable storage. Separate from code: it changes
constantly without anyone editing a file.

**PostgreSQL (Postgres)** — the specific database we use. Mature, free,
extremely reliable.

**SQL** — the language for asking a database questions. It only runs in a
database (the Supabase SQL Editor), never in Terminal.

**Table** — a grid of one kind of thing. **COMPETE:** `events`,
`organizers`, `organizer_private`, `organizer_contacts`, `venues`,
`accounts`, `account_events`, `event_brackets`, `league_dates`,
`organizer_venues`, `sports`, and since 19 Nov `account_admin_log`.

**Row / Record** — one entry. **Column / Field** — one attribute.

**Schema** — two meanings, and confusing them is normal:
1. *The shape* of a table — which columns exist and their types.
2. *A namespace* grouping tables, like a folder.
**COMPETE:** Supabase shows roughly ten schemas in the second sense —
`auth`, `storage`, `realtime`, `extensions`, `graphql`, `vault` and others
that Supabase creates for itself. **Our tables are all in `public`.** Seeing
ten schemas is normal and is *not* the same as having run ten files.
Since 17 Nov there is also a `cron` schema, where the nightly job lives.

**Migration** — one versioned change to the database's structure, kept as a
numbered file so the same changes can be replayed in the same order
anywhere. **COMPETE:** 29 files as of 23 Nov 2026, `001_schema.sql`
through `030_submitter_role.sql`, in the `supabase/` folder; the next is
031. **How Tom runs one:** open the `.sql` file, copy all of it, paste into
a new query in the Supabase SQL Editor, click Run. Nothing runs in Terminal
and nothing needs installing. **016 was deleted on purpose**, superseded by
the organizer merge. Committing code never runs a migration: a commit
cannot change or delete data by itself. **Order matters when code needs
the new column:** run the migration first, then push.

**"Success. No rows returned."** — what a migration looks like when it
works. It changed the *structure*, not the data, so there are no rows to
show you. Not an error.

**The silent-UPDATE trap** — an `UPDATE` that matches no rows **succeeds**.
It reports success and changes nothing. **COMPETE:** this is exactly what
migration `010` did — it tried to reactivate a division row that had never
been inserted. You caught it by checking the screen against what I'd told
you. When a migration should have changed something visible, go and look.

**View** — a saved query that looks and behaves like a table.
**COMPETE:** search reads `event_discovery`, a view that joins events to
their venue, organizer and brackets. Migration 023 added league fields to
it; 027 added `format_labels` — the format plus how you enter, such as
"Coed Quads – Solo Blind Draw". A view can only gain columns **at the
end**.

**Function (database)** — a named piece of SQL saved in the database and
run on request. **COMPETE:** `archive_finished_events()` moves finished
events to Archived and reports how many it moved.

**Cron job / pg_cron** — a task the database runs by itself on a
timetable. "Cron" is the decades-old Unix name for a scheduler; pg_cron is
its Postgres version, which Supabase offers. **COMPETE:** one job,
`archive-finished-events`, every morning at 11:00 UTC (5 AM Central). It
archived the backlog of 112 when migration 024 ran on 17 Nov.

**UTC** — the world's reference clock, which never changes for daylight
saving. Servers keep time in it. Central is six hours behind in winter,
five in summer. **COMPETE:** the site worked out "today" in UTC until
19 Nov, so after 6 PM Central it was already tomorrow — Saturday events
read "Tomorrow" on Thursday night. "Today" is now Central time.

**Append-only** — a table that can be added to but never changed or
deleted from, so it works as evidence. **COMPETE:** the age-change record
refuses deletes in the database itself, and text consents are kept for
four years. Why an account holding either is **closed**, not deleted.

**`is_active`** — a yes/no column meaning "offer this". Retired things are
switched off rather than deleted, so old events keep their data.
**COMPETE:** since 19 Nov the profile hides retired formats and divisions,
and the 20 coming-soon sports are `is_active = false` so the event form
and search never offer them.

**Launch status (sport)** — *migration 025, 19 Nov.* `live`, `next` or
`coming_soon` on each sport. Decides which group a sport sits in on the
player profile, and Communities shows only live and next.

**Seed** — loading starter data into an empty database.

**Connection string** — one line containing everything needed to reach a
database: host, port, username, password. A secret. **COMPETE:** lives in
`DATABASE_URL`, and the port must be **6543**. The password inside it is
the one due to be rotated: it could not be found when needed, so the plan
is to set a new one in Supabase and keep it in a password manager.

**Pooler** — a middleman that reuses a small set of database connections
across many requests. Necessary because serverless hosting opens and closes
connections constantly.

**Foreign key** — a column pointing at a row in another table. Why
migrations must run in order.

**`on delete cascade`** — a rule on a foreign key: if the parent row is
deleted, delete these children too. A *definition*, not an action — it
deletes nothing when the migration runs. **COMPETE:** why Supabase's
"destructive operations" warning appears on migrations that delete nothing,
and why deleting an event a player saved is refused — it would vanish from
their list.

**`on delete set null`** — the gentler cousin: the child survives with an
empty reference. **COMPETE:** why deleting an organizer who has events is
refused. It would not fail — it would silently strip the organizer off
every event they ever ran and report success. Used on purpose for the
staff log: the record of a deletion outlives the deleted account.

**Constraint** — a rule the database itself enforces, so bad data cannot be
written even by mistaken code. **COMPETE:** `adult_only` is a constraint —
listing a youth event would require a deliberate schema change, not one
careless insert.

**Index** — a lookup structure that makes searching a column fast.

**RLS (Row Level Security)** — Postgres rules about which rows an account
may see. **COMPETE:** why the CRM and the organizers table are kept
separate — one is publicly readable, the other holds phone numbers and
private notes.

**Geocode** — turn an address into map coordinates. **COMPETE:**
`geo_precision` records how good the answer was: `exact` from a real
lookup, then `postal`, `city`, `unknown`. A ZIP-only lookup gives
`postal` — close enough for radius search, not a pin on the building.
Every venue was `postal` or `city` until 4 Nov; 32 of 186 are exact as of
23 Nov.

**Place ID** — Google's permanent identifier for one place. **COMPETE:**
two venues carrying the same one are certainly the same place, which a
name match can never be. Since 17 Nov, saving an event matches a venue by
its place ID first.

**Case-insensitive match** — treating capitals and small letters as the
same, and usually ignoring stray spaces. **COMPETE:** since 17 Nov, saving
an event treats "Sand Volleyball club" and "Sand Volleyball Club" as the
same venue. Before, they became two.

**Time zone (IANA name)** — a standard label like `America/Chicago`.
**COMPETE:** league and open-play calendar entries carry the venue's zone,
worked out from its state, since 14 Nov. Without one, Google read 6:30 PM
as UTC and showed 12:30 PM.

---

## Interface controls

**Picker** — any control where you **choose from a list** instead of typing
free text. A dropdown is a picker. A calendar you click a date on is a
picker. The night chips on the league form are a picker.

The distinction that matters: **typing creates new data, picking reuses
existing data.** Typing "Sand Volleyball Club" when "Sand Volleyball club"
already exists makes a second venue, a second map pin, and a radius search
that finds one of them. Picking cannot do that. **Rule of thumb for
COMPETE: if the right answer already exists in the database, it should be a
picker.**

**Chip** — a small rounded button that toggles on and off, used when
several short choices need to be visible at once. **COMPETE:** the surface
and division choices in the bracket builder, and the night dates on the
league form, are chips. Preferred over a dropdown when seeing all the
options at once is the point. The type label on every event card
(Tournament, League, Open play) is a chip too, since 17 Nov.

**Combobox / autocomplete** — a text box that filters a list as you type
and lets you pick a result. A picker and a text field in one.
**COMPETE:** the organizer picker and the venue search are both this, and
since 23 Nov the organization name on List an event.

**Type-and-search list (datalist)** — the browser's built-in, simplest
combobox: a normal text box that suggests matching answers as you type,
but still lets you type something new. **COMPETE:** the organizer **Type**
field since 21 Nov — it suggests the types already in use, most common
first, so "Parks & Rec" isn't also entered as "parks and recreation".

**Merged search** — one box that searches two sources at once and shows
them in groups. **COMPETE:** the event form's **Find the venue** box,
17 Nov: "Already on COMPETE" first, "New from Google" underneath. A Google
place we already hold is shown with ours, and picking it from Google still
uses our venue. Built in about 18 minutes. The organizer pages still have
the two separate boxes; **+ New organization** (23 Nov) uses the merged
one.

**Auto-submit** — a control that applies itself the moment you change it,
with no button to press. **COMPETE:** the Status filter on the admin events
list, since 17 Nov.

**Sortable column** — a table heading you click to order the rows by it;
click again to reverse. An arrow shows which column is sorting and which
way. **COMPETE:** Event, Organizer, Date and Where on the admin events
list (17 Nov); Organization, Status, Confidence, Events, Last touch and
Next on the organizers list (21 Nov). Each starts in the useful direction:
most events first, A to Z, soonest next action.

**Bulk action** — tick several rows, then do one thing to all of them.
**COMPETE:** "Delete ticked accounts" on Admin → Players, 19 Nov; type
DELETE beside the button to confirm. Used to remove ~33 bots.

**Toggle vs choice** — a toggle is one button that flips between two
states; a choice shows both options side by side. **COMPETE:** a toggle
whose label shows its *current* state, not what a click will do, confused
the open-play form until 15 Nov. Two visible choices replaced it.

**Radio vs clearable choice** — a radio button, once picked, cannot be
un-picked; only another option can replace it. **COMPETE:** the profile's
gender became buttons on 15 Nov so a second tap clears it — it is optional,
so "none" has to be reachable.

**Disabled input** — a greyed-out field that cannot be typed in. The
browser **does not send it** when the form is saved. **COMPETE:** that
caused two bugs (3 Nov and 15 Nov) where a field "sent nothing" and the
save refused it.

**Field** — one labelled input on a form.

**Form** — a group of fields plus a way to submit them.

**Pre-filled form** — a form that opens with answers already in it, copied
from somewhere you trust, for you to check and change. **COMPETE:**
Duplicate and Renew on an event; since 21 Nov **+ New event** on an
organizer's page, which copies that organizer's most recent event (or
their record, if they have none). Dates are always left blank and it
always starts as a draft.

**Validation** — checking an answer before it is saved. **COMPETE:** done
twice on purpose — in the browser so you get an instant red message, and
again on the server because browser checks can be bypassed.

**Hidden input** — a form field the person never sees, carrying a value the
page worked out on your behalf. **COMPETE:** the league's end date is a
hidden input, because it is calculated from which nights you left unskipped
rather than typed. A hidden field that sends nothing caused the "invalid
input for organizer email" error on 22 Nov.

**Derived value** — something calculated from other answers instead of
asked for. **COMPETE:** a league's start and end dates are derived from the
night chips. Skip the first night and the season genuinely starts a week
later, so the stored date moves with it.

---

## Web and app concepts

**Front end** — what runs in the visitor's browser. **Back end** — what
runs on the server.

**Next.js** — the framework COMPETE is built with. Handles pages, routing,
and the split between server and browser.

**React** — the library for building interfaces out of reusable components.

**Component** — a reusable piece of interface. **COMPETE:** `EventCard` is
the box showing one event; it appears on both the homepage and the results
page. `BracketBuilder`, `LeagueSchedule` and `VenueSearch` are components
of the submission form; `WhatYouPlay` is the profile's sport section.

**Props** — the values handed *into* a component when it is used, like
arguments to a command. **COMPETE:** `VenueSearch` receives the list of
venues as a prop.

**State** — what a component currently remembers: what you've typed, which
chips are on. Lost on refresh unless deliberately saved. **COMPETE:** why
unticking a sport by mistake loses nothing — the answers stay in state
until you save.

**Controlled input** — a field whose value is held in state rather than by
the browser. **COMPETE:** all the submission-form fields are controlled,
which is what lets the paste box fill them in. The profile's mileage slider
became one on 15 Nov, so its number follows the thumb.

**Effect** — code that runs *after* the screen updates, for things that
aren't rendering — scrolling, timers, fetching. **COMPETE:** the
scroll-to-top after save is an effect. Effects need care: **an effect that
changes the thing it is watching loops**, which is what made the search box
lag on 24 Oct. The fix is usually to do the work in the click handler
instead.

**Race condition** — two things happening at once, where the result
depends on which finishes first. Works when one is fast, fails when it is
slow, which makes it look random. **COMPETE:** the Google venue box
sometimes appeared and sometimes showed "importLibrary is not a function"
until 15 Nov, because it started before Google's code had finished loading.

**Callback** — a function you hand to someone else to call when they are
done ("ring me when it's ready"). **COMPETE:** the venue box now waits for
Google's ready callback instead of guessing.

**Debounce** — waiting a moment before acting, so a burst of keystrokes
causes one search instead of ten. **COMPETE:** 250 milliseconds on the
event search and the organizer merge search, 300 on the Google half of the
venue search.

**Refresh (page data)** — asking the server for the page's data again
without reloading the whole page. **COMPETE:** since 17 Nov, changing a
row's status on the events list refreshes it, so an archived event drops
off the Live view straight away.

**Hard refresh** — reloading a page and ignoring the saved copy, with
**⌘ + Shift + R**. **COMPETE:** the fix on 22 Nov when an old tab showed
"Application error" on My COMPETE after a new version went live.

**Server action** — a function that runs on the server but is called
straight from a form, with no API endpoint to write. **COMPETE:**
`saveEvent`, `deleteEvent` and since 22 Nov `submitEvent` and
`reviewSubmission` are server actions. Every server action checks sign-in
itself, because the page it was called from is not a guarantee.

**Server-side rendering** — building the page's HTML on the server before
sending it, so it arrives ready to read.

**API** — a way for one program to ask another for something.

**Endpoint** — one specific address an API answers on. **COMPETE:**
`/api/stats` is one (see Public counts page).

**JSON** — a plain-text format for structured data. What APIs usually
return.

**Tailwind** — the styling system. Styles are written as short class names
directly on elements.

**Hex code** — a colour written as `#` plus six characters: two each for
red, green and blue, from `00` (none) to `ff` (full). `#3C2D2B` is a very
dark brown. **COMPETE:** how Tom's paint and colour picks become map
colours.

**LRV (light reflectance value)** — a paint maker's 0–100 score for how
much light a colour reflects: 0 is black, 100 is white. **COMPETE:** Wenge
is about 5 and Hearthstone Brown about 9 — both very dark, which is part
of why the Midwest moved to lemon on 22 Nov.

**Build** — turning readable source code into the optimised bundle actually
served.

**Deploy** — putting a build live. **Redeploy** — building the same code
again, usually so a new setting is picked up.

**Cache** — a saved copy kept to avoid redoing work. Often the reason a
change "didn't take."

**Subscribe vs import (calendars)** — importing copies events into your
calendar once; subscribing keeps reading the source, so changes follow.
**COMPETE:** "Add season to calendar" subscribes, so a cancelled night
disappears from the player's calendar on its own.

**Push notification** — a message a phone app (or a browser) shows even
when the app is closed. **COMPETE:** the channel Tom chose, with text
messages, for organizer messages to followers. A native app or web push
is needed first; neither exists yet.

**Feed** — a running list of new items, newest first. **COMPETE:** the
vision's community feeds (city, state, region) and organizer feeds. See
`claude/vision.md`.

**Pure logic** — code that only calculates: give it the same inputs and
it always gives the same answer, touching no database or screen.
**COMPETE:** the tournament engine is built this way first, so it can be
tested thoroughly and built while Tom works, without risk to the live site.

**Unit test** — a small automatic check that one piece of code gives the
right answer. **COMPETE:** e.g. "a pool of 5 plays 10 matches and nobody
plays three in a row." `npm run test:unit` runs them all.

---

## Security and keys

**API key** — a string identifying you to a service, so it knows who to
bill and what to allow. Treat as a password.

**Environment variable** — a setting kept outside the code. **COMPETE:**
`DATABASE_URL`, `GOOGLE_PLACES_KEY`, `ANTHROPIC_API_KEY`,
`NEXT_PUBLIC_GOOGLE_MAPS_KEY`, `NEXT_PUBLIC_SITE_URL`
(https://www.joincompete.com since 15 Nov), `RESEND_API_KEY` and
`MAIL_FROM` (15 Nov).

**Sensitive (Vercel)** — a setting Vercel hides after saving, like a
password field. Used for keys.

**`NEXT_PUBLIC_` prefix** — tells Next.js to embed this value in the page
sent to browsers. Means **anyone can read it**. Only ever for values safe to
publish, and always paired with a domain restriction.

**Referrer restriction** — "only accept this key when the request comes
from my domain." Protects browser keys, which can't be hidden.
**COMPETE:** the list needs every address the site is served from —
including www, which was missing until 15 Nov.

**API restriction** — "this key may only call these specific services."
Protects server keys, which have no domain to check. **COMPETE:** our
server key can call Places and nothing else — verified, not assumed.

**Private-network address** — an address inside a home or company network,
unreachable from the internet. **COMPETE:** the flyer reader's link box
refuses them, so it can never be pointed inside anyone's systems.

**Field mask / tier billing** — asking an API for specific fields, and
being charged at the price of the most expensive one requested.
**COMPETE:** the venue lookup asks for seven fields but only one of them
sets the price, so six ride along free.

**Session token (Google)** — groups a run of search-as-you-type requests
and the final pick into one billing session. **COMPETE:** the venue search
starts one when you type and ends it when you pick.

**Rotate** — replace a key or password with a fresh one and retire the
old. **COMPETE:** the database password is due — see Connection string.

**Password manager** — an app that stores passwords so you never have to
remember or retype them. **COMPETE:** where the new database password goes.

**Identity federation** — replacing a stored key with a trust relationship,
so a cloud provider vouches for your app and issues short-lived tokens
instead. **COMPETE:** considered and declined on 3 Nov — it needs an
identity provider, and neither Vercel nor your Mac is one.

**SPF / DKIM / DMARC** — three DNS records that together prove an email
really came from your domain. **COMPETE:** all three verified passing for
joincompete.com on 25 Oct, and untouched by the 15 Nov domain move. Tom's
`_dmarc` record also asks for reports to tommy@joincompete.com, which is
why Resend's simpler suggested one was declined.

**Bot (sign-up bot)** — a program that fills in web forms automatically,
here to create fake accounts. **COMPETE:** ~35 appeared on 19 Nov with
random-string names, every one aged 55+ (the last option, which is what a
script picks), using real strangers' email addresses.

**Honeypot** — a form field hidden from people but visible to bots, which
fill in everything. Anything typed there marks the sender as a bot.
**COMPETE:** sign-up's hidden "Company website" field, 19 Nov.

**Rate limit** — a cap on how often something can happen, such as "3
sign-ups per hour from one connection". **COMPETE:** sign-in, password
reset and (since 19 Nov) sign-up all have one; List an event allows five
submissions a day per account (22 Nov).

**CAPTCHA** — a test to prove you are a person ("pick the traffic
lights"). Cloudflare Turnstile is the modern, mostly invisible kind.

---

## Players and accounts

*New section, 19 Nov 2026.*

**Verified / unverified (account)** — whether the player clicked the
confirmation link sent to their email, proving the address is theirs.
**COMPETE:** the Account column on Admin → Players. Staff can resend the
link, or mark it confirmed when they know it is theirs. Only verified
accounts can use List an event.

**Enrolled / declined (texts)** — whether the player agreed to receive text
messages. A phone number on an account is not permission to text it.
**COMPETE:** the Texts column on Admin → Players.

**Closed account** — an account that can no longer be used but is kept,
because it holds records that must be kept (text consents, age changes).
**COMPETE:** what "Delete" does to such an account, instead of deleting.

**Staff log** — *migration 026.* Every staff change to a player's account,
with what changed and the permission note. Shown at the bottom of each
player's page.

**Free agent** — a player looking for a partner or team. **COMPETE:**
decided 19 Nov — a toggle per sport, so organizers can match free agents by
level and positions played. Not built yet.

**Position** — where someone plays on the court. Indoor volleyball: setter,
outside, middle, opposite, libero/DS. Beach: blocker, defender. **COMPETE:**
asked on the profile for free-agent matching. Not built yet.

**DUPR** — Dynamic Universal Pickleball Rating, a number from about 2.0 to
8.0 calculated from real match results. Separate ratings for singles and
doubles.

**Self-rating (pickleball)** — the USA Pickleball ladder a player picks
for themselves: 2.0 New, 2.5 Beginner, 3.0 Advanced beginner, 3.5
Intermediate, 4.0 Advanced intermediate, 4.5 Advanced, 5.0 Expert, 5.5+
Expert pro. **COMPETE:** decided 19 Nov — DUPR or a self-rating, singles
and doubles each optional.

**Paddle stack** — pickleball's open-play queue: players put their
paddles in a rack or line, and the next four up take the court.

---

## Tournaments

*New section, 19 Nov 2026. Detail and sources in
`claude/tournament-engine-spec.md`.*

**Pool / pool play** — a small group of teams (usually 4, then 5, then 6)
where everyone plays everyone once, to rank teams before the bracket.

**Round robin** — everyone plays everyone once. n teams play n×(n−1)÷2
matches: 4 teams play 6, 5 play 10, 6 play 15.

**Work team (ref team)** — the team that referees or keeps score for a
match it isn't playing. **COMPETE:** on by default for every surface;
the director can switch it off or reassign any match, e.g. let a
travelling team go home.

**Seed** — a team's ranking going into a stage, 1 being strongest.

**Snake seeding** — spreading ranked teams evenly across pools, back and
forth like a snake: two pools of four get 1-4-5-8 and 2-3-6-7.

**Set play vs match play** — in set play every game counts on its own (two
games can split 1–1). In match play the majority of games wins (best of
3). **COMPETE:** pools are usually set play; leagues may play all three
games of a best-of-3 regardless.

**Cap** — the score where a win-by-two game ends anyway, by one point.
21 cap 25: 25–24 wins.

**Tiebreaker** — the order used to separate teams with the same record.
**COMPETE default (19 Nov):** match record → head-to-head (2-way ties) →
set % → point differential → coin flip.

**Point differential** — points scored minus points allowed. **COMPETE:**
chosen over point *percentage* (points scored ÷ points played).

**Crossover** — after pools, same-place teams from paired pools play each
other (2A v 3B); winners move up a flight. **COMPETE:** on by default for
two pools of four.

**Gold / Silver (upper / lower) brackets** — separate brackets fed from
pool finishes, e.g. top two of each pool to Gold, the rest to Silver.

**Single elimination** — lose once and you're out.

**Double elimination** — you're out after two losses: a winners bracket
and a losers bracket. **"If" match:** if the losers-bracket team beats the
unbeaten team in the final, one more match decides it. **COMPETE:** true
double elimination, with the "if" match, is the default.

**Bye** — a free pass to the next round, given to top seeds when the
number of teams isn't 4, 8, 16….

**Rematch avoidance** — placing teams from the same pool on opposite halves
of the bracket so they don't meet again in round one. **COMPETE:** a
first-round rematch only when it can't be avoided.

**Playoffs (league)** — the final night of a league season, when the
standings are settled. **COMPETE:** since 23 Nov the last night that isn't
skipped reads "Playoffs" in blue on the event page's schedule.

---

## COMPETE's own vocabulary

These are Tom's terms and the database uses them exactly. Don't substitute
synonyms. Authoritative version lives in `claude/decisions-locked.md`.

**Surface** — Beach, Grass, Turf, Indoor. Each owns a colour everywhere it
appears — except the US map, which colours by region (15 Nov exception).
**Surfaces belong to a sport**: volleyball and pickleball each have their
own "Indoor". Since 21 Nov an organizer's surfaces are stored with the
sport attached ("volleyball:indoor"), which is what stopped indoor
volleyball and indoor pickleball ticking together.

**Region (map)** — the Census Bureau's regions, with the West split in two.
Used only to colour the map, with a dark border around every state. Since
23 Nov each state's brightness comes in **three steps**: 1–10 events the
dimmest, 11–20 brighter, 21 or more brightest. Northeast deep blue to teal,
South deep purple to violet, Pacific forest green, Mountain deep red, and
the **Midwest in lemon yellow** (`#FFF44F`, 22 Nov). Orange, calamansi,
Benjamin Moore Wenge and Hearthstone Brown, and orchid were tried first.
The homepage "in your region" rail uses a different, travel-sized set of
eight.

**Sport status** — *built 19 Nov (025).* **Live** (volleyball), **Next**
(pickleball), **Coming soon** (20 others, A–Z). Players ticking a
coming-soon sport is how COMPETE learns what to add next; Admin → Demand
shows the counts. **Softball** and **Slow pitch softball** are two
separate entries (Tom, 17 Nov): softball is mostly women's fast pitch,
slow pitch is the more popular.

**Format** — Doubles, Triples, Quads, Sixes. **Team size, and gender.** In
this database a format *is* a gender plus a headcount, so "Men's Doubles"
is one row rather than two fields.

**Sub-format** — *added 18 Oct, replacing Blind Draw as a format.* How a
player **registers**, layered on a real format: KOB (King of the Beach),
QOB (Queen of the Beach), Solo Blind Draw, Partner Blind Draw, and since
22 Nov **Shorties (under 6 ft)** (migration 029, entered as a partner).
KOB and QOB appear only on beach. Solo means you enter alone; partner
means you enter as a pair and the rest is drawn. Not having a partner is
the most common reason a player doesn't enter, so this is probably the
strongest single filter on the site. **Shown to players since 21 Nov**
(migration 027): the Formats line and event cards read e.g. "Coed Quads –
Solo Blind Draw" — but only when the bracket has the sub-format chosen in
admin.

**Gender** — Men's, Women's, Co-ed, Reverse Co-ed. Reverse Co-ed is its own
value, not a flavour of Co-ed. A *player's* gender on their profile is
separate: Male or Female, optional. Since 19 Nov it hides the other
gender's formats on the profile.

**Division** — the **competitive skill tier**: Open, AAA, AA, A, BBB, BB,
B, C, Masters (55+). *Not* the gender bracket. Each carries a
plain-English descriptor, because "BB" means nothing to a newcomer. C's
descriptor is **Beginner**, confirmed 30 Oct. A player's divisions will be
set **per surface** (decided 19 Nov): Open on beach, B indoors.

**Bracket** — the unit a player can enter: **surface · gender · format ·
sub-format · division.** Surface joined the bracket on 21 Oct, because no
event runs the same gender and format on two surfaces.

**Confirmed bracket** — one a person actually stated. Brackets derived by
combination during the import are marked unconfirmed, because the source
sheets never recorded which combinations really ran. The admin bracket
builder is the first path that writes a confirmed bracket — which makes
editing an imported event a verification step.

**Event type** — Tournament (single or multi-day), League (weekly season
competition), Open Play (drop in & ball). Shown as a label on **every**
event card since 17 Nov, so a tournament reads as plainly as a league.

**Dated series** — an event that runs on certain nights over several
weeks, with every date stored: a **league**, and since 15 Nov **open
play** (up to 22 weeks since 23 Nov; it was 12). Stays in search until its
last session, sorted by its next one. One search card per series, not one
per session.

**League date / session date** — one night a series is scheduled to run.
A **skipped** night is kept rather than deleted, with a note: "no play 27
Nov" answers the question that a gap in the list only raises. This is
also how one week of open play is cancelled.

**Renew** — *open play, 15 Nov.* A copy of the series that carries on from
the night after its last session, with everything else the same and
editable before saving. Staff-only for now. The events list warns two
weeks before a series ends; a series nobody renews quietly drops off the
site.

**Underway** — a league or series whose first night has passed and last
has not. Shown as "Night 3 of 8".

**Entry fee** — what a team or player pays to enter, as the organizer
published it. **COMPETE:** a money field since 23 Nov (see Money field);
shown on cards as e.g. "$323.85 / team".

**Status** — Draft (yours, invisible), **Submitted** (sent in through
List an event, waiting for review — since 22 Nov), Approved (live on the
site), **Declined** (a submission turned down, with the reason emailed to
the submitter), Cancelled, Archived. Only approved events appear publicly.
Drafts are for probable events only. **Since 17 Nov, archiving is
automatic:** an approved event moves to Archived the morning after its
last day. An archived event keeps its page and stays in players' history.
Any event can be **deleted** from inside it — unless a player has saved
it, in which case Cancelled is the answer.

**Live (admin list)** — the admin events list's default view since
17 Nov: approved events whose last day has not passed. The filter offers
All, Live, Draft, Submitted, Declined, Cancelled and Archived. "Past" and
"Approved (any date)" were removed because they duplicated Archived and
Live. Since 23 Nov each organizer name on the list opens their profile.

**Organizer** — runs events. The paying customer. **Player** — attends
events. Never charged at launch; one paid player subscription is under
consideration (vision, 18 Nov). Players have **no followings** — only
organizers do (19 Nov).

**Organization name** — what the public form calls the organizer since
22 Nov, because it is usually a club, bar or parks department rather than
a person.

**Organizer type** — the kind of organization: bar sand courts, parks &
rec, social league, club and so on. Free text, but since 21 Nov chosen
from the types already in use where one fits.

**New organization (admin)** — *23 Nov.* One form that creates an
organization with everything at once: name, city and state, type, website
and socials, a primary contact, and a home venue from the merged venue
search. It warns if a similar organization already exists.

**Merge (organizers)** — folding a duplicate organizer record into another:
its events and venue links move over, contact details the kept record
lacks are copied in, and the duplicate is deleted. **Cannot be undone.**
**COMPETE:** open the record you want to **keep**, then pick the one to
fold in. Since 21 Nov any record can be found by search, not only the ones
the name check flags — "City of Belleville" and "Belleville Parks & Rec"
share no name but are the same people.

**Claim (organizer)** — *planned, not built.* An organizer proving they
run an organization so their account is linked to it, to keep their own
events current. The "I run this event" answer on List an event is the
first step toward it.

**Home venue** — the room an organizer mainly uses. Recorded on the link
between them, and either stated by a person or inferred from their events;
the page says which. Used to pre-fill **+ New event** when an organizer
has no past events.

**Discovery** — finding events. What COMPETE does today. It does **not**
handle registration or payment yet; it links out. The intent is to bring
registration in-house once discovery is proven, so players stay on the
site.

**Top Plays** — *vision, 18 Nov; not built.* Player-submitted highlight
videos, voted on weekly, monthly and yearly. Up votes only, no down votes.
Players can tag their own Instagram or TikTok handle.

**Follow (organizer)** — *vision, 18 Nov; not built.* A player follows an
organizer to be notified when it posts or updates an event, and to receive
its messages by push notification and text.

**Community feed** — *vision, 18 Nov; not built.* City, state and regional
events feeds. An organizer's new event flows into every community it
belongs to, curated by each player's preferences.

---

## Venues, links and the move to Claude Code

*New section, 1 Dec 2026.*

**Organizer–venue link** — **COMPETE:** a record that an organizer uses a
venue (the `organizer_venues` table). It is what fills the venue dropdown
when you pick an organizer on the event form.

**Stated vs event (link source)** — **COMPETE:** a *stated* link is one a
person added by hand on the organizer's Venues tab. An *event* link was
filled in automatically because an event names both. A stated link is
never overwritten by an automatic one.

**Home venue** — **COMPETE:** an organizer's main gym, shown with a green
HOME tag. If an organizer has none, the first venue linked becomes home.
You can change it on their Venues tab.

**"3 of theirs · 12 in all"** — **COMPETE:** the count shown beside a
venue in the dropdown. It means 3 of this organizer's events were there,
out of 12 events from everyone.

**Bulk move** — **COMPETE:** "Move these N events to…" on an organizer's
Event History. It moves every event that organizer ran at one venue onto
another, in one click. Other organizers' events at that venue stay put.

**Placeholder venue** — **COMPETE:** a venue record named after a city or a
word ("Charleston", "Grass") that the 2022 spreadsheet import made when it
had no real place. It sits on a city pin. Move its events to the real venue,
then delete it.

**Merge into another** — **COMPETE:** the button on a venue page that folds
that venue into any other venue you search for, then deletes it. Use it
when two records are the same place but don't share a name.

**Revalidate / refresh** — after something saves, the site re-draws the page
from the database so you see the change. Doing it too early once erased the
"delete the empty venue?" question before it could be answered (fixed
30 Nov).

**Share sheet (Web Share API)** — the phone's own "Share" menu, listing
Messages, WhatsApp, Mail and the rest. A website can open it with one
button. On a computer, which has no share sheet, the same button copies the
link instead.

**Claude Code** — Claude working directly on your Mac, inside the project
folder. It can read and edit the code and run `npm run build` and the tests
itself. **COMPETE:** the build moved here on 1 Dec 2026. It is opened from
the **Code** tab of the Claude desktop app, or by typing `claude` in
Terminal inside `~/Desktop/COMPETE-Sports`.

**CLAUDE.md** — the file at the top of the project that Claude Code reads
first, every session. It holds how you work, the decisions already made,
and where the build stands ("State, as of").

**`docs/claude/`** — the folder in the project that now holds every doc that
used to live in the claude.ai Project. It is the master copy from 1 Dec.

**Connector (in Claude Code)** — the apps you have connected on claude.ai,
such as Google Calendar. When Claude Code is signed in with your claude.ai
account, they appear under `/mcp` there.

**`/mcp`** — typed inside Claude Code, it lists the connected apps and
tools. Use it to check that Google Calendar is there.

---

## Organizer pages, claims and the business plan

*New section, 7 Dec 2026.*

**Organizer page** — COMPETE: an organization's public page at
`/organizers/<name>`, like a Facebook page for the club: upcoming events,
venues, track record, Follow and Share. Exists for any organization with
a live or past event, claimed or not.

**Claim** — COMPETE: someone asking to run an organization's page. Three
steps: they tell us who they are (name, role, email, cell, a proof link);
Tom calls a number he found himself, not only the one they typed; Tom
approves and texts a claim code.

**Claim code** — COMPETE: the 6-character code (like `K7M Q4R`) that
unlocks a page. Works once, only on that account, for 7 days, and locks
after 5 wrong tries. Stored only in scrambled form (a *hash*), so not even
the database can show it again.

**Verified** — COMPETE: an organizer whose code worked. They manage their
page and submit events, and each event is reviewed before it goes live.

**Trusted** — COMPETE: a Verified organizer Tom has switched on by hand.
Their events go live the moment they post, and every publish is logged.

**Follow** — COMPETE: a player choosing to hear when an organizer adds or
changes an event. Also the number that shows organizers COMPETE's reach.
Notifications wait on the SMS provider.

**Access log / history** — COMPETE: the organizer page's permanent record
of every claim, approval, code try, manager removal and Trusted change.
Append-only: nothing in it can be edited or deleted.

**Close account (vs delete)** — COMPETE: an account with text-consent or
age records can't be deleted, because the law needs those records kept.
Closing erases everything else, frees the email for a new sign-up, and
keeps only those records on an anonymous "Closed account".

**Password visibility toggle** — the Show / Hide button inside a password
box. Often an eye icon elsewhere; COMPETE uses the words.

**HTML email vs plain-text email** — a designed email (logo, colours,
button) vs words only. COMPETE sends both in one message: the mail app
shows the designed one and falls back to the text.

**Email preview** — COMPETE: the staff page `/admin/email-preview`, every
email players receive, with sample details. Sends nothing.

**Lock timeout** — a limit on how long a database change waits for a busy
table. Every migration now starts with `set lock_timeout = '5s';`. If the
SQL Editor says "canceling statement due to lock timeout", nothing
changed. Click Run again.

**Statement timeout** — the database cancelling a query that has run
(or waited) too long. Ours is 2 minutes. Seen in Vercel's logs on 7 Dec
when a migration made pages queue.

**Deploy / version skew** — right after a push, a browser tab still
running the old version asks the server for pieces that no longer exist,
and buttons stop working. Fix: wait for Vercel to finish, then close the
tab and open a fresh one.

**Business plan (living)** — COMPETE: `BUSINESS-PLAN.md` in the project
folder. Decisions with dates, documents built, outstanding items with
owners. Updated in work sessions, never rewritten. A newer dated line
supersedes an older one.

**Launch status (live / next / coming soon)** — COMPETE: how a sport
appears. Since 7 Dec only volleyball is live and every other sport is
"coming soon"; no sport is pre-chosen as next.

---

## Series, price schedules and other sub-formats

*New section, 8 Dec 2026.*

**Series** — COMPETE: the days of one tournament weekend or festival,
grouped under one name ("SSOVA Upham Beach — Sep 11–12, 2027"). Each day is
its own event; the series ties them together on each event page and at
`/series/<name>`.

**Suggested registration date** — COMPETE: the Thursday before a weekend
event, filled in when the organizer hasn't published a date. Players see
"suggested — check with the organizer".

**Price schedule** — COMPETE: an event's earlier prices, each with the last
day it applies ("Early bird: $100 per team if registered by Dec 12"). The
Entry fee is the regular price after them. The site always shows today's
price.

**Early bird** — volleyball/events: a lower price for registering early.
SSOVA runs two: "super early bird" and "early bird".

**Other sub-format** — COMPETE: a less common way an event is run, picked
from a search box under the bracket's chips: gender-blind, age 40+, King &
Queen of the Court… Staff can add a new one there.

**Gender-blind** — volleyball: teams can be any mix of men and women
(Pottstown Rumble quads). Not the same as coed, which requires a mix.

**Connection pool** — tech: the few database connections the app keeps
open and shares between requests. If a page asks more questions at once
than the pool holds, the rest wait in line; on Supabase's pooler a
question left waiting could hang, which froze the staff edit page on
8 Dec. The pool is now 20.

**Callout (map)** — design: a label placed outside a shape that is too
small to hold it, joined to the shape by a thin leader line. The US map
uses a column of callouts in the Atlantic for the small north-east states
(9 Dec 2026).

**Merge (organizers)** — COMPETE: folding a duplicate organizer record into
the main one. Its events, venues, contacts and notes all move; the
duplicate is deleted.

## Things you'll see in output

**Warning** — something worth knowing; the command still worked.

**Error** — the command failed.

**Stack trace** — the long indented block after an error showing which line
called which. The useful part is usually the top line and the last line.

**`EAI_AGAIN` / `ENOTFOUND`** — couldn't look up a web address. Network
problem, not a code problem.

**`ENOENT … /Users/tom/package.json`** — "no such file". npm looked for the
project's `package.json` in your home folder because Terminal was still
there. Not broken: `cd ~/Desktop/COMPETE-Sports` first, then run it again.

**`column "…" does not exist`** — the database hasn't got that column yet,
almost always because a migration hasn't been run. **COMPETE:** what
"format_labels does not exist" meant on 21 Nov, before 027 was run.

**"Invalid input"** — the save check refused a field's value. **COMPETE:**
on 22 Nov it named an organizer email field nobody could see: a hidden
field sent "nothing" in a form the check didn't accept. Fixed the same day.

**"Application error: a client-side exception has occurred"** — the page's
code crashed in the browser. **COMPETE:** on 22 Nov an old tab from before
a new version went live; a hard refresh (⌘ + Shift + R) cleared it.

**HTTP status codes** — the number a web service answers with:
- **200** — fine.
- **401** — the key is wrong or missing.
- **403** — understood, and refused: not allowed. **COMPETE:** the Google
  venue box (www not on the key's list) and Resend (domain not verified)
  both answered 403 on 15 Nov.
- **404** — no such page.
- **422** — the request itself had a mistake, such as a bad "from" address.
- **429** — too many requests; wait and retry.
- **500** — the service broke on its side.

**"The email could not be sent (http-403)"** — the site's honest message
since 15 Nov when Resend refuses an email. The code in brackets is the
HTTP status above. `no-provider` means the Resend key is not set.

**"archived_now"** — the number shown at the end of migration 024: how
many finished events it archived on its first run. **COMPETE:** 112.

**"Please use your real name."** — what sign-up says since 19 Nov when the
name looks machine-generated. Other refused bots see a vaguer "Something
went wrong", on purpose.

**`command not found`** — the shell couldn't find that program. Either not
installed, or Terminal needs restarting after installing it.

**`Operation not permitted` on `rm`** — I tried to delete a file in one of
your folders without permission. You get a prompt; nothing is deleted until
you approve it.

**`File exists` from git** — a previous command left a `.lock` file behind
in `.git`. Tell Claude; it clears them.

**Exit code** — a number a command returns. `0` means success; anything
else means failure.

**Vulnerability (in `npm audit`)** — a known flaw reported in a dependency.
Severity ratings assume worst-case use. Judge by whether our app actually
uses the affected part.


**Payout pool** — one bracket's share of an event's cash payout, with how it
splits by place ("Men's Doubles · Open: $600 — 1st $400, 2nd $200"). The
pools add up to the **total pot**. Stored in `event_payouts` (039).

**Prize** — something given rather than cash (backpack, volleyball, merch),
optionally tied to a bracket. Stored in `event_prizes` (039). Cash goes in
payouts, everything else in prizes.

**Bulk status** — ticking several events on Admin → Events and setting
them all to one status (approved, archived…) in one go.


**Age division** — Masters (55+) and Age 40+ to 65+: divisions about age,
not skill, picked from the "Age divisions" dropdown in the bracket builder
(040). Before 10 Dec the ages were sub-formats.

**Entry fee schedule** — the early-bird / regular price steps of an event
(was "Price schedule").

**Digital footprint** — an organizer's website, Facebook, Instagram,
TikTok and (when shown) email, in the "Find them" panel on their public
page. Replaced the Venues list, 10 Dec.

**Show this email on their public page** — the tick box beside Email on
an organizer's staff profile (041). Rule: general addresses (info@,
questions@, a club Gmail) are shown; addresses with a person's name are not.

**Registration opens announcement** — an idea (not built): a listing that
promotes an event before its registration opens, so organizers can drive
day-one sign-ups. Business plan §4, revenue idea 5.

**Touch point** — one contact with an organizer (call, email, text, video
call, in person, social DM) or a note, saved on its own with the date and
time it happened. Listed newest first under Activity on the Pipeline tab (042).

**Next action** — a follow-up task for an organizer with a due date and
optional time, and an "Add to Google Calendar" link. Ticked done, not
deleted. The earliest open one is what the Organizers list sorts by.

**Summary (pipeline)** — a short paragraph on where we stand with an
organizer: interest in listing, in partnering, and the next step. Claude
drafts it from the touch points when asked; staff can edit it.

**Stage bar** — the pipeline stages (Prospect → Contacted → In
conversation → Partner, or Not a fit) across the top of the Pipeline tab.

---

*Ask any time a word isn't here and I'll add it.*
