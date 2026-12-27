# Sports card design: graphs, stats, spreads and consensus (extends E0)

Checked 2026-12-04. Extends `docs/sports-source.md`. Design only, no code. Owner request: a fun,
graph-heavy card with team and player stats, point spreads and odds shown as information, and
pick'em and fantasy data.

## Design rules (fixed)
- The card shows data and third-party consensus, each with **provider and "as of" date**.
- It never makes its own pick, bet, parlay, fantasy lineup or recommendation, and never ranks.
- It never links to a betting site or affiliate. Provider `links` fields are dropped by the
  server before the response is stored or sent.
- Standing line on any card with lines: "Information only, may be delayed. Not betting advice."
- Betting lines are hidden behind a switch that is off by default until the legal question below
  is answered. Everything else (scores, standings, form, player stats) works without it.
- Followed teams and players are typed on the phone, sent in a POST body, never in a URL or file.

## OPEN LEGAL QUESTION (for the internal legal contact; not answered here)
May the app display betting lines (point spread, total, moneyline) from a third party as
information? Does that require age gating (for example 18 or 21 plus) or region gating, given
that the household may include minors and users in different countries? Is attribution to the
line provider enough, and does the answer change if the card is ever shared outside the
household? Until answered: lines stay off by default, and no child profile sees them.

## Sources measured, keyless

All rows are keyless HTTP GET, measured 2026-12-04. "Terms" says what was found, not a legal
reading.

| Need | Source and endpoint | Measured | Terms found |
|---|---|---|---|
| Schedules, scores, odds, standings, player stats, many sports | ESPN site API: `site.api.espn.com/apis/site/v2/sports/<sport>/<league>/scoreboard`, `.../apis/v2/sports/<sport>/<league>/standings`, `site.web.api.espn.com/.../summary?event=ID`, `.../athletes/ID/gamelog` | NFL scoreboard 14 events. NBA standings 165 KB. Game log 224 KB. Summary 151 KB with blocks `odds`, `pickcenter`, `predictor`, `lastFiveGames`, `againstTheSpread`, `injuries`, `leaders`. No key, CORS open, `max-age=3` | **None published** (developer page 404). Unofficial. Treat as unlicensed |
| Spread, total, moneyline | ESPN scoreboard `competitions[0].odds` and summary `pickcenter` | Scheduled NFL games carried provider DraftKings, `details` "DET -5.5", `overUnder` 54.5, `spread`. The finished game had no odds. `pickcenter.links` holds provider links: must be stripped | Third-party line, shown only as "DraftKings line, as of date" |
| Public consensus | ESPN summary `predictor` ("Matchup Predictor": home 19.5, away 80.3 game projection) | Present for a scheduled game. `winprobability` was empty before kickoff | ESPN's own model, labelled "ESPN projection", not our pick |
| Pick'em percentages | No keyless source found. ESPN's pick'em game is not in the site API summary keys | Not available | **Not possible for free** as a consensus number. Fallback: show the user's own picks typed by them (their data, not advice) |
| Fantasy data | Player game logs and season stats from ESPN (above); NHL and MLB stats below. Fantasy points, ownership and projections: none keyless | Stats yes, fantasy projections no | Show raw stats only. No projections, no start or sit |
| NHL schedule, scores, standings, player stats | `api-web.nhle.com/v1/standings/now` (follows a 307 redirect), `.../club-schedule-season/<team>/now` | Standings: 32 teams, 58 KB | No terms found. Unofficial |
| MLB schedule, scores, standings, stats | `statsapi.mlb.com/api/v1/schedule`, `.../standings` | Schedule 262 B for an off-season day. Standings 81 KB. CORS open, `max-age=20` | Copyright text at `gdx.mlb.com/components/copyright.txt`: "Only individual, non-commercial, non-bulk use of the Materials is permitted". Personal use only, no sharing |
| Formula 1 | `api.jolpi.ca/ergast/f1/current/driverStandings.json` | 200, 25 drivers, 11 KB | Community mirror of Ergast; no terms read, limits not found. ESTIMATED: fair use, cache hard |
| Many sports, simple | TheSportsDB free (see `docs/sports-source.md`) | Round call 10 rows with scores | Terms read, free tier fine for development, no app store |

