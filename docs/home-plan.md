# Home page plan: the ring (2026-12-25, waiting for the owner's yes)

**Direction picked by the owner, 2026-12-25 (form in the CEO chat): the mix, without the straight line.**
**Picked by the owner, 2026-12-25 (same form): the picture inside the ring; the times in other places on the ring after a tap on "Places".**
These are the direction only: this plan still needs its own yes. Built so far: only the sums (HR-1), which no page loads.
Design to look at: `docs/mockups/home-2026-12-25/mix-2.html` (first version: `mix.html`). Where it came from: `docs/IDEAS.md` (owner's words),
`outside-ideas.md` beside the model (ChatGPT, Gemini, council), `blind-test.md` (scores).

## 1. Verdict
Build, on one condition: the five-second test (HR-0) passes first. The ring scored 78 of 100 in the blind test, the pass mark is 85,
and one of five council members would drop it because a circle takes longer to read than a list. The next plan is therefore always
written in words above the ring, and the list below holds every plan. Under "All hours" a plain table gives every hour's
values and free time in words, so no fact lives only on the ring.

## 2. The page, top to bottom (phone)
1. Date on the left; temperature and the next rain on the right. No "night", "morning" or other part-of-day word.
2. The next plan: time, how long until then, name. Under it one line: what is running now and until when, or "Free until 15:00". Nothing left today: the first plan of tomorrow, or "Nothing planned".
3. The ring: a 24-hour clock, noon at the top, midnight at the bottom, hours running clockwise.
   - Middle: a photo that fits the light, without words at rest. Words come over it only while a finger reads, or in Places, on a dark veil.
   - Band: the colour of the sky at each minute, from the height of the sun and the cloud share. Plans are blocks on it. Only the
     next plan is orange.
   - Outside: one item at a time: temperature, rain, sun and moon; under Other: wind, feels like, cloud, humidity, UV;
     then rain chance, gusts and snow, which the forecast already brings and the model does not show yet.
   - On the ring in every view: four small pictures at the true time of sunrise, sunset, moonrise and moonset. The same four stand
     larger under the ring with their word and time.
   - Corners: the unit of the ring's numbers, and the value now.
   - A thin blue line on the band's edge marks the hours with rain in every weather view.
   - A finger on the ring reads any time: hour, plan or "free" and until when, and the value, in words over the picture. The words
     stay until a tap in the middle. On free time to come, "Add at 16:00" appears and fills the add line. In Places the finger moves the places.
4. The words that switch the item: Temp, Rain, Sun and moon, Places, Other.
   - Places (picked by the owner): two letters stand on the ring at the time it is in each place now. The middle shows up to
     four names with their time, the list under the ring shows all. A finger on the ring moves all places to that hour.
5. The plans still to come, then "5 earlier", then tasks without a time, then "All hours" (the plain table).
   On the first screen no line is cut by the add line: a line that would be cut starts below it.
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
| Card tiles | Flat lines. A tap opens the same card, with the same minimize, move, edit and remove. `layout.v1` keeps its shape and is never reset |
| "Free 2 h", "then free" and the weather sentence of the day line | "Free until", the ring's finger reading and "All hours" |
| "Next on Friday" when the coming days are empty | The top lines show the next plan of the coming seven days, with its day |
| "Not set up yet" row, Phone checks, first-run hints | The same row, after the cards; it goes when all is set |
| Quick add preview, warning, date, time and list fields | They open above the add line while typing, same code |
| "Update ready" | Same words, above the add line |
| Card size and width | Kept in `layout.v1` and used when the card is open |
| Links to Phone Checkup and ZimplyTax, version line | The same foot, after the cards |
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
  weather and clouds (the cloud share changes the band; the reading gives the weather), sun and moon marks (outside), real moon times (corners).

## 5. Rules for the build
- **Times:** one function rounds sun and moon times to the nearest minute, everywhere. The 119 rises and sets compared with met.no on
  2026-12-25 (largest difference 2.1 minutes) were a one-time check outside the repository; HR-1 commits the values as a test, limit 3
  minutes. The test on the held branch allows 8 minutes, 20 in the far north.
- **Data:** hourly fields already come through `/api/weather`; no new source, no location question. Today only the Weather and glance
  cards fetch it (`widgets/weather.js`, `glance.js`). Closed cards would stop it, so the page itself calls `loadWeather` with the saved
  town, at most as often as the card does, and both read the same saved record.
- **Units (owner rule for all sites, 2026-12-25):** a shown unit is its own switch: tap the C and it becomes F, the same for every unit of
  measure. The cards do this already (`lib/units.js`, `wx-units-tap.js`, event `zim:units`); the ring, the header reading and the flat
  lines use the same code. So: no number with a unit stands as a bare "7°" in the header, corner or lists; the numbers around the ring are
  bare and their unit stands once in the corner. One tap changes that kind of unit in the whole app and is remembered. Touch area
  44 px, a line under the unit, spoken as "°C, switch to °F". `wx-units-tap.js` skips drawings and buttons, so in a flat card line the
  value stands beside the button, not inside it. Percent and UV have no second unit and stay plain text.
- **Memory:** the chosen item is remembered on the phone (`store.js`), never sent.
- **Colour:** one orange. Text 4.5 to 1, bars and marks 3 to 1, in light and dark. Measured in the model: lowest text 5.14. Marks, from
  the colour values: bars 4.1, rain line 6.9; each plan has a dark edge (3.4 to 9.8 on the day and dusk colours) and a light or orange
  fill for the night colours; the next plan has a dark and a white edge. HR-2 measures the same on the real page at each hour of the day. Tokens get a new set beside the old one and
  the old one goes when no screen uses it; `theme-color` and the manifest splash follow.
- **Type:** Didot and Avenir Next where the device has them, else Fraunces and the system font. Our Fraunces files hold weights 600 to 700
  only, so other phones show a heavier letter than the model. HR-0 shows that version to the owner too. No new font file.
- **A changed rule:** the cool page colour and these letters replace the cream ground (decision 29) and the letters of `docs/DESIGN.md`.
  That needs the owner's yes (section 11); both files change in the same slice.
- **Size:** each slice lists the bytes it adds and removes, and ends inside the budget. Boot code stays under 198,000 bytes (now 197,790) and the style file under 158,000 (now 157,127). No budget is raised:
  the ring loads after first paint, and the old header, Dayline and tile styles leave in the same slice.
- **Pictures offline:** pictures are not in the saved files today (`build-manifest.py` leaves `img` out). The slice adds `img/sky`, so they
  work offline and a changed picture makes a new version. Only the first choice of each of the four kinds is saved at install;
  another choice is saved when the person picks it. 160 KB each.
- **No jump:** the ring's square is reserved before it loads; `test_steady.py` covers it.
- **Security:** plan names go in as text, never as markup. Strict content policy, no inline style in shipped code (the model has
  some; the build uses classes, SVG attributes and `applyCss`). No outside address.
- **Privacy:** a "Hide names" switch in Settings, off at first, prints "Busy" on Today. Own photos and the names of places stay on the device. Private
  calendars show on the ring only where the calendar already shows them.
- **Words:** every word from `strings/en.json`. In right-to-left languages the page turns, the clock direction does not.
- **Screen reader:** the ring is a slider named "Time of day"; its spoken value is the hour, the plan or "free", and the item (`aria-valuetext`).
  Arrow keys move 15 minutes. The list carries every plan; the item switch is a group of buttons with a pressed state.
- **Finger:** a finger that starts on the band reads the time and does not scroll; one that starts in the middle or outside scrolls.
- **Motion:** the outside bars grow in 200 ms, or not at all with reduced motion. No live animation; the hand moves once a minute.
- **Updates:** new worker version through `build-manifest.py`; typed text in the add line blocks a reload (`test_update_delivery.py`).

- **Picture inside the ring, not behind the page (picked by the owner):** measured on four pictures at 375 px, a page-wide
  picture needs 62 percent darkening before every text reaches 4.5 to 1; at 40 percent up to 24 texts fail. The day would look dark.
- **Places:** names stay on the phone. They can show where relatives live, so the owner decides if the backup file holds them.

## 6. Hard cases
| Case | What the page does |
|---|---|
| No town | Grey ring with plans, phone clock, "Add town". No sun, moon or weather |
| Town saved, no Weather card or no app key | The page fetches without the card. No key: ring with sun and moon, and "Weather needs the app key" with a link |
| No list card | The add line offers to add the list; the typed text stays |
| Calendar still loading | The saved plans show; without any, "Loading plans", never "Nothing planned" |
| Offline, saved weather | Values stay, with "as of 09:20" beside the header reading. Older than today: no weather, sun and moon stay |
| Weather missing for some hours | Those bars are left out; the finger says "no value" |
| No moonrise or moonset that day | Only the one that happens is printed; neither: "Moon up all day" or "No moon today" |
| Sun never sets or never rises | "Sun up all day" or "No sunrise today"; the band follows the real height |
| Town in another time zone | The ring is the phone's day; a line says "Town is 6 h ahead" |
| A place with another date | The weekday stands beside its time, "Thu 01:00" |
| A place changes its clock within a week | The list says "clock changes Sun, then 5 h behind"; sums come from the browser's own table |
| Many places | From five on: three in the middle and "2 more below"; all in the list. Letters that would touch move apart, a line shows the true time. Same two letters twice: a third letter |
| No place yet | The ring stays as it is; "Add a place" |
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
**Four kinds of light at release:** sunrise and day (one present picture each), sunset and night (four each: the present one and three new ones the
owner allowed on 2026-12-25). Sources and licences: `docs/sky-photos.md`. Settings offers every picture of a kind; first choice: Denali and Tatra.
Clouds change the colour of the band, not the picture. Rain, snow, cloud and dusk pictures come later, each only after the owner has seen it and said yes.
All from our own server, at most 160 KB each, only the current one loaded. The present night file (165 KB) is made smaller in HR-2.

**Own photos, slice HR-6 (was ZP-START-2; owner, 2026-12-25).** Settings, "Picture in the ring", one choice of three:
1. Our pictures: one per kind of light, the person picks which.
2. My photos, in turn: the next one each day.
3. My photos, best match: the photo that fits the light and weather of now.

- **What a web app can see:** only the photos the person picks in the phone's own window. It cannot look through the library, so
  "find the best of my photos" means "the best of the photos you picked". Settings says this in one plain sentence.
- **Best match:** the phone measures each picked photo itself (brightness, main colours, the time it was taken if the phone passes it on) and sorts it
  into night, dawn or dusk, bright day, grey day. The person can correct the group. No outside service, no AI service, no upload.
- **Saved:** a small copy (1,000 px, no camera details, no place) on the device only; at most 30, so storage stays small. Removing one deletes the copy.
- **Hard cases:** no photo for this light (ours is shown); storage full (say so, keep the old ones); a photo the phone cannot open (skip it and
  say which); a face or a busy photo under the words (the veil is measured for each photo); a phone that clears storage; another device (starts with our pictures).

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
| HR-0 Test before building | The model on a phone, three made-up days. The top words are covered, so the ring alone is tested. Three people, three questions each: next plan, first free hour, end of the rain, 5 seconds each. Then two fresh reviewers | At least 8 of 9 answers right and both reviewers 85 or more. Fewer: the ring goes and the page keeps words and list (second choice: Tides and Blocks) |
| HR-1 Sums | `moon-calc.js`, one rounding rule, hourly items from the saved forecast, ring geometry, as small files without a page | Tests for section 6 pass; met.no check within 3 minutes |
| HR-2 The ring | Ring, item switch, units by tap, finger and arrow keys, corners; header and Dayline leave, and their tests (`test_dayline`, `test_daywx`, `test_skyline`) are rewritten for the ring | Real screen at 320, 375 and 1280 px, light and dark, 07:00, 13:00, sunset, 02:00; both budgets; no jump |
| HR-3 List and cards | One plan list, tasks with their three buttons, cards as flat lines; tile styles leave; `test_today`, `test_today_tiles` rewritten | Every row of section 3 shown working; an old saved layout opens with the same cards in the same order |
| HR-4 Menu, add line, look | On every screen; tokens, type, splash | `test_a11y.py`, `test_targets.py`, contrast guard; add from every tab; the keyboard never covers the line |
| HR-5 Proof and release | All browser tests, `/security-review`, fresh checker, owner's iPhone on the preview, then merge | Both reviewers 85 or more on the real page, owner's yes, live check, update reaches an old install with typed text kept |
| HR-6 Own photos | Chosen with the phone's picker, sorted by light on the device | Nothing leaves the phone (network log empty while picking); each hard case of section 7 shown; best match right for at least 8 of 10 test photos; backup question answered by the owner |

After release: seven days of real use before any new redesign.

### HR-1 is written (2026-12-25, local branch `feat/home-ring`, commit `0d2a45a`, not pushed)
Its own four tests pass (31 and 66 checks in four time zones, 119 met.no times within 2.1 minutes, the older moon test); no screen loads it. Still to run after
the quiet window: the whole `check.py`. Two differences from the steps below: `sun.js` is untouched, because rounding there changes
times that people see now (Weather glance, Calendar), so HR-2 moves those callers to `minuteOn`; and `sky-weather.js` was not copied,
its cloud sums are `cover` in `ring-calc.js`. Rain, snow, rain chance, gusts and UV count for the hour before their stamp (Open-Meteo's
documentation); the model draws them from made-up hours and does not show this.
Rows of section 6 that are not sums, so HR-2 tests them: no card or key, loading, offline, names, midnight redraw, storage, code that fails, 320 px.

### The steps of HR-1 (no page changes, so nothing a person sees can break)
Branch `feat/home-ring` from fresh `main`. Sonnet, medium effort. HR-1 may run beside HR-0; HR-2 waits until HR-0 passes.
1. Copy `site/js/lib/moon-calc.js` with its test, and the cloud sums of `sky-weather.js`, from `feat/sky-start`. Take nothing else from there.
2. One rounding helper for sun and moon times, used by `sun.js` and `moon-calc.js`. Test with the 119 met.no values, limit 3 minutes.
3. New `site/js/lib/ring-calc.js`: minute to angle and back, lanes for plans at the same time, colour of the sky by sun height and cloud,
   free time, values per hour in the unit from `units.js`. No drawing, no page.
4. New `site/js/lib/places-time.js`: time, date and difference in a zone, next clock change within seven days.
5. Tests `scripts/test_ring_calc.js` and `scripts/test_places_time.js` hold every row of section 6 that is a sum.
6. None of these files is loaded by `app.js` yet, so boot size does not change. Then `build-manifest.py` and `check.py`.
HR-2 replaces `dayline.js` (16,164 bytes, already loaded late) and `dayline.css` (4,907), so the ring gets their room.

## 10. Place in the big plan
HR-0 to HR-5 replace ZP-START-1 (row 2b, on the held branch only). MP-3 (one large thing, two small, then an end) stays open: this page shows every
plan and card, and a week of use decides what folds. HR-6 takes the own photos of ZP-START-2; its other wish, more links to
outside calendars and weather, stays in `docs/IDEAS.md`. MP-1b
and MP-2 are built; the ring takes over their "done when". The rest of `docs/MASTER-PLAN.md` keeps its order.

## 11. The owner decides
Decided 2026-12-25: the direction (the mix, no straight line); the picture inside the ring; places on the ring after a tap.
Open: 1. This plan. 2. Closing PR 202 after its useful parts move. 3. Answered 2026-12-25: all six night and sunset pictures may be downloaded and are offered in Settings. A picture for any other kind of light needs its own yes.
4. The new page colour and letters. 5. Names of places in the backup file or not.
Two separate reviewers scored the first version on 2026-12-25: design 73 and 69, plan 59 and 61, pass mark 85. This text is the corrected
plan and has no new score. It goes to the owner for approval only after both pass.
