# ZP-M5: "add an event" next to Google Calendar (2026-12-15)

Script: `scripts/browser/measure_add_event.py` (real taps and typing over DevTools, 375 x 812, synthetic data, local copy of `site/`).
Screens (375 px): `docs/proof/zp-m5/add-*.png`. Machine time is not human time; the human figure below is ESTIMATED.

## Leader: Google Calendar
- Published steps (one help article, three platform views: web, Android, iPhone): Create, Event (or tap an empty slot), type a title, Save = 3 taps plus typing. Source count 1, so every Google value below is ESTIMATED. The article does not state title focus, an "Event saved" message, a new-event link, or a discard question: "not stated".
- No signed-in screenshot of Google Calendar: it needs the owner's sign-in, which is never typed here. No bot check was met. Reference screenshots of the leader are therefore missing; the leader is scored from its published steps only.

## Measured on Zimpost (375 px, after this slice)
| Path | Taps | Typing bursts | Machine ms | Result |
|---|---|---|---|---|
| Title only | 2 (round "+", Save) | 1 | 183 | saved, title had focus on open |
| Title and a time | 3 | 2 | 81 | saved |
Human time, ESTIMATED (0.8 s per tap, 0.25 s per character, title of 7 characters, 1 s reading): title only about 4.4 s; under 15 s. Leader: 3 taps, about 5.2 s by the same rule.
Smallest tap target on the path: 44 px. No sideways scroll (375 of 375). The form opens on the selected day; Save is on the first screen with More options folded.

## The 10 points
Results per point are kept private.

1. Under 4 taps to a saved titled event
2. Title first, focused on open
3. Opens on the selected day
4. Save visible without scrolling, extras folded
5. Wrong input: message and typed text kept
6. Wrong input: focus moves to the field, field marked invalid
7. After Save: a confirmation with Undo
8. Cancel with typed text does not lose it
9. A reload keeps the draft
10. A link opens the add form
Score: [score kept private]. C11 and C12 stay ESTIMATED until the owner uses it on the iPhone.
Back while the form is open: the address stays `#/calendar` and the form with its text stays (nothing lost).

Open: a link does not open the add form (`#/calendar/add` shows the calendar only). Left open: low gain.
