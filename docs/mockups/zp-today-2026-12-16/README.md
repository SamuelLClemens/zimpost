# Zimpost Today: three picture mock-ups (ZP-MOCKUPS-1, 2026-12-16)

**Open this first:** `contact-sheet.jpg` (A, B and C side by side).
Dark look of the recommended one: `b-375-dark.jpg`.
These are pictures only. Sample data, made-up tasks. No app code was changed.

## What changes in all three
- Today is ranked: **Now**, **Next**, **Later**. The most important thing comes first.
- Later is folded under one line with a count. Nothing is thrown away: tap the line and everything shows.
- Every card stays one tap away.
- One set of line icons, drawn the same way as the tab bar. No moon emoji.
- Round 44 px ticks. Every button and field is at least 44 px (measured: 0 under 44 px in all three).
- Drop-down and date fields now look like the other fields (same colours and corners).
- The footer has fixed height, so the page does not jump when it loads.
- Calm rules kept: no streak, no loss counter, no red "missed" state.
- Reduced motion: nothing fades or slides, lists open at once (note shown at the bottom of each page).

## What stays
Cream and ink colours, the four colour bands, orange for the main button, the real dark look, the tab bar, and the card colours by group.

## The three
| | Page height (Later closed / all open) | Controls under 44 px | One line pro | One line con |
|---|---|---|---|---|
| **A. Conservative** | 1,296 px / 2,164 px | 0 | Smallest change: same cards, only ranked and folded. | Still long when open (over the 2,000 px goal) and still dense. |
| **B. Focused** (recommended) | 1,376 px / 1,890 px | 0 | One clear thing to do now, big type, calm. | Cards become small tiles, so a card is one tap further from its full view. |
| **C. Bolder** | 1,476 px / 1,990 px | 0 | Quick add bar: type "Dentist Friday 9am" and see it understood. | Most to build; the sentence reader is new work and can misread. |

Measured with headless Chrome at 375 px, 2026-12-16 (`measurements.json`). "All open" means every fold opened.

## What I recommend: B
It fixes the main finding of the audit (12 equal cards, 10,526 px long) with the clearest first screen, and it fits under 2,000 px. C is B plus extras; add C's quick bar later as its own slice once B is liked.

## What each would need to build
- **A:** a ranking rule for cards (which card is Now, Next, Later), a fold for Later, new icons and field styles. Smallest slice.
- **B:** everything in A, plus a "Now" picker (first open task or event), a Next list of two, a "Later this week" list of tasks and events, and a tile view of the cards. A medium slice.
- **C:** everything in B, plus a text reader for dates and lists (with the date and list pickers as fallback), a live preview line and a day summary line. Two slices.

## Files
`a.html`, `b.html`, `c.html` (open in a browser at phone width), `*-375.jpg` (closed), `*-375-expanded.jpg` (all open), `contact-sheet.jpg`, `tokens.css` (copy of the real tokens), `mock.css`, `build.py` (makes the HTML), `render.py` (makes the pictures).
