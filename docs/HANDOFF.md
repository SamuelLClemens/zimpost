# Handoff: 2026-12-03

## Earlier (summary, details in git)
- Slices 1 to 3 merged (PRs 7, 11): shell, weather by typed city, Settings, self-update, tokens and
  contrast guard, widget core with card shell and minimize. Owner redirect (PR 12): 2b, then 5,
  then calendar 13a to 13c (PLAN decisions 28, 29, section 10 build order).
- GitHub Actions has never run in this repo: guards run locally only. Owner settings item.
- Owner iPhone install and update proof: still NOT done.

## Shipped today
- Slice 2b, logo palette | PR 13, merge `10fbd89`. Owner picked option A (cream day, ink night,
  sunflower Today stripe). `css/tokens.css`, `theme-color` metas, `manifest.webmanifest`,
  `check_contrast.py`, PLAN section 7, CLAUDE.md look lines.
- Slice 13a, calendar design | PR 15, merge `922df57`. `docs/calendar-design.md`: what to port from
  Mekonging's calendar, Connect (Google and Microsoft sign-in, tokens on the phone), Show only
  (secret ICS link in a POST body), threats, owner setup list (K1, K2, S1, S2, W1, W2, G, M steps),
  done criteria for 13, 13b, 13c. Five facts are marked unverified, each with a check in a later slice.
- Slice 5, Mekonging weather port | PR 16, merge `1ece7f5`, live version `64e02a82f0`. Now reading
  (feels like, humidity, dew point, wind, gusts, rain, cloud, pressure), sun and moon, air quality,
  UV, 24-hour ring with six measures, 7-day list with the model switch (Avg, ECMWF, GFS, ICON, UKMO).
  Owner confirmed (2026-12-03): keep emoji icons; ring colours stretch over the day's own range.

## Verified
- 2b: `python3 scripts/check.py` all ok; CDP at 375 and 1280 px, light and dark; live tokens carry
  `#FFF3D6` and `#0F1420`.
- 5, live on zimpost.com with a public sample city (London), headless Chrome over CDP: version line
  `64e02a82f0`; page width equals viewport at 375 (light and dark) and 1280; every section above
  renders with live Open-Meteo data. `site/asset-manifest.json` on `main` equals the live version.
- Not verified: owner's iPhone (palette A, Home Screen splash colour, weather card on the phone).

## Not done / known issues
- Home Screen icons in `site/icons/` not checked against the new ground.
- Cleaned on 2026-12-03 (owner approved): worktree `zimpost-5-weather`, branches
  `feat/5-weather-port`, `docs/handoff-session-board`, `design/logo-options`. PR 14 is replaced
  by this handoff; close it and delete `docs/handoff-2b`.

## Open decisions (need the owner)
1. Approve palette A and the weather card on the phone at zimpost.com | recommended: approve.
2. Work calendar: ask IT (setup step W1) | needed before the work calendar in 13 or 13c.
3. PLAN section 12 items (font, admin sight of a child's space, invite codes) | decide at the slice.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md, docs/HANDOFF.md and `docs/calendar-design.md` sections 1, 3, 4 and 6 (slice 13).
> Run /slice for slice 13: the merged calendar card, Mekonging style. Port the views, the event
> form and reminders from Mekonging into `js/widgets/calendar.js` (logo palette tokens); own
> events in a `log` piece; "Show only" Gmail and Outlook links through `functions/api/calendar.js`
> (POST body, app key, host allowlist); Settings > Calendars and Settings > App key.
> Done when: the six done items in `docs/calendar-design.md` section 6 (slice 13) hold, at 375 and
> 1280 px, light and dark, guards green, live on zimpost.com. The owner pastes the links and the
> key; Claude never sees them.
> Out of scope: sign-in (13b, 13c), move and edit (slice 4), sync.
