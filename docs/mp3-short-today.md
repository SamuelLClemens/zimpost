# MP-3: a short Today (spec)

Today is one large thing (Now), at most two small ones (Next), folded lines with a count, then an end line.
The cards follow, and the end line closes the page under them.

## The first screen on a phone
- Now keeps its answers in view. A Next row keeps Today, Later and Drop behind one small button, so those
  answers take two taps there.
- The add field sits under Now and Next on a phone; on a wide screen it stays above the day line.
- The "tasks due" bar does not show on Today, which lists those tasks itself. It still shows elsewhere.

## Rules
- "This evening": a task put off until 18:00 stays in one folded line with a count. It returns at 18:00, also on a page left open.
- One set of answers on a task: Done, Today, Later, Drop. "Tonight" and "Tomorrow" live inside Later.
  - Today: an old date becomes today; a task put off for the evening comes back; a task already due today is marked
    as kept (the button shows it). Undo puts the old date and the old evening mark back.
  - Later: Tomorrow first, then This evening (before 18:00), then a day the person picks and confirms.
  - Drop: the existing bin, never a delete for good. Undo, or Restore in the bin after the app was closed.
- Nobody has to answer. No pop-up, no count of failures, no red, no streak.

## Edge cases
| Case | What happens |
|---|---|
| Nothing today | Now says so; the folds stay away; the end line shows |
| One thing only | Now only; Next stays away |
| 40 old tasks after two weeks away | one Now, two Next, the rest in one folded line with its count; no red, no dates counted against anyone |
| A task that repeats | the to-do list stores no repeats, so there is nothing to handle |
| A task whose time has passed | still due today: all four answers work |
| Drop, then Undo after the app was closed | the bin restores it in its old place |
| Later on a day that passed at midnight | days are worked out at the tap; a picked day that is no longer ahead is refused in words |
| The same task open on the To-do card | both write the same log; each repaints from it |
| Offline | everything here is on the device |
| Storage full | the change is taken back and a bar says it could not be saved |
| Large text, very long title | words wrap, nothing is cut |
| Night | the same tokens in dark colours |
| Backup with 0 pieces, an unknown setting, or cut off half way | restores; is ignored; is refused and nothing changes |

## Restore on an emptied phone
Added to the file, nothing changed in meaning: `lang`, `wxUnits`, `newsTextOnly`, `foldS`, and `layout.ordered`
(the person's own card order). The chosen town is the first in the list, so the list order carries it. A file from
last month still restores; an older app ignores the new keys.
Left out on purpose: the app key, secret calendar links and sign-ins (the person enters them again), cached
readings, half-typed drafts, per-card view state, the marks that last one day, and `device.*` (choices tied to one
phone, such as the To-do notification switch: the permission belongs to the phone, so the person switches it on again).

## "Tap a gap to fill it"
It exists through the Dayline: tap a free time on the rail or the weather picture, then "Add at"; the quick add
takes that time and the person types and saves. Nothing new is built; a browser test proves it.

## The first screen, measured (375 x 812, tab bar at 713)
On a phone the weather picture and its words sit under Next, and the two Next items are tiles side by side.
| Case | Bottom of Next |
|---|---|
| Two-line title, with or without a weather reading | 682 |
| Fixture with a calendar event and weather | 708 |
| Very long title (about 100 characters) | 815: not met, the title is never cut or shrunk |
| Two-line title at 320 wide | 752: not met (the date has its own row in a narrow tile) |
