# How the COMPETE stack works — a plain-English orientation

Written 10 Oct 2026, for Tom, who asked what each platform actually does.

No prior knowledge assumed. Nothing here is a thing you have to memorise —
it is here so you can come back and reread the bit you need.

---

## The one idea everything else hangs off

A website is not one thing in one place. It is **code** and **data**, and
they live separately.

**Code** is the instructions — what a page looks like, what happens when
someone clicks Search. It is a folder of text files. It almost never
changes on its own; it changes when a person edits it.

**Data** is the content — the 398 events, the 295 organizations, the
accounts people sign up with. It changes constantly, all day, without
anyone editing any code.

Keeping these apart is why you can fix a typo on the homepage without
endangering a single event record, and why a player signing up at 2am does
not require anybody to touch the code. Nearly every confusing thing about
web development gets clearer once this split is in your head.

COMPETE's code lives in three places and its data lives in one.

---

## The four platforms

### Your Mac — where code gets written

`/Users/tom/Desktop/COMPETE-Sports`

This is the original. Every file for the whole site is in that folder.
When I edit COMPETE, this is the kind of thing I am editing.

It is also where you can run the site privately. `npm run dev` starts a
copy of COMPETE on your own machine at `localhost:3000` — a real, working
site that only you can reach. Nobody on the internet can see it. You can
break it completely and no player ever notices. That is what it is for: a
place to try things where mistakes are free.

You have not run it yet (the `node_modules` folder is missing, which is
what `npm install` creates). More on that at the end.

### GitHub — the history, and the safety net

`github.com/COMPETESports/COMPETE-Sports`

GitHub stores a copy of the code **plus every version it has ever been**.

That second part is the valuable part. It is not a backup — a backup is one
snapshot. GitHub keeps the full sequence: every change, when it happened,
and a note on why. Yours currently has three entries, the most recent being
"Rebuild landing page around the map."

That means any change is reversible. If something I build next week turns
out to be wrong, we do not reconstruct the old version from memory — we
step back to exactly what it was. This is the single biggest reason
software work is less scary than it looks.

The vocabulary, which is the only jargon worth learning here:

- **commit** — save a checkpoint, with a note on what changed. Local to
  your Mac.
- **push** — send your commits up to GitHub.
- **pull** — bring GitHub's version down to your Mac.
- **repo** (repository) — the project, with its whole history.

### Vercel — the public website

Vercel's job is to take the code and serve it to the public at
joincompete.com.

The part that surprises people: **you do not upload anything to Vercel.**
Vercel watches your GitHub repo. When new code arrives there, Vercel
notices within seconds, builds the site and puts it live. No files dragged
anywhere.

So the full path from your Mac to a player's phone is:

```
edit on your Mac  ->  commit  ->  push to GitHub  ->  Vercel builds  ->  live
```

Four steps, and only the first two are ones a person does.

If a build fails, Vercel keeps the previous version up and emails you.
A broken push does not take the site down.

### Supabase — the database

Supabase holds the data: events, organizations, venues, accounts,
divisions, brackets. It is a PostgreSQL database, which is the same boring,
extremely reliable technology most of the internet runs on.

Two things worth knowing about ours.

**We use it as a plain database, deliberately.** Supabase sells a whole
toolkit, and we use almost none of it — COMPETE talks to it with a standard
Postgres connection string and nothing else. That means if Supabase ever
raises prices or falls over, moving to another host is a one-line change
rather than a rewrite. That was a deliberate decision on 2 Oct, not an
accident.

**Free tier pauses after a week of no activity.** The site will look
broken. It is not broken — it is a Restore click in the Supabase
dashboard. This has already cost time once.

---

## Secrets: `.env.local` and why it exists

Some values must never be in the code: database passwords, API keys, the
admin password. Code goes to GitHub, and GitHub is where secrets go to die.

So they live in a file called `.env.local`, which sits beside the code but
is **excluded from git**. The `.gitignore` file lists it by name, so git
physically refuses to commit it. It cannot reach GitHub even by accident.

Two files, easily confused, opposite jobs:

| File | Contains | Goes to GitHub? |
|---|---|---|
| `.env.example` | The *list* of settings, with blanks and notes | Yes — it is documentation |
| `.env.local` | Your *real* values | Never |

`.env.example` is how a new person (or a future you) learns which settings
exist. `.env.local` is how your computer actually knows them. Never put
real values in the example file.

**Finding it:** both start with a dot, which makes macOS hide them in
Finder. Press **Cmd + Shift + .** to show hidden files. Press it again to
hide them.

**Production secrets go somewhere else.** Vercel never sees `.env.local` —
it is not in GitHub, so Vercel cannot have it. The live site's secrets are
typed into Vercel's own Settings → Environment Variables screen. Same
names, same values, different place. A setting that works locally but not
in production is very often this and nothing more.

---

## The loop, in practice

A normal change looks like this:

1. **Edit** the code (usually me).
2. **Run it locally** — `npm run dev`, look at `localhost:3000`. Does it
   actually do what we wanted?
3. **Run the tests** — `npm test`. There are 38 browser tests and 13 unit
   tests. They click through the real site and check it behaves. They exist
   so that fixing one thing and silently breaking another gets caught in
   seconds instead of by a confused player in March.
4. **Commit** — checkpoint it with a note.
5. **Push** — send to GitHub.
6. **Vercel deploys** — automatic.

Steps 2 and 3 are the ones beginners skip and professionals never do.

---

## Where COMPETE actually stands today

- **Your Mac** — has the code, current as of the landing page rebuild.
  Dependencies not installed yet, so the site has never run locally.
- **GitHub** — repo exists, three commits.
- **Vercel** — not yet confirmed live.
- **Supabase** — project created, migrations and seed per `DEPLOY.md`.
- **Google Cloud** — two API keys, both restricted; budget alert at $25;
  trial credit until 7 Jan 2027.

---

## The one thing worth doing next, if you want to learn

Get the site running on your own machine. In Terminal:

```bash
cd ~/Desktop/COMPETE-Sports
npm install
npm run dev
```

Then open `localhost:3000`.

`npm install` downloads the ~hundreds of code libraries COMPETE is built
on, into a folder called `node_modules`. It takes a couple of minutes and
prints an alarming amount of text, most of which is noise. It is never
committed to GitHub — anyone can regenerate it from `package.json`, which
is why that file exists.

Seeing COMPETE respond to your own clicks, on your own machine, with no
internet involved, does more for understanding than any amount of reading.
And you cannot break anything: it is a private copy, and GitHub has the
original.

---

*Glossary of the terms that come up most:*

**repo** — the project folder plus its history ·
**commit** — a saved checkpoint with a note ·
**push / pull** — send to / fetch from GitHub ·
**deploy** — put code live for the public ·
**build** — turn source code into the optimised version that gets served ·
**environment variable** — a setting kept outside the code, like a key ·
**dependency** — someone else's code we rely on ·
**migration** — a versioned change to the database's structure ·
**localhost:3000** — the site running privately on your own machine
