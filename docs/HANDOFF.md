# Handoff: 2026-12-03

## Earlier (summary, details in git)
- Slices 1 to 3 merged (PRs 7, 11): shell, weather by typed city, Settings, self-update, tokens and
  contrast guard, widget core with card shell and minimize. Owner redirect (PR 12): 2b, then 5,
  then calendar 13a to 13c (PLAN decisions 28, 29, section 10 build order).
- GitHub Actions has never run in this repo: guards run locally only. Owner settings item.
- Owner iPhone install and update proof: still NOT done.

## Shipped
- Slice 2b, logo palette | `feat/2b-logo-palette` (deleted) | PR 13, merge `10fbd89`,
  live version `bd0913a9db`.
- Owner picked option A from three pictures of the real Today screen (A cream day and ink night
  with a sunflower Today stripe, B ink always, C sky blue Today stripe).
- `css/tokens.css` (same names), `theme-color` metas, `manifest.webmanifest` colours,
  `check_contrast.py` (adds action fill on the page), PLAN section 7, CLAUDE.md look line.

## Verified
- `python3 scripts/check.py`: parse, size, bytes, manifest, secrets, contrast all ok. Lowest pairs:
  light action fill `#D45F00` on page 3.50:1, light today stripe `#9C6A00` on page 4.26:1, dark
  money stripe `#5C7BE0` on card 4.07:1, light on-accent 4.76:1.
- Headless Chrome CDP, 375 and 1280 px, light and dark, Today and Settings, next to the logo:
  page width equals viewport in every view. Cloudflare Pages check passed on PR 13.
- Live: `zimpost.com/asset-manifest.json` serves `bd0913a9db`; live `tokens.css` and metas carry
  `#FFF3D6` and `#0F1420`.
- Not verified: owner's iPhone (light and dark, Home Screen splash colour).

## Not done / known issues
- Home Screen icons in `site/icons/` were not checked against the new ground | out of 2b scope.
- Owner approval on zimpost.com itself (PLAN 2b done criterion) | owner to look on the phone.

## Open decisions (need the owner)
1. Approve palette A on the phone at zimpost.com | recommended: approve.
2. PLAN section 12 items (font, admin sight of a child's space, invite codes, work calendar
   policy) | recommended: decide at the slice that needs each.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for slice 5: port ALL of Mekonging's weather
> (now, hourly, 7 days, multi-model forecast and its source switch) from `Mekong/js/weather.js`
> and its screen into the weather widget, in the logo palette tokens.
> Done when: the Today weather card shows everything Mekonging's weather shows, at 375 and
> 1280 px, light and dark, guards green, live on zimpost.com.
> Out of scope: calendar (13a to 13c), move and edit (slice 4), sync.
