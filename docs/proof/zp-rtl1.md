# ZP-RTL1: home text overlaps under right-to-left

Measured on the Mac (Chrome 158, headless, 375 px, page clock and UTC zone pinned), `scripts/browser/test_rtl.py` counting, every pair listed.
Screenshots read: the Hebrew home at both instants (week grid, month grid, News card).

## Before (text overlap, home; "RTL-only" = pairs RTL has and LTR does not)

| Instant | Font | LTR | RTL | RTL-only pairs listed |
|---|---|---|---|---|
| Fri/Sat 2026-12-12 03:30 UTC | normal | 113 | 111 | 4 |
| Sat 2026-12-12 10:00 UTC | normal | 107 | 111 | 10 |

## Every RTL-only pair, looked at on the screen

| Row (card) | Pair | Real or artefact | Cause |
|---|---|---|---|
| Calendar month header | "No groups yet." x "December 2026 Kislev" | artefact | text inside a closed `<details>` ("Layers"): boxes keep a size, nothing is painted; the words are not on the screen |
| Calendar week grid | hour labels 02, 03, 04, 06 x month cells 27, 14, 4, 21, 28, 18 | artefact | hour labels scrolled out of the 10:00 window of `.cw-scroll`: cut away by the scroll box, but their layout boxes lie over the month grid above |
| Calendar week grid | 18, 19 x "December 12", moon | artefact | same: labels below the window, over the text under the grid |
| News | "Rates By Exchange Rate A" x "Topic", "Saved (0)" | artefact | text in the closed "Filters and sources" `<details>` |

No pair was words on top of words. The Saturday rows only add more week-grid hour labels outside the window.

## Fix

Counting only (`test_rtl.py`, `painted()`): a text box is not counted when an ancestor hides it (closed `<details>` body, `content-visibility: hidden`, or a scrolling or clipping ancestor whose box does not contain it). A control (two injected overlapping paragraphs) is still counted: 1. No CSS or widget change was needed, so the look is unchanged.

## After (text overlap, home)

| Instant | Font | LTR | RTL |
|---|---|---|---|
| 03:30 UTC | normal | 0 | 0 |
| 10:00 UTC Saturday | normal | 0 | 0 |
| 03:30 UTC | monospace + 0.08em letter spacing | 0 | 0 |
| 10:00 UTC Saturday | monospace + 0.08em letter spacing | 0 | 0 |

Tap areas (141), clipped (8) and overflow (0) are equal in LTR and RTL at both instants (pre-existing tap-area overlaps are the same in LTR, not part of this slice).
Guard: home is measured at both instants, limit "RTL adds 0". Added test time: about 5 s (full file 17.8 s on the Mac).
Not verified: a real phone, a native Hebrew reader, the 320 px width with the wide font on this page (375 px only).
