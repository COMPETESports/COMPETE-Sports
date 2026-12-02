# Tournament engine — pools, schedules, standings, brackets

Researched 19 Nov 2026 for Tom. **Pieces 1–3 built 19 Nov** (scoring,
pool splitting, pool schedules: `src/lib/tournament/`, 15 tests in
`tests/tournament.test.ts`). The rest is the brief. Pure logic with tests
and no screens, so nothing here touches the live site until a screen is
put on top of it.

---

## Decided by Tom, 19 Nov

| Question | Default |
|---|---|
| Tiebreaker order | Match record → head-to-head (2-way ties) → set % → **point differential** → coin flip |
| Work / ref teams | **On for every surface.** The director can switch them off and reassign any match. Example: two quarterfinal losers, one must ref the semifinal, and the director lets the travelling team go home and keeps the local one |
| Double elimination | **True**, with the "if" match |
| Crossover round (2A v 3B…) for two pools of 4 | **On** |
| Pool rematch in the first bracket round | Avoided, but **allowed when it can't be avoided** |
| A team withdraws mid-pool | **Void all its results**, including matches already played. The pool is ranked as if it were never there |

---

## The principle: the engine suggests, the director decides

Tom, 19 Nov: in adult rec sports, organizers have to customize **before
and during** an event. Odd team counts, uneven pools, weather, time,
venue and court availability all change the plan. So:

1. **Every generated thing is a draft until the director locks it.**
   That covers pools, schedule, seeds and brackets.
2. **Everything can be edited after generation:**
   - Move a team between pools.
   - Swap two teams.
   - Change a matchup, a court, a time, the scoring or the work team.
3. **Nothing locks silently.** Locking pools, locking seeds, and
   starting a bracket are explicit steps, and each can be undone until
   a score is entered against it.
4. **Overrides are recorded, not hidden.** A manual placement or
   tiebreak decision carries the director's note: "moved to Pool B,
   pool strength". The standings page then shows why a team is where
   it is.
5. **Recalculate, never rewrite.** When a result or a setting changes,
   the engine recomputes everything downstream from the inputs. A
   standings table typed in by hand would drift; one computed from
   scores cannot.

---

## 1 · Pools — built (`pools.ts`)

**Sizes (Tom):** pools of **4** are most common, then **5**, then **6**.
Research agrees: four-team round robins are the standard that seeds the
afternoon bracket ([USAV club guide][club]; [TidyHQ][tidy]). Pools of
**3** appear when the count forces it.

**What's built:**
- **`poolSplits(n)`** offers the ways to split n teams into pools of
  3–8, best first: fours first, then fives, sixes, threes. 8 → 4+4;
  9 → 5+4; 10 → 5+5; 12 → 4+4+4.
- **`snake(teams, sizes)`** spreads ranked teams evenly. Two pools of
  four: A gets 1, 4, 5, 8 and B gets 2, 3, 6, 7 ([USAV Beach
  manual][usavbt]; [Spikeball][spike]). It handles uneven pools.
- **`randomDraw`** is for adult events with no seeds. It's repeatable,
  so the same draw can be shown again.
- **`moveTeam` and `swapTeams`** are the director's drag, before
  locking.

## 2 · Pool schedules — built (`round-robin.ts`)

**Round robin:** everyone plays everyone once. n teams → n(n−1)/2
matches. 4 → 6 matches, 5 → 10, 6 → 15.

**The standard four-team order with work team** ([Sportime][sportime]),
used exactly:

| Match | Play | Work |
|---|---|---|
| 1 | 1 v 3 | 2 |
| 2 | 2 v 4 | 1 |
| 3 | 1 v 4 | 3 |
| 4 | 2 v 3 | 1 |
| 5 | 3 v 4 | 2 |
| 6 | 1 v 2 | 4 |

**Other sizes:** for 3 and 5–8, the engine builds an order where:
- Nobody plays three in a row.
- 1 v 2 is last.
- Work duty is even (within one).
- The work team is preferably one that just played (it's already on
  the court) and doesn't play next.

For example, the pool of 5 comes out as: 1v3 (5), 2v4 (3), 1v5 (4),
2v3 (1), 4v5 (2), 1v4 (3), 2v5 (1), 3v4 (2), 3v5 (4), 1v2 (5).

