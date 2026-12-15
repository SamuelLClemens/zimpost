# ZP-UI7 look checks: Settings, Tools and Checkup (2026-12-15)

The restyle shipped on 2026-12-12 (`docs/design-large-update.md`, "Shipped, ZP-UI7"). This slice re-measured it on current main, after ZP-C12b (spacing guard, pressed state) and ZP-C13, and changed no shipped file.

Proof: `scripts/browser/test_settings.py` (headless Chrome over CDP, synthetic data), screens in `docs/proof/zp-ui7/` (375 light, 375 dark, 375 Hebrew `dir=rtl`, 1440).

| Run | Checks passed |
|---|---|
| 375 px light, insets 47 and 34 | 56 of 56 |
| 375 px dark | 32 of 32 |
| 1440 px | 32 of 32 |
| 375 px Hebrew, right to left | 32 of 32 |

Each run covers Settings, all five Tools tabs and Phone Checkup: no sideways scroll, 0 overlapping text, every control at least 44 x 44, lowest text at least 4.5:1, every More link at least 44 px, Checkup policy line unchanged (`connect-src 'self'`).

The ZP-M5 / C12b points that apply to these screens:
- One spacing scale: guarded by `check_spacing.py` (passes on main).
- Colour order: orange is the only action colour, no red outside danger; guarded by `check_contrast.py`.
- Pressed state: global rule (`filter: brightness(.9)`), covers every button and chip here.
- Loading shapes: not applicable (Settings, Tools and Checkup draw from local data, nothing waits on the network).
- Wrong input and focus: the Tools fields and the Checkup numbers keep typed text; covered by existing checks.

Seen on the screens, left alone (low gain, no owner need): the Tools page shows a "Settings" chip while the header also has a Settings link.
Not verified: iPhone Home Screen and VoiceOver (owner desk, ZP-PHONE), a real Hebrew string file (ZP-I18N2).
