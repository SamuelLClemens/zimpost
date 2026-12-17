# Redesign mock-ups, 2026-12-17

Open `index.html` in any browser, on a phone, an iPad or a computer. Everything can be clicked.
All names, places, prices and stories are invented. Nothing is saved. It is not the real app.

| Button at the top | What it is |
|---|---|
| **A** Dashboard (recommended) | Everything on one page, in cards of different sizes |
| **B** Front page | Your own morning newspaper |
| **C** Family board | The family's day comes first |
| **Family screen** | The shared iPad on the wall, the same in all three |

## Try this
1. Tap any card. A full page opens. Tap **Home** to come back to the same place.
2. Tap **Edit** on Home. Move a card, change its size (S, M, L), remove it, add it back.
3. Tick a task. It gets a postmark. **Undo** takes it back.
4. Open **News**, then a story. One story has a map, one has a drawn tile, for when no free photo exists.
5. Open the **Family screen**, tick something, and say who did it. Then try **Guest view**.
6. Turn the iPad. Both ways work.

## What is only drawn here
- Pictures are drawings. In the real app they are free-licence photos with a credit, or our own maps.
- The full page of some cards (Notes, People, Sport, Tools, Habits, Dinner) shows a short version.
- "Edit" on a full page shows a note instead of the real settings form.

## Files
| File | What |
|---|---|
| `index.html` | The mock-up, one file, no network |
| `src/`, `build.py` | The parts it is built from (`tokens.css` is a copy of the app's own colours) |
| `render.py` | Optional: opens every page at six sizes in headless Chrome and writes pictures and measurements to the folder you name. **Not run yet** (the shared browser was busy) |

## How it was checked (2026-12-17)
In the app's built-in browser at 375, 768, 820, 1024, 1180 and 1440 px: no sideways scroll, every button at least
44 px, a Home link on every page, all 12 cards open and return, move, remove, add back and Undo work, no errors.
Looked at by eye by day in all three directions and the family screen, and at night with the dark colours forced on.
Not checked: a real iPhone or iPad.

The plan behind it: `docs/redesign-2026-12.md`.