`setWorkTeam` changes any assignment and refuses a team reffing its own
match.

**Courts and time:** not built yet (piece 7). Usually a pool sits on one
court ([Sportime][sportime]).

## Scoring — built (`scoring.ts`)

**Tom's rules:**
- Outdoor plays to **21**, indoor to **25**.
- Pool play is usually **one game** (21), or **two games** to 17–21.
- It's rarely a full match.
- Leagues may play best of 3 with all three played (21, 21, 15).

Research shows targets dropping as pools grow: one series plays 4-team
pools to 21, 5-team to 16, and 6-team to 15 ([City
Beach][citybeach]).

**What's built:**
- **A rule has two parts.** The match mode is either **set play**
  (every game counts, so a 2-game match can split 1–1) or **best of**.
  Then each game has a target, win by 1 or 2, and an optional cap.
- **`checkGame`** knows which scores can't happen:
  - 22–19 isn't a legal finish (the game ended at 21–19).
  - 24–21 isn't legal either (it ended at 23–21).
  - 25–24 is legal at a 25 cap.
- **`checkMatch`** totals games and points. It refuses games played
  after a best-of was decided, unless the rule says play all.
- **The director can override a game** stopped for time or weather. It
  is recorded as played even when the score isn't a legal finish.
- **Presets:** one game to 21, one game to 25, two games to 21, and
  best of 3 (21, 21, 15, capped 25, 25, 17).

## 3 · Standings and tiebreakers — next

**Standings record per team:**
- Matches won and lost.
- Games (sets) won and lost.
- Points scored and allowed.
- Head-to-head results.

**Default order (decided):**
1. Match record
2. Head-to-head, when exactly two teams are tied
3. Set %
4. Point differential
5. Coin flip

**Rules the engine has to get right:**
- **Three-way ties use the tied teams' games against each other**
  first. Once one team separates, the remaining two restart at
  head-to-head ([OVA][ova]; [NAIA][naia]).
- **Pools that play two straight games have no match record**, so
  ranking starts at set % ([OVA][ova]).
- **A withdrawn team's results are voided everywhere** (decided).
- **Playoff sets for ties exist** but are rare in adult rec ([USAV flow
  chart][usavtb]). They stay off by default.

The order is a **list the director arranges**, saved as a template. The
director can override a final placing by hand, with a note.

## 4 · From pools to bracket — next

| Preset | What happens | Seen in |
|---|---|---|
| **Everyone advances** | All teams go to one bracket, seeded by pool finish | [City Beach][citybeach]; [NIT][nit] |
| **Top N to Gold, rest to Silver** | e.g. top 2 per pool to Gold, others to Silver | [USAV Beach Tour][usavfaq] |
| **Upper / lower (Tom)** | Top 2 per pool to the upper bracket, bottom 2 to the lower | Tom, 19 Nov |
| **Top N only** | e.g. top 2 per pool to semifinals; others done | [FitFest][fitfest] |
| **Crossover round** (**on by default** for two pools of 4) | Same-place teams from paired pools play each other (2A v 3B…); winners move up a flight, losers down | [Sportime][sportime]; [AZ Region][azr] |
| **Second round of pools** | Re-pool by finish, then bracket | [AAU][aau]; [NCVA][ncva] |

**Seeding the bracket from pools** ([Seeding][seedwiki]; [Smash
pools][ssb]):
- **Cross the pools.** 1A plays 2B and 1B plays 2A.
- **Same-pool teams go on opposite halves.** A first-round pool rematch
  is allowed only when it can't be avoided (decided).
- **Order same-place finishers** by record, then by the original seed
  ([USAU][usau]).
- **Byes go to the top seeds** ([pickleball.com][pbseed]).
- **Reseeding between rounds** is an option, off by default.

The director can drag any team to any bracket slot before the first
bracket match starts.

## 5 · Brackets — next

