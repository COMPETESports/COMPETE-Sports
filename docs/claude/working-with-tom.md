# Working with Tom — saved preferences

Exported on 1 Dec 2026 from the memory Claude kept in the claude.ai
COMPETE SPORTS Project, so Claude Code starts with the same understanding.

These are Tom's own stated preferences. **CLAUDE.md → "How Tom works" is
the short version that Claude reads every session.** This file is the full
record.

**When a new standing preference comes up, add it here and to CLAUDE.md.**

## How to explain and pace the work

- Go one step at a time, not several steps at once.
- Use plain language. Don't assume technical knowledge — Tom has no coding
  background and is new to development tooling and deployment.
- Tom is an incredibly visual, specific learner and task-completer, visual
  and kinesthetic above all. Without a physical outcome to show for the
  work he often feels he hasn't been productive. Show, don't describe:
  screenshots, walkthroughs and visual checklists.
- Large blocks of text are hard to read, and white-on-black especially so.
  Write short chunks.
- **Any command:** give the full how-to (opening Terminal, each command,
  what to expect), plus one sentence on what the command does. The
  repetition builds muscle memory, and Tom is self-educating through the
  build. This holds until he says stop.
- **Every command he copies goes in its own click-to-copy code block** (23
  Nov 2026). That includes `cd ~/Desktop/COMPETE-Sports`, `npm run build`,
  and the commit summary and description.
- **Before asking him to install or use any new tool or term,** explain what
  it is and why it's needed (21 Nov 2026).
- **His toolset:** GitHub (Desktop), Claude, Terminal and TextEdit on his
  MacBook. Supabase and Vercel through their web apps.
- **Supabase migrations, the simple way:** open the `.sql` file, copy all,
  paste into the Supabase SQL editor, Run. A Terminal/psql route was "much
  more complicated than it needed to be."
- **He wants a running glossary** of project and coding terms he can consult
  instead of asking: `docs/claude/dictionary.md`.
- **He worries a new session will lose progress.** Prompt him when it's
  reasonable to start one, and tell him how. `CLAUDE.md` "State, as of" is
  what makes that safe.

## Data

- **Only verified information goes into his data.** He would rather leave a
  field blank and research it himself than accept automated or uncertain
  values and spend time fixing them later.

## Sessions — start and end (detail in CLAUDE.md)

- **A quality-assurance check runs at the START and END of every session.**
  Tom announces both, and the announcement triggers the check (15 Nov 2026).
- **Check the live site at both the start and the end** — required, never
  skipped (21 Nov 2026).
- **Give a progress report at the start and the finish of every session,** in
  the visual build-progress page format. On 30 Oct he called the dark neon
  format "phenomenal". Keep it exactly: percentage progress bars, a
  week-by-week record of what got finished, and outstanding tasks split
  into "only Tom" vs "together", with P1/P2/P3 priority badges.
- **At the end of each session, write two reports:** one for what this
  session accomplished, and a full updated progress report for the whole
  project (10 Nov 2026).
- **Also at the end:** a hand-off note updating CLAUDE.md's "State, as of",
  a screenshot or short walkthrough of each new feature, and new terms
  added to the glossary (15 Nov 2026).
- **Keep the build-progress page updated diligently** (17 Nov 2026):
  - At every session start, review each dated task and ask Tom whether
    anything due is done.
  - Reschedule anything not done by its date — Tom doesn't work every day,
    and pivots are expected.
  - Dated tasks sit at the TOP of the page. Event counts are read from the
    live site.
- **Page structure** (22 Nov 2026):
  - Review the ENTIRE page at the start and end of every session.
  - Scheduled tasks go at the top, each with its due date, time to complete,
    why we're focused on it, the outcome sought and how it fits the
    business.
  - "What's in it right now" numbers come from the live site.
  - "Built & finished" and the daily reports each get their own tab.
  - Older months may be consolidated week by week.
  - The ten-phase plan keeps its outline, with an expandable section per
    phase.
- **Update the page in place; never redesign it.** A rebuilt version "looks
  nothing like the previous build status updates". He specifically missed
  the percentage bars.
- **Put an end-of-day summary on Google Calendar** (tommy@joincompete.com)
  at 10:00 PM Central, 30 min: what was done that day and tomorrow's tasks
  (19 and 21 Nov 2026).
- **Anything he needs to look at repeatedly lives on the progress page or in
  a doc, not only in chat.** Being in chat only means "it gets lost as our
  conversation continues" (9 Nov 2026).

## Git

- **Commit to GitHub frequently, never batched** — a standing rule since 28
  Oct, so he can see updates land. He commits and pushes through GitHub
  Desktop.

## Making the most of Claude

- He pays for Claude and wants to get the most out of it while he's
  unavailable. He asked what recurring work can be scheduled to run while
  he's away. See `docs/claude/scheduled-tasks.md`.
- He asked to be reminded to decide on a recurring progress-page check-in:
  a scheduled task that updates the build-progress page and sends a note.
  He still needs to pick whether to have it, and on what day.

## About COMPETE (from the same memory, for context)

- COMPETE SPORTS LLC, Missouri. Domain joincompete.com, registered through
  Squarespace and pointed at Vercel on 14 Nov 2026. Business email
  tommy@joincompete.com, on Google Workspace.
- The SOW in `docs/project-files/` is **not a legal document**. It was
  written by a prospective developer, and Tom never signed with him. Treat
  the ten phases as a roadmap Tom owns.
- **Launch is 100% volleyball.** Pickleball comes next, then other sports by
  player demand.
- **End vision (18 Nov 2026):** the largest digital sports media platform for
  adult rec sports. See `docs/claude/vision.md`.
- **Built for practicality and the user experience,** not money or status.
- **30 Nov 2026:** started training Claude to add events itself.
  **1 Dec 2026:** moved the build from claude.ai to Claude Code.
