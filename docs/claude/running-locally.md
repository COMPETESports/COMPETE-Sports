# Running COMPETE on your own Mac

The commands, in the order you need them. First set up 11 Oct 2026.

Everything here happens in **Terminal**: press **Cmd + Space**, type
`Terminal`, press Enter.

---

## The rule that covers most of this

**Whenever Claude names a file, the path is relative to the project
folder.** `supabase/017_venue_place_id.sql` means
`~/Desktop/COMPETE-Sports/supabase/017_venue_place_id.sql`.

So to open anything Claude mentions, in Terminal:

```bash
open -e ~/Desktop/COMPETE-Sports/THE-PATH-CLAUDE-GAVE-YOU
```

`open` means "open this file." `-e` means "in TextEdit." That one command
works for every file in the project — a migration, a component, a config
file, `.env.local`.

**Cmd + A** selects everything in the opened file, **Cmd + C** copies it.

---

## Every time — start the site

```bash
cd ~/Desktop/COMPETE-Sports
```
```bash
npm run dev
```

Wait for `Ready in [some] ms`, then open **http://localhost:3000**.

Terminal will look frozen. That is correct — the server is running and will
keep running until you stop it. Leave the window open while you browse.

**To stop it:** click that Terminal window and press **Ctrl + C**.

If the page won't load, check that Terminal window first. The error is
almost always sitting there in plain English.

**After changing `.env.local`,** stop and start again. Environment
variables are only read once, at startup — a running server will not see a
key you just added.

---

## Running a database migration

A **migration** is one numbered change to the database's structure, kept
as a file in `supabase/`. They are numbered so they replay in the same
order on any machine. You run each one by hand, once.

**1 · Open the file**

```bash
open -e ~/Desktop/COMPETE-Sports/supabase/017_venue_place_id.sql
```

Swap in whichever number Claude names.

**2 · Copy all of it** — **Cmd + A**, then **Cmd + C**

**3 · Paste it into Supabase**

- Go to **supabase.com** and sign in
- Click the **COMPETE** project
- Left sidebar → **SQL Editor**
- Click **+ New query**
- **Cmd + V** to paste
- Click **Run** (bottom right, or **Cmd + Enter**)

**4 · What success looks like**

**"Success. No rows returned."**

That is what a migration should say. It changed the *structure*, not the
data, so there are no rows to show you. It is not an error.

**If a warning appears first** — *"This query includes destructive
operations"* — read what it is actually dropping. Most migrations contain
`drop constraint if exists` or `drop policy if exists` immediately
followed by recreating the same thing; that is the standard "safe to run
twice" pattern and touches no data. Only a `drop table`, `drop column`,
`delete` or `truncate` would.

**If it says "canceling statement due to lock timeout"** — nothing
changed and nothing is broken. The table was busy for a moment (someone
was using the site). Click **Run** again. Every migration from 033 on
starts with `set lock_timeout = '5s';` so that a busy table makes the
migration give up, instead of making the live site wait behind it — on
7 Dec 2026 a migration that waited froze the claim pages and Find events
for about ten minutes.

**5 · Check it did something**

An `UPDATE` that matches no rows **succeeds and changes nothing**. That
happened with migration 010. If a migration was meant to produce a visible
change, go and look at the screen rather than trusting the green message.

**To see every migration that exists:**

```bash
ls ~/Desktop/COMPETE-Sports/supabase/
```

That folder is the full history of the database's structure. Run all of
them in order on an empty database and you would recreate it exactly.

---

## Editing and watching it change

With `npm run dev` running, open any file, change it, save it, and the
browser updates itself. No refresh, no restart.

```bash
open -e ~/Desktop/COMPETE-Sports/src/app/page.tsx
```

**To undo every change to one file:**

```bash
cd ~/Desktop/COMPETE-Sports
```
```bash
git checkout src/app/page.tsx
```

That restores the last committed version and discards your edits. This is
why local work is safe: the original is always in git.

---

## Checking your work

```bash
npm run test:unit
```

Fast checks, no database needed. Seconds.

```bash
npm test
```

The full suite — unit tests plus browser tests that click through the real
site. Slower, and needs the dev server running in another window.

---

## Secrets

```bash
open -e ~/Desktop/COMPETE-Sports/.env.local
```

What lives there now: `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_PASSWORD`,
`GOOGLE_PLACES_KEY` (server-side Places lookups for the CRM),
`ANTHROPIC_API_KEY` (reading flyer images) and
`NEXT_PUBLIC_GOOGLE_MAPS_KEY` (venue address lookup in the browser).

This file never leaves your Mac — `.gitignore` blocks it from reaching
GitHub.

**Every line is `NAME=value`.** A line holding only a value has no name
attached, so nothing can find it. That is what went wrong the first time.

**`NEXT_PUBLIC_` is not decoration.** That prefix sends the value to the
browser, where anyone can read it. Only ever for keys that are restricted
by domain on the provider's side.

To generate a new random secret:

```bash
openssl rand -base64 32
```

---

## Dependencies

```bash
npm install
```

Needed after cloning fresh, or when dependencies change. Downloads into
`node_modules`, which is never committed.

```bash
npm audit
```

Lists known flaws in dependencies. **Never run `npm audit fix --force`** —
it installs breaking major versions and would take out the design system.
Plain `npm audit fix` is safe. A permanent non-zero count is normal.

---

## When something breaks

**`command not found`** — the program isn't installed, or Terminal needs
quitting (**Cmd + Q**) and reopening so it picks up a new install.

**Page won't load / database errors** — read the Terminal window running
the server; the real message is there.

**Changes not appearing** — confirm `npm run dev` is still running and you
saved the file (**Cmd + S**).

**A new key isn't working** — the server was started before you saved it.
Stop with **Ctrl + C** and start again.

**Database errors after a quiet week** — Supabase pauses free projects
after seven days of inactivity. Nothing is broken; click Restore in the
Supabase dashboard.

**`File exists` from git** — a previous command left a `.lock` file behind
in `.git`. Tell Claude; it clears them.

**Stale server behaving oddly** — stop with **Ctrl + C** and start again.
If it persists, `pkill -f next-server`, then `npm run dev`.

---

## The path to the live site

```
edit on your Mac  ->  commit  ->  push to GitHub  ->  Vercel builds  ->  live
```

Only the first two steps are things a person does. Local work never touches
the live site.