| Type | How it works |
|---|---|
| **Single elimination** | Lose once and you're out. The adult default ([AAU][aau]) |
| **+ 3rd-place match** | Optional |
| **Double elimination, true (default)** | Winners and losers brackets. If the losers-bracket team wins the final, an **"if" match** decides it ([R2 Sports][r2]) |
| **Double elimination, one final** | No "if" match ([Wikipedia][dewiki]) |
| **Double elimination, hybrid** | The winners bracket decides 1st and 2nd; the losers bracket decides 3rd onward ([R2 Sports hybrid][r2h]) |
| **Consolation** | First-round losers play a separate bracket ([pickleball.com][pbformats]) |
| **Gold / Silver / Bronze; upper / lower** | Separate brackets by flight, fed from pool finishes |

**Bracket work teams** are usually the loser of an earlier match
([USAV club bracket][bracket8]). The director reassigns them freely,
for example to let a travelling team go home.

**Edits during the event:**
- Change any unplayed matchup.
- Mark a forfeit or no-show.
- Shorten scoring for the remaining rounds.
- Drop the "if" match.
- Move a match to another court or time.

## 6 · Leagues reuse the same pieces (Tom)

- **Match play:** best of 3, all three played (21, 21, 15). Built as a
  preset with "play all".
- **Set play:** one or two sets against one team, then the same against
  another.

---

## Build order

1. ~~Scoring rules and match results~~ **built 19 Nov**
2. ~~Pool splitting~~ **built 19 Nov**
3. ~~Round-robin orders with work teams~~ **built 19 Nov**
4. **Standings and the tiebreaker chain**, director-ordered, with
   overrides, notes and withdrawal voiding
5. **Advancement presets**, crossover on by default
6. **Bracket generators:** single, double (true by default), hybrid,
   consolation, byes, cross-pool placement, rematch avoidance
7. **Time and courts**

Then the database tables (tournament → divisions → pools → teams →
matches → games), then the director's screens.

---

## Sources

[club]: https://cdn4.sportngin.com/attachments/document/86da-3454425/Welcome_to_club_volleyball.pdf
[tidy]: https://tidyhq.com/blog/volleyball-game-day-experience-guide-us
[usavbt]: https://usavolleyball.org/wp-content/uploads/2025/07/2025-USA-Volleyball-Beach-Tour-National-Championship-Manual.pdf
[spike]: https://tournaments.spikeball.com/pages/premier-pro-pools
[sportime]: https://www.sportimeny.com/gallery/vbc_tourney_indoor/1134.pdf
[citybeach]: https://form.jotform.com/202305656802147
[usavtb]: https://usavolleyball.org/wp-content/uploads/2022/06/Tie-Breaker-Flow-Chart-NEW-FINAL-1.pdf
[ova]: https://cdn3.sportngin.com/attachments/document/53ef-1589665/Tie_Breaking_Procedures_2024.pdf
[naia]: https://www.naia.org/sports/wvball/2016-17/releases/20161201ihnpp
[nit]: https://volleyball.exposureevents.com/assets/files/425990.docx
[usavfaq]: https://usavolleyball.org/compete/usavolleyball-beach-tour/beach-tour-faq/
[fitfest]: https://busfin.osu.edu/sites/default/files/documents/2025%20FitFest%20Volleyball%20Schedule.pdf
[azr]: https://www.azregionvolleyball.org/news_article/show/1148238
[aau]: https://aausports.org/beach-volleyball/definitions-formats
[ncva]: https://ncva.com/downloads/2024_BayView_Flowchart_14B.pdf
[seedwiki]: https://en.wikipedia.org/wiki/Seeding_(sports)
[ssb]: https://www.ssbwiki.com/Seeding
[usau]: https://play.usaultimate.org/events/College-Terminus-2015/Rules
[pbseed]: https://pickleball.com/docs/en/article/how-events-are-seeded-in-pickleball-tournaments-pt.html
[r2]: https://r2sports.com/linkGallery/double-elimination-brackets.asp
[r2h]: https://www.r2sports.com/site/r2doubleEliminationHybrid.asp
[dewiki]: https://en.wikipedia.org/wiki/Double-elimination_tournament
[pbformats]: https://pickleball.com/docs/en/article/what-are-the-different-pickleball-tournament-formats.md
[bracket8]: https://cdn4.sportngin.com/attachments/document/7c10-1630143/8_team_bracket_Club_Div.pdf
