# Handoff: 2026-12-04

## Earlier (summary, details in git)
- Slices 1 to 3, 2b, 5, 8, 13, 14, 15 and the rain strip are merged (see `git log`). GitHub Actions
  has never run in this repo: guards run locally only. Owner iPhone install proof: still NOT done.

## Shipped today: slice 9, news core (branch `feat/9-news`, PR open, not merged)
- Server: `functions/api/news.js` (body `{feeds:[ids]}`, 1 to 12, unknown id 400, 15 min edge cache
  per feed id), `functions/api/places.js` (GDELT place stories, POST body only, cache key is a
  SHA-256), `functions/_lib/upstream.js` (https only, host check on every redirect hop, 8 s, 1 MB,
  generic User-Agent), `functions/_lib/feeds.js` (40 feed allowlist). Same app-key guard as the rest.
- Client: `js/widgets/news.js`, `lib/news-feed.js` (RSS, RDF, Atom; text only; links must be https
  on the outlet's domain), `lib/news-label.js` (source label sheet), `lib/news-sources.js`
  (catalogue), `css/news.css`, news icon. Core: `cards.js` gives widgets that ask (`needs:
  ["places"]`) a read-only list of place ids and names; `store.js` SCHEMA 8 adds the card once.
- Card: newest 3 stories per outlet (18 at most), headline verbatim, summary about 200 characters,
  link out, no logos, no publisher photos, label sheet, "Done for today" end, stories kept on the
  device. Without the app key: a calm "Add the app key in Settings" with an Open Settings button.

## Verified
- `scripts/test_news.js` (jsc, stand-ins): 405, 401, 400 paths, redirect refusal, cache, GDELT busy.
  `check.py` all ok. Headless Chrome over CDP on a local serve, `/api/*` answered from saved real
  feeds by the driver: 375 and 1280 px, light and dark, page width equals viewport, no images, no
  key state shown. All 8 sample feeds parse with 0 dropped stories.
- NOT verified: a Pages preview deploy, the live edge cache, GDELT (it answered 429 on every probe
  from this Mac, so its JSON shape and the `domain:` operator are unverified), the owner's iPhone.

## Open decisions (need the owner)
1. Add `APP_KEY` as a Cloudflare Pages secret and type it once in Settings (owner step).
2. Schema step 8 is idempotent; if the calendar session also claims 8, whichever merges second keeps both.

## Next session prompt
> Model: Sonnet. Effort: medium. Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md, `docs/news-design.md` sections 2 and 3 (slice 9b).
> Check the preview first: `curl -X POST` of `/api/places` with the key shows GDELT's real shape.
> Then build 9b: grouping ("Reported by N", "Single source so far"), More and Less like this, Why.
> Out of scope: search (9c), saved (9d), foreign sources (9e), compare (9f), place context (10).
