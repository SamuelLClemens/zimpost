# Sports score source (sub-session 21, E0)

Checked 2026-12-04. Question: is there a free score source the Sports card (E1) can use? Answer:
**yes, for the first version: TheSportsDB free tier through `/api/sports`, with a scheduled
"round" fetch for scores. Live scores are not possible for free.** Display terms for a shared or
public use go to the internal legal contact (see "Owner decisions").

## Candidates, measured

| Source | Terms read | Free limits measured | Verdict |
|---|---|---|---|
| TheSportsDB v1, test key `123` | `thesportsdb.com/docs_terms_of_use.php` (updated 2026-11-26) | 30 requests per minute (pricing and docs pages agree). Next and past event calls return 1 row. A round call returns 10 rows with final scores. A day call returned 3 rows, no scores. Status field `NS` or `FT`. No live scores (2 minute livescore is the $9 tier) | **Use for v1** |
| football-data.org v4 | `football-data.org/about` (Terms and Conditions, effective 2018-06-01) and `/pricing` | Free: 12 competitions, scores "delayed", 10 calls per minute. A call without a key returns 403, so an owner key is needed | Second choice, soccer only, needs an owner step and an attribution line |
| ESPN site API (`site.api.espn.com`) | No developer terms found (`espn.com/apis/devcenter` is 404) | Returned 7 Premier League events with status, no key, `access-control-allow-origin: *`, `cache-control: max-age=3` | **Not used**: undocumented and unlicensed, so no right to rely on it. Revisit only if a legal answer allows it |

API-Football was not measured: its pricing page returned 403 to an automated request.

## Why TheSportsDB for v1
- Covers many sports and leagues in one shape (`strSport`, `idLeague`, `strHomeTeam`, `strAwayTeam`,
  `intHomeScore`, `intAwayScore`, `strStatus`, `strTimestamp`). One adapter serves every sport card.
- Terms say the API data may be copied, modified and shown, attribution optional but welcome.
  Free use is "for your development projects" and bars publishing to an app store. A PWA served
  from `zimpost.com` is not an app store release; the owner confirms this reading (decision 1).
- The old public key `3` is disabled; the new test key `123` is public and shared. It is fine for
  measuring, but a shared key can be throttled. A personal free key (sign-up) is an owner step.

## Limits that shape the card
- Free calls return few rows (1 next, 1 past, 3 per day). The useful free call is "round" or
  "season" for a league: 10 rows with scores. The card therefore shows **last round results and
  the next fixture**, not a live ticker.
- Scores are not live. Show "Final", "Scheduled" and the kick-off time only. Label every card
  "Scores may be delayed" (same standing-line style as the Stocks card).
- 30 requests per minute is shared by every user of one key, so calls go through `/api/sports`
  with edge caching (about 10 minutes for results, 1 hour for fixtures), never from the phone.
- Team and league badges: artwork carries a `strCreativeCommons` flag. Unknown or empty means it
  must not be shown publicly. v1 shows text only (team names, scores), no badges, until a
  cleared-image rule is written.
- Team art: the card shows our own hand-written drawings for the English Premier League clubs of 2026-27
  (`site/js/lib/team-art.js`): everyday objects with no link to a club's badge, mascot or nickname. No
  logo or badge is shown. `TEAM_ART = false` in `js/lib/sports-data.js` turns all of it off. A promoted
  club has no drawing until one is added and keeps the colour mark.
- NFL team art (`site/js/art/nfl.js`, 2027-01-02): our own helmet in team colours with the team
  name's initial or our own picture of the name.
  The 32 names match TheSportsDB league 4391 answers read on 2027-01-02. Nobody has compared the drawings
  with the clubs' official marks, and this is not a trademark check.
- The league or team the owner follows is typed on the phone and sent in a POST body, never a
  query string or file (PLAN data rule).

## Owner decisions needed
1. Confirm that "free tier, no app store" covers a private PWA for the household. Sharing the
   card beyond the household: ask the internal legal contact (legal, display terms).
2. Optional: create a personal free key at TheSportsDB (owner step, key stored as a Cloudflare
   Pages secret `SPORTS_KEY`, never in the repo). Until then the card may use the public test key.
3. Whether to pay $9 per month for 2 minute livescores later (not recommended for v1).

## Sources (links)
- https://www.thesportsdb.com/docs_terms_of_use.php
- https://www.thesportsdb.com/pricing and https://www.thesportsdb.com/documentation
- https://www.football-data.org/pricing and https://www.football-data.org/about
- https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard (response and headers)

Three independent sources agree on the free-tier shape (delayed or no live scores, small limits).
The ESPN row is observed behaviour only, not a licence, and is labelled so.