### What this means
- **Licensed and safe now:** TheSportsDB (scores, schedules, standings by round), plus football-data.org
  with an owner key. Neither gives odds or player stats beyond basics.
- **Rich but unlicensed:** ESPN, NHL and MLB endpoints give everything the owner wants, including
  odds and a projection. They have no published terms for apps (MLB's text allows personal,
  non-commercial use only). Use for the owner's own device first; **do not expose them to other
  household members or the public until the legal answer and, ideally, written permission.**
- All third-party calls go through `/api/sports` (host allowlist, edge cache, no body logging,
  strip `links` and logos that point to betting brands). Cache: scores 1 to 10 minutes by game
  state, odds 10 minutes, standings 1 hour, game logs 1 hour.
- Failure is graceful: each panel shows "Not available right now" and the rest keeps working.
- Fewer than three independent sources agree on ESPN, NHL and MLB terms (none published), so the
  licence status is **ESTIMATED: unlicensed, personal use only**.

## Graph plan (small SVG drawn in the repo, no chart library, no CDN)
One helper `js/lib/svgchart.js` builds SVG strings with `createElementNS`; no inline styles,
colours from `css/tokens.css` (3:1 against the card, never colour alone: marks also differ by
shape or label). Each chart has a text summary for screen readers and honours reduced motion.

| Chart | Data | Shape | Notes |
|---|---|---|---|
| Form, last 10 games | Per team game list (result, score) | Row of 10 bars: height = margin, up for win, down for loss, label W/L/D | Works for every sport |
| Spread against result | Closing line vs final margin, last 10 games | Dot per game: line on one axis, result on the other, a zero line, dots coloured by covered or not and shaped differently | Shown only with lines switched on. Shows history, never a prediction |
| Standings movement | Rank by week or round | Slope or step line, one highlighted team, others grey | Needs stored history; start with current table plus a "since last visit" arrow |
| Points trend | Team points for and against by game | Two small lines with a shaded gap | Sparkline size, 375 px wide |
| Player game log | Last 10 games for one stat (points, goals, yards) | Bar sparkline with season average line | From athlete game log |
| Season split | Home vs away, win percentage | Two horizontal bars | Plain counts beside the bars |
| Projection bar | ESPN predictor | One split bar "Away 80.3 / Home 19.5", labelled "ESPN projection, as of date" | Not our pick |

Fun without advice: streak flames for win runs, "biggest comeback", "closest finish", rivalry
head to head from `lastFiveGames`. All derived from facts already fetched.

## Build order (after the owner and legal answers)
1. E1 card: schedule and score list plus form chart, TheSportsDB only (licensed).
2. Standings table and points trend.
3. Player card with game-log sparkline (needs a source decision).
4. Lines panel and spread-against-result chart, only after the legal answer.

## Owner decisions
1. Is the ESPN, NHL and MLB personal-use route acceptable for the owner's own device while
   unlicensed? (Recommended: yes for the owner only, off for other members.)
2. Which sports first? Needs a typed list on the phone.
3. Legal question above to the internal legal contact.
4. Whether to ask ESPN, NHL or MLB for written permission (owner or legal contact decides).

## Sources
- https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard (odds block, headers)
- https://site.web.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=ID (pickcenter, predictor)
- https://api-web.nhle.com/v1/standings/now
- https://statsapi.mlb.com/api/v1/schedule and https://gdx.mlb.com/components/copyright.txt
- https://api.jolpi.ca/ergast/f1/current/driverStandings.json
- https://www.thesportsdb.com/docs_terms_of_use.php and https://www.football-data.org/pricing
