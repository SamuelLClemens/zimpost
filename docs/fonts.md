# Typeface files in the app (ZP-RD2-1b)

Fraunces draws the display type (the Zimpost name, the date and the Now title on Today, a few page titles). The
file is part of the app, so no other site is called when the page opens. It is cached offline with the release.
If it cannot load, the system serif draws the same words.

Owner approval: by form on 2026-12-23, for these two files. A new or changed font file needs a new yes before
the download and a new row here.

| File in `site/fonts/` | Source | Bytes | SHA-256 |
|---|---|---|---|
| `fraunces-latin.woff2` | https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2 (Google Fonts, version 40, Latin letters, weights 600 to 700, optical sizes 9 to 144) | 67,148 | `a13be4a478091af9a71cf3dbeef2c8e94ef1f7a4e26cea745eb1cb9114faae98` |
| `fraunces-latin-ext.woff2` | https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxCFTeP2Xz5fU8w.woff2 (same source and version, Latin-ext letters such as Polish and Czech) | 59,344 | `5a2abd49b2fa1aa3bf5453983e30635f1da81a91f62b0ab1011bd8cef4b662ce` |
| `OFL.txt` | https://raw.githubusercontent.com/google/fonts/main/ofl/fraunces/OFL.txt (SIL Open Font License 1.1, the licence the file states) | 4,391 | `bdf4c22802eaf804f998195871c6b8938aac2ac14b2d78a8bd66a6f1eced833b` |

Budget: `FONT_BUDGET` in `scripts/check_budget.py`. Screen test: `scripts/browser/test_font.py`.
The record of what the source pages say is not legal advice.
