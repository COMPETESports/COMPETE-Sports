# Scheduled tasks and recurring routines

What runs on its own, and what Claude does at fixed points. Recorded on
1 Dec 2026 at the move to Claude Code.

## 1. Weekly 2027 schedule watch — runs automatically, nothing to move

| | |
|---|---|
| Name | COMPETE — weekly 2027 schedule watch |
| When | Every **Monday at 6:47 AM Central** |
| Where it runs | Claude's cloud, as a scheduled task on Tom's claude.ai account. **It keeps running after the move** — it doesn't depend on this chat or on Claude Code. |
| What it does | Checks the 20 least-recently-checked of the 60 organizations in `watchlist-2027.md` for newly published 2027 dates. Writes a dated report, newest first, with "🔥 Worth a phone call now" at the top. Never records a date without a source URL. Read-only: it contacts no one and adds no events. |
| Where the report goes | The claude.ai **Project doc** `claude/2027-schedule-watch.md` — **not this repo.** |
| Last run | 30 Nov 2026, succeeded (Run 7) |
| Manage it | claude.ai → scheduled tasks (pause, edit or delete there) |

**⚠️ The copy in `docs/claude/2027-schedule-watch.md` is a snapshot from 1
Dec 2026.** Each Monday the fresh report lands in the claude.ai Project. To
read it:
- open the COMPETE SPORTS Project on claude.ai and read
  `claude/2027-schedule-watch.md`, **or**
- ask Claude (in claude.ai) to copy the latest report into the repo.

**A possible later improvement:** point the task at this repo, so it writes
`docs/claude/2027-schedule-watch.md` and opens a pull request. That needs
the GitHub repo connected to the scheduled task, so decide it together.

## 2. Routines Claude runs inside each work session

Full detail in `CLAUDE.md` → "Work sessions — start and end". In short:

**At the start** (when Tom says a session is starting):
1. **QA check:**
   - `git status` and recent commits
   - type-check
   - live site: the map draws with numbers, search returns cards, an event
     page opens
   - carry-overs from the last report
2. **Review every dated task** on the build-progress page. Ask whether each
   due one is done, and reschedule anything that isn't, with an orange
   "moved from …" tag.
3. **Keep Google Calendar** (tommy@joincompete.com) in step with those tasks.
4. **Read the event counts** from the live site (`/api/stats`).
5. **Give the start-of-session update** and a plan sized to Tom's window.

**At the end** (when Tom says it's time to pause):
1. **Run the same QA check.**
2. **Show what was built** with screenshots or a walkthrough.
3. **Add new terms** to `docs/claude/dictionary.md`.
4. **Update the build-progress page in place** with two reports: this
   session, and the whole project.
5. **Write the hand-off note** in `CLAUDE.md` → "State, as of".
6. **Commit** — build check, then the GitHub Desktop summary and description.
7. **Add the end-of-day calendar event** at **10:00 PM Central**, 30 min,
   titled "End of day · <date> — <theme>".

## 3. Tom's own rhythm (not automated)

From `docs/claude/operating-rhythm.md`:
- **Weeknights:** 45 min of organizer calls (three a night), and enter any
  event that came out of them.
- **Monday morning:** read the watch report.
- **One build session a week** with one objective.
- **Sunday:** commit, update the progress page, set next week's build
  objective, count 2027 events added and organizers contacted.
- **First Sunday of the month:** read the four weekly counts together and
  prune the build list.
