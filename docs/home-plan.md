# Home page plan: the ring (2026-12-25, waiting for the owner's yes)

**Direction picked by the owner, 2026-12-25 (form in the CEO chat): the mix, without the straight line.**
This is the direction only. This plan and any picture download each still need their own yes. Nothing here is built.
Design to look at: `docs/mockups/home-2026-12-25/mix.html`. Where it came from: `docs/IDEAS.md` (owner's words),
`outside-ideas.md` beside the model (ChatGPT, Gemini, council), `blind-test.md` (scores).

## 1. Verdict
Build, on one condition: the five-second test (HR-0) passes first. The ring scored 78 of 100 in the blind test, the pass mark is 85,
and one of five council members would drop it because a circle takes longer to read than a list. The next plan is therefore always
written in words above the ring, and the list below holds every plan. The ring is the picture; no fact lives only there.

## 2. The page, top to bottom (phone)
1. Date on the left; temperature and the next rain on the right. No "night", "morning" or other part-of-day word.
2. The next plan: time, how long until then, name. Nothing left today: the first plan of tomorrow, or "Nothing planned".
3. The ring: a 24-hour clock, noon at the top, midnight at the bottom, hours running clockwise.
   - Middle: a photo that fits the light. No words on it.
   - Band: the colour of the sky at each minute, from the height of the sun and the cloud share. Plans are blocks on it. Only the
     next plan is orange.
   - Outside: one item at a time: temperature, rain, wind, sun and moon; under Other: feels like, cloud, humidity, UV.
   - Corners: the unit switch, the value now, sunrise and sunset, moonrise and moonset with the true moon shape.
   - A finger on the ring reads any time: hour, value, plan or "free". On free time, "Add at 16:00" appears and fills the add line.
4. The words that switch the item.
5. The plans still to come, then "5 earlier", then tasks without a time.
6. Cards: every card the person has, as one flat line each: name and one short state.
7. Search, Settings, Move cards, and the version line.
8. Fixed at the bottom: the add line and five words as the menu.
Desktop: ring on the left, words and list on the right, menu and add line at the bottom.
No straight line under the ring: council 5 of 5, ChatGPT and Gemini all said it shows the same day twice.

## 3. What happens to everything on Today now
| Now | Then |
|---|---|
| Sky photo header, part-of-day word | Photo moves into the ring; the word goes |
| Day line (Dayline) and its slider | The ring. Dragging becomes a finger on the ring |
| Now card with Done, Tonight, Tomorrow, Open calendar | A timed plan stands in the top lines. A task that is due opens its line in "Any time" with the same three buttons |
| Next and Later lists, tick with Undo | One list. Plans of the next seven days sit behind "Later this week"; the postmark and Undo stay |
| Quick add and its word reader | Same code, new place: the fixed line at the bottom |
| Card tiles | Flat lines. A tap opens the same card, with the same minimize, move, edit and remove. `layout.v1` is only read, never reset |
| Stocks tile | One line without a number; "Information only, may be delayed" stands with every number inside |
| Search and Settings in the header | The end of Today and the More page; on desktop they also stay at the top right |
| Tabs Today, News, Calendar, Lists, More | The same five. New tabs stay with MP-6b |

Other screens (News, Calendar, Lists, More, Settings, card pages) get the new menu, add line, colours and type in HR-4; their content
and order do not change. The add line keeps today's rule: whatever it cannot place becomes a task, and it says where it went.
The Tales section and ZimplyTax are not touched.

## 4. PR 202 (the held start screen)
- Taken over: `moon-calc.js` and its test, the overlay sums of `sky-weather.js` for the cloud share, the small Stocks line, the
  request and rules of 2026-12-24.
- Left: the full-width photo with panels, the separate slider, the second "what is next".
- PR 202 is not merged. After the owner's yes to this plan it is closed; its branch stays until the ring is live.
- The six points of 2026-12-24 stay covered: calendar plus weather (ring), small Stocks (line), photo by the light (middle), current
  weather and clouds (cloud share changes the photo and band), sun and moon marks (outside), real moon times (corners).

## 5. Rules for the build
- **Times:** one function rounds sun and moon times to the nearest minute, everywhere. Today the held screen cuts and the model
  rounds, so they differ by one minute. Test: within 3 minutes of met.no for the 119 rises and sets already checked.
- **Data:** hourly fields already come through `/api/weather`; no new source, no new request, no location question.
- **Units:** `lib/units.js` stays the one place. The switch on the ring changes the unit in the whole app.
- **Memory:** the chosen item is remembered on the phone (`store.js`), never sent.
- **Colour:** one orange. Text 4.5 to 1, bars and marks 3 to 1, in light and dark. Measured in the model: lowest text 5.14, lowest
  mark 3.74. Plan blocks carry their own edge, because the sky behind them changes. Tokens get a new set beside the old one and
  the old one goes when no screen uses it; `theme-color` and the manifest splash follow.
- **Type:** Didot and Avenir Next where the device has them, else Fraunces (already on our server) and the system font. Both sets
  are tested at 320 px, because their widths differ. No new font file.
- **Size:** boot code stays under 198,000 bytes (now 197,790) and the style file under 158,000 (now 157,127). No budget is raised:
  the ring loads after first paint, and the old header, Dayline and tile styles leave in the same slice.
- **No jump:** the ring's square is reserved before it loads; `test_steady.py` covers it.
- **Security:** plan names go in as text, never as markup. Strict content policy, no inline style in shipped code (the model has
  some; the build uses classes, SVG attributes and `applyCss`). No outside address.
- **Privacy:** a "Hide names" switch in Settings, off at first, prints "Busy" on Today. Own photos stay on the device. Private
  calendars show on the ring only where the calendar already shows them.
- **Words:** every word from `strings/en.json`. In right-to-left languages the page turns, the clock direction does not.
- **Screen reader:** the ring is one picture with one spoken sentence; the list carries every plan; the item switch is a group of
  buttons with a pressed state. Reading by keyboard: the ring takes left and right arrows in 15 minute steps.
- **Motion:** the outside bars grow in 200 ms, or not at all with reduced motion. No live animation; the hand moves once a minute.
- **Updates:** new worker version through `build-manifest.py`; typed text in the add line blocks a reload (`test_update_delivery.py`).

## 6. Hard cases
| Case | What the page does |
|---|---|
| No town | Grey ring with plans, phone clock, "Add town". No sun, moon or weather |
| Offline, saved weather | Values stay, with "as of 09:20" beside the header reading. Older than today: no weather, sun and moon stay |
| Weather missing for some hours | Those bars are left out; the finger says "no value" |
| No moonrise or moonset that day | Only the one that happens is printed; neither: "Moon up all day" or "No moon today" |
| Sun never sets or never rises | "Sun up all day" or "No sunrise today"; the band follows the real height |
| Town in another time zone | The ring is the phone's day; a line says "Town is 6 h ahead" |
| Clock change | 24 wall-clock hours. The missing hour stays empty; a repeated hour shows its first pass, the list shows both |
| Plan over midnight | Drawn to midnight today, from midnight tomorrow; the list prints the real end |
| All-day plan | First in "Any time", not on the ring |
| Two or three plans at once | Side by side in the band; from the fourth on "+2" in the list, nothing hidden there |
| Very short plan | At least 12 minutes wide on the ring |
| Long name | Two lines at the top, one full line in the list; never cut without a way to read it |
| Midnight passes while open | The page redraws for the new day, and typed text stays |
| Storage fails or a card breaks | The bars and "This card could not load. Retry" of today stay |
| Ring code fails to load | The room closes; date, next plan, list and add line still work |
| 320 px, 200 percent text | No sideways scroll; the hour labels drop to every 6 hours; the add line prints a shorter hint |

## 7. Photos
Four exist (`docs/sky-photos.md`). Two do not fit: the sunset shows factory masts, the night is black and white. Wanted: eight
free pictures (public domain or CC0) for dawn, clear day, cloudy day, rain, snow, sunset, dusk, night, each calm in the middle, under
160 KB, all on our own server, only the current one loaded. The owner sees them first and says yes before any download.
The person's own photos stay slice HR-6 (was ZP-START-2).

## 8. Tools (from the search for new ones, 2026-12-25)
- Used: plain SVG, CSS conic colour bands and masks, our own sun and moon sums, view transitions only as an extra where they exist.
- Looked at, not used: Paper Shaders (needs a change to our content policy), a live WebGL sky (battery), Recursive (new font weight),
  SunCalc 2 (our own sums already pass), Rive and Lottie style players (large).
- For checking: our Chrome tests, plus axe-core run only on this machine, if the owner agrees to the download.

## 9. Slices
All on one branch `feat/home-ring`, stacked. The owner looks at a preview address. One merge to `main` when HR-1 to HR-5 are done, so nobody
gets a half-changed page. Going back is one revert; saved data has the same shape before and after.

| Slice | What | Done when |
|---|---|---|
| HR-0 Test before building | The model on a phone, three made-up days. Owner and at least two more people say in 5 seconds: next plan, free time, end of the rain. Photos chosen | At least 8 of 9 answers right. Fewer: the ring goes and the page keeps words and list (second choice: Tides and Blocks) |
| HR-1 Sums | `moon-calc.js`, one rounding rule, hourly items from the saved forecast, ring geometry, as small files without a page | Tests for section 6 pass; met.no check within 3 minutes |
| HR-2 The ring | Ring, item switch, units, finger and arrow keys, corners; header and Dayline leave | Real screen at 320, 375 and 1280 px, light and dark, 07:00, 13:00, sunset, 02:00; both budgets; no jump |
| HR-3 List and cards | One plan list, tasks with their three buttons, cards as flat lines | Every row of section 3 shown working; an old saved layout opens with the same cards in the same order |
| HR-4 Menu, add line, look | On every screen; tokens, type, splash | `test_a11y.py`, `test_targets.py`, contrast guard; add from every tab; the keyboard never covers the line |
| HR-5 Proof and release | All browser tests, `/security-review`, fresh checker, owner's iPhone on the preview, then merge | Both reviewers 85 or more on the real page, owner's yes, live check, update reaches an old install with typed text kept |
| HR-6 Own photos | Chosen with the phone's picker, sorted by light on the device | Nothing leaves the phone; backup question answered by the owner |

After release: seven days of real use before any new redesign.

## 10. Place in the big plan
HR-0 to HR-5 replace ZP-START-1 (row 2b) and do most of MP-3 (a short Today). HR-6 replaces ZP-START-2 and overlaps MP-6. MP-1b
and MP-2 are built; the ring takes over their "done when". The rest of `docs/MASTER-PLAN.md` keeps its order.

## 11. The owner decides
Decided 2026-12-25: the direction (the mix, no straight line).
Open: 1. This plan. 2. Closing PR 202 after its useful parts move. 3. Looking for and downloading new free photos.
