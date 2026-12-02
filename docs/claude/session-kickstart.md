# Session kickstart prompt

Paste the block below to start a COMPETE build session.

**Why this is short.** The repo's `CLAUDE.md` now carries how Tom works,
the taxonomy, the closed decisions, the conventions and the current
state — and Claude reads it as soon as the folder is attached. The
prompt only has to point at it and name today's objective.

---

## Where everything lives (30 Nov 2026)

One home: the **COMPETE SPORTS** project, pinned in the sidebar. Everything
else is reached from here.

- **Build progress page** (tasks, live numbers, daily reports) —
  https://claude.ai/artifact/FW4ahP1wzYvYbCXzKF1ZR4
- **Operating agreement draft** —
  https://claude.ai/artifact/K1AMUUcPzSfJ1GxvMgwWKK
- **Legal scope for Polsinelli** —
  https://claude.ai/artifact/QMubBj7D67tDHhhtenv51c
- **Privacy Policy and Terms (21 Oct text)** —
  https://claude.ai/artifact/4aYLLBzdNwbpEDK4MdxSud
- **Every COMPETE page** sits in the **COMPETE Sports** folder on the
  Artifacts page (older previews and audits included).
- **Dated tasks** — tommy@joincompete.com's Google Calendar.
- **Project docs** (`claude/*.md`) — this project's files.

Old copies: an earlier "COMPETE Build Progress" (9 Nov) is in the folder
for history only; the link above is the live one.

---

## Starting the session

1. On claude.ai, open the **COMPETE SPORTS** project.
2. In the "New session in COMPETE SPORTS" box, click **Add folder**
   underneath and choose `Desktop/COMPETE-Sports`.
   **This step matters.** Without it the session has the Project docs but
   not the code — no migrations, no type check, no repo.
3. Paste the prompt, with the last line swapped for today's objective.

---

## The prompt

```
Read CLAUDE.md in the repo first. It is current and carries how I work,
the taxonomy, the decisions that are closed, and where the build stands.

The claude/*.md docs are Project docs, read with the Projects tool — they
are NOT files on disk, so don't go looking for them in the folder. Read
claude/work-split.md for what's outstanding. Leave the rest unless a task
needs one, and don't survey the codebase to orient yourself.

Today: [ONE LINE — the objective]

Start by telling me what you're about to do, then do it.
```

---

## Keeping sessions small

The expensive habits, in order:

1. **Reading project docs that aren't needed.** There are 30-odd; a
   session needs one or two. The prompt names them and forbids the rest.
2. **Surveying the codebase to "get oriented."** The single largest
   spend. `CLAUDE.md` replaces it; targeted grep handles the rest.
3. **Re-deriving decisions already made.** The migration headers are the
   best record in the project — each says *why* it exists, not just what
   it does.
4. **Carrying a long chat forward.** When a session slows or starts
   forgetting, start a fresh one rather than pushing on.

## When to start a fresh chat

- A new day of work.
- Switching between unrelated tasks (business paperwork → building).
- After a large migration or rebuild lands and is verified.

Everything worth carrying forward is in `CLAUDE.md` and
`claude/work-split.md`. The only thing to type by hand is the objective.
