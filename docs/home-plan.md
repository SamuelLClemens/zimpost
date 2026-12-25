# Home page plan: the ring (2026-12-25, waiting for the owner's yes)

## 0. In short, for the owner
- Today opens with the date, the next plan in words, and one round day: plans, sky colours, sun, moon and weather on a 24-hour ring, with a photo inside.
- One tap switches what the ring shows (temperature, rain, sun and moon, places, more). A tap on a unit switches the unit.
- Below it: the plans, then every card as one calm line. At the bottom: the add line and five words as the menu.
- Nothing you have today is taken away without being named in section 3. Saved data keeps its shape, and one step back brings the old page back.
- First a small test with three people. If the ring fails it, the ring is not built.
- What you decide is in section 11.

Already picked by the owner on 2026-12-25 (forms in the CEO chat): this direction, without a straight line under the ring; the picture inside
the ring; other places on the ring after a tap on "Places"; all six night and sunset pictures as choices. **The plan itself is not approved.**
Built so far: only the sums (HR-1), which no page loads.
Model: `docs/mockups/home-2026-12-25/mix-2.html`. Ideas and votes: `outside-ideas.md` and `blind-test.md` beside it. Owner's words: `docs/IDEAS.md`.

## 1. Verdict
Build, on one condition: the five-second test (HR-0) passes first. In the blind test the ring got 78 of 100 and the pass mark is 85, because a
circle takes longer to read than a list. So the next plan always stands in words above the ring, the list holds every plan, and "All hours"
gives every hour in words. No fact lives only on the ring.

## 2. The page, top to bottom (phone)
1. **Date** left; temperature and next rain right. No "night" or "morning" word.
2. **The next plan**, two lines. Line 1: the next event or task with a time today: time, how long until then, name. Line 2: what is running and
   until when, or "Free until 15:00". Nothing timed left today: "Next: Dentist on Friday", the nearest dated plan at any distance (the rule of
   `upcoming()` today). Nothing dated at all: "Nothing planned". If the next plan is a task, its tick and Tonight and Tomorrow stand under it.
3. **The ring**: 24 hours, noon at the top, midnight at the bottom, clockwise.
   - Middle: a photo that fits the light. No words at rest; words come on a dark veil while a finger reads, or in Places.
   - Band: the sky's colour at each minute, from sun height and cloud share. Plans are blocks on it; only the next plan is orange.
   - Outside: one item at a time. A thin blue line on the band marks hours with rain in every weather view.
   - Four small pictures at the true time of sunrise, sunset, moonrise, moonset, in every view. The same four, larger, with word and time,
     stand in one row under the ring.
   - Corners: left the item's unit (a switch), right its value now.
   - A finger on the band reads any time: hour, plan or "free" and until when, and the value. The words stay until a tap in the middle or on
     "Back to now". On free time to come, "Add at 16:00" fills the add line.
4. **The switch**: Temp, Rain, Sun and moon, Places, Other. Other holds wind, feels like, cloud, humidity, UV, rain chance, gusts, snow.
   - Places: two letters stand on the ring at the time it is in each place. The middle shows up to four names with their time, the list under
     the ring shows all. A finger moves every place to that hour. The last line is "Add a place".
5. **Plans**: "Any time" (all-day events, tasks due without a time, tasks whose time has passed; oldest first, no red, no label), then the timed
   plans still to come today, then "5 earlier", "Later this week" and "All hours" (a plain table), each folded.
   Every task has its tick. The first task of "Any time" also shows Tonight and Tomorrow. A tap on an event opens the calendar.
6. **Cards**: every card as one flat line: colour mark, name, one short state. Then the "Not set up yet" row.
7. **Foot**: Search, Settings, Move cards, Phone Checkup, ZimplyTax, version line.
8. **Fixed at the bottom**: the add line and five words as the menu. No line of the first screen is cut by it.

Desktop: ring left, words and lists right, menu and add line at the bottom, Search and Settings also top right.

## 3. What happens to everything on Today now
| Now | Then | Slice |
|---|---|---|
| Sky photo header | Photo moves into the ring | HR-2 |
| "Morning", "Night" word | Goes (owner's wish) | HR-2 |
| Day line and slider, "Back to now", "Add at" | The ring, a finger or the arrow keys; both buttons stay | HR-2 |
| Weather picture and sentence of the day line | Ring, header reading, and the same sentence at the top of "All hours" | HR-2 |
| Now card: Done, Tonight, Tomorrow | Under the next plan when it is a task, else on the first task of "Any time" | HR-3 |
| Now card: Open calendar | A tap on any event | HR-3 |
| Now ranks due tasks before later events | Changes: timed plans at the top, due tasks first in the list below | HR-3 |
| Next, Later this week, tick, postmark, Undo | One list, same code for tick and Undo | HR-3 |
| "Next: ... on Friday" when today is empty | The two lines at the top | HR-3 |
| "A calendar did not load", "Your calendar is loading" | Same words, in line 2 (section 6) | HR-3 |
| Card tiles, their colour bands, "Show more cards" | Flat lines, all shown, with a small colour mark. A tap opens the same card with minimise, move, edit, remove, "Open page" | HR-3 |
| Size and width of a card, order | Kept in `layout.v1`, used when the card is open | HR-3 |
| Stocks tile | One line without a number; "Information only, may be delayed" stands with every number inside | HR-3 |
| "Not set up yet", Phone checks, first-run hints | Same, after the cards | HR-3 |
| Quick add: word reader, preview, warning, date, time, list | Same code at the bottom; the fields open above the line while typing | HR-4 |
| "Update ready" | Same words, above the add line | HR-4 |
| Search, Settings in the header; tabs Today, News, Calendar, Lists, More | Foot and More page, desktop also top right; the same five tabs as words | HR-4 |

Other screens get the new menu, add line, colours and letters in HR-4; their content and order do not change. The Tales section and ZimplyTax are not touched.

## 4. PR 202 (the held start screen)
Taken over: `moon-calc.js` with its test, the cloud sums, the small Stocks line. Left: the full-width photo with panels, the separate slider.
PR 202 is not merged; after the owner's yes it is closed and its branch stays until the ring is live. The six wishes of 2026-12-24 stay covered:
calendar plus weather (ring), small Stocks (line), photo by the light (middle), weather and clouds now (band colour, header), sun and moon marks
(ring), real moon times (row under the ring).

## 5. Rules for the build
**Data**
- **Town:** the first town saved in Settings, as today. No location question, no new weather source.
- **Weather:** the ring only reads. It takes the record that this town's Weather card saves (`weatherPid`, `pieces.watch`, `sourceHour`, as `dayline.js`
  does today) and never writes it. Closed cards are still drawn hidden, so they keep loading as they do now. No Weather card: section 6.
- **Hours:** rain, snow, rain chance, gusts and UV count for the hour before their stamp (Open-Meteo's documentation); the rest is at the hour.
  All stamps carry one offset, the town's when it was asked, also past a clock change (seen 2026-12-25). Today's day line reads them as
  clock time and stands one hour off after a change until the next reading; the ring's sums do not. The ring gets the saved hours, not the
  cut list of `asOfNow`, so a town that is ahead still fills the phone's morning.
- **Sun and moon:** ring, row and header use `skyMarks` (nearest minute, within 3 minutes of met.no on 119 values). `sun.js` is not changed: candle
  lighting and nightfall in Calendar keep the minutes they show now. HR-2 moves only the glance card's sunrise and sunset to the same sums.
- **Memory:** the chosen item, pictures and places stay on the phone (`store.js`). A finger's reading lives in memory only, as today.

**Places** (separate from the weather towns, because each weather town also makes a Weather card)
- Saved as `clocks`: `{ id, name, zone }`, at most 12, on the phone. Added and removed in Settings under "Places on the ring"; "Add a place" opens it.
- The person types a town; the present town search looks it up. `pickGeo` and `findPlace` must also return the zone (`timezone` in Open-Meteo's
  answer); the cache key in `functions/api/weather.js` moves to `v2`, so no old answer without a zone is used. Only the typed town travels, in the POST body, as today.
- A zone the phone does not know is refused with words, and nothing is saved. Adding needs the app key and a connection; showing needs neither.
- Names can show where relatives live, so they are left out of the backup file until the owner decides (section 11).

**Pictures**
- Files in `site/img/sky/`, at most 160 KB each. They stay out of `asset-manifest.json`, as today, so an install does not load them all. A changed
  picture gets a new file name; a small check fails when a file keeps its name but its bytes change.
- `sw.js` gets one rule: a request for `/img/sky/` is answered from its own store `zimpost-sky`, else from the network and then saved there. That name does
  not start with `myday-`, so an update does not delete it. After the first paint the page fetches the four chosen pictures once, so they work offline.
- A picture that is not saved yet, offline: the middle shows the sky colour of the hour.

**Look**
- **Colour:** one orange. Text 4.5 to 1, bars and marks 3 to 1, light and dark; measured in HR-2 and again in HR-4, when the colours change.
- **Letters:** Didot and Avenir Next where the device has them, else Fraunces and the system font. No new font file. Other phones show a heavier letter than the model.
- **Changed rules:** cool page colour and these letters replace the cream ground (decision 29). After the owner's yes HR-4 changes, in one step,
  `docs/DESIGN.md`, "Look" and "Today" in `CLAUDE.md`, decision 29 in `docs/PLAYBOOK.md`, the tokens, `theme-color` and the manifest splash.

**Units:** tap the C and it becomes F, everywhere at once, and it is remembered. The corner's unit has no number beside it and the unit code looks for
number plus unit, so the ring makes its own button: it calls `units.toggle` and sends `zim:units`. In a flat card line the value stands
beside the opening button, not in it, and `[data-tiles] .wcard-sum` leaves the skip list of `wx-units-tap.js`. 44 px, spoken as "°C, switch to °F". Percent and UV have no second unit.

**Size:** boot code is 197,790 of 198,000 bytes, the style file 157,127 of 158,000. No limit is raised.
| Slice | Leaves | Comes, at most |
|---|---|---|
| HR-2 | boot: `sky-head.js` 1,669; late: `dayline.js` 16,164; style: `dayline.css` 4,907 and the sky header's rules | boot 1,600 (a loader); late 30,000; style 4,900 |
| HR-3 | boot: the Now, Next and Later drawing in `today.js`; style: tile, Now and Next rules in `today.css` (19,298 in all) | not more than leaves, in both |
| HR-4 | style: old bar and header rules | not more than leaves |

**Other**
- **Room:** the ring's square is reserved before it loads; `test_steady.py` covers it.
- **Security:** names go in as text, never as markup. Strict content policy: classes, SVG attributes and `applyCss`, no inline style. No outside address.
- **Privacy:** "Hide names" in Settings, off at first, prints "Busy" instead of plan names on Today. Private calendars show only where they show today.
- **Words:** all from `strings/en.json`. In right-to-left languages the page turns, the clock does not.
- **Screen reader:** the ring is a slider "Time of day" whose value says hour, plan or "free", and the item. Arrow keys move 15 minutes. The switch is a group of buttons.
- **Finger:** starting on the band reads and does not scroll; starting in the middle or outside scrolls.
- **Motion:** bars grow in 200 ms, not at all with reduced motion. The hand moves once a minute.

## 6. Hard cases
| Case | What the page does | Slice |
|---|---|---|
| No town | Grey ring with plans and phone clock; "No town chosen", "Choose a town" | HR-2 |
| Town, no Weather card | Sun, moon and plans; "Add a Weather card to see the day's weather", with a link | HR-2 |
| No app key, or no reading yet | Sun, moon and plans; "No weather reading yet" and why | HR-2 |
| Offline, or reading older than an hour | Values stay, with "Weather read 3 h ago" (words of today) | HR-2 |
| Reading from an earlier day | Still used when it holds today's hours (it carries 16 days), with its age; else "The last weather reading has nothing for today" | HR-2 |
| Weather missing for some hours | Those bars are left out, the finger says "unknown"; "no rain" is never said while hours are unknown | HR-1, 2 |
| No moonrise or moonset that day | Only the one that happens; neither: "Moon up all day" or "No moon today" | HR-1, 2 |
| Sun never sets or rises | "Sun up all day" or "No sunrise today"; the band follows the real height | HR-1, 2 |
| Town in another time zone | The ring is the phone's day: "The town is 6 h ahead" | HR-1, 2 |
| Phone travels to another zone | The ring redraws for the phone's new clock at the next minute or return to the app | HR-2 |
| Clock change | 24 wall-clock hours. The missing hour stays empty; a repeated hour shows its first pass, the list shows both | HR-1, 2 |
| Midnight passes while open | The page redraws for the new day; typed text stays | HR-2 |
| Plan over midnight | Drawn to midnight today, from midnight tomorrow; the list prints the real end | HR-1, 3 |
| Two or three plans at once; more | Side by side; from the fourth on "+2" in the list, nothing hidden there | HR-1, 3 |
| Very short plan | At least 12 minutes wide on the ring | HR-1, 2 |
| All-day plan | First in "Any time", not on the ring | HR-3 |
| Task with a time that has passed | Moves to "Any time", tick and buttons stay | HR-3 |
| Task moved to Tonight | Hidden until 18:00, as today | HR-3 |
| Calendar still loading | Saved plans show; line 2 says "Your calendar is loading", never "free" or "Nothing planned" | HR-3 |
| A calendar did not load | The plans that did load, and "A calendar did not load, so this may be incomplete" instead of "Free until" | HR-3 |
| Long name | Two lines at the top, full in the list | HR-3 |
| No list card | The add line offers to add the list; the typed text stays | HR-4 |
| Text typed, not saved, update arrives | No reload; "Update ready" stands above the add line | HR-4 |
| Place with another date, or a clock change within a week | "Thu 01:00"; "clock changes Sun, then 5 h behind" | HR-1, 2b |
| Many places | From five on: three in the middle and "2 more below"; all in the list. Letters that would touch move apart, a line shows the true time; same letters twice: a third letter | HR-1, 2b |
| No place yet; place not found; offline while adding | "Add a place"; "Not found"; "Adding needs a connection"; the typed name stays | HR-2b |
| Storage fails or a card breaks | The bar and "This card could not load. Retry" of today | HR-3 |
| Ring code fails to load | The room closes; date, next plan, list and add line still work | HR-2 |
| 320 px, 200 percent text | No sideways scroll; hour labels every 6 hours; shorter hint in the add line | HR-2, 4 |

## 7. Photos
**Four kinds of light at release:** sunrise and day (one present picture each), sunset and night (four each: the present one and three new ones). First
choice: Denali and Tatra. Settings, "Picture in the ring", offers every picture of a kind (HR-2). Sources and licences: `docs/sky-photos.md`; HR-2 also
corrects its line about offline storage. The present night file (165 KB) is made smaller under a new name. A picture for clouds, rain or snow comes later and needs its own yes.

**Own photos (HR-6, after release; owner's idea of 2026-12-25).** Two more choices in the same place: "My photos, in turn" (the next one each day)
and "My photos, best match".
- **A web app sees only the photos the person picks** in the phone's own window. It cannot look through the library, and Settings says so plainly.
- **Best match:** the phone measures brightness and main colours itself and sorts each photo into the same four kinds; on a grey day it prefers a greyer day
  photo. The person can correct the kind. No outside service, no upload.
- **Saved:** a small copy (1,000 px, no camera details, no place) in its own store on the device, at most 30. Removing a photo deletes its copy.
- **Hard cases:** no photo for this light (ours is shown); storage full (say so, keep the old ones); a photo that cannot be opened (skipped and named);
  a bright photo under the words (the veil is measured per photo); a new device (starts with our pictures).

## 8. Tools
Used: plain SVG, CSS colour bands and masks, our own sun and moon sums. Looked at, not used: Paper Shaders (needs a looser content policy), a live WebGL sky
(battery), a new font, SunCalc 2 (ours passes), Rive and Lottie (large). Checking: our own Chrome tests.

## 9. Slices
All on `feat/home-ring`, in this order, one merge to `main` after HR-5, so nobody gets a half-changed page. The first step of HR-2 merges
`feat/home-redesign-plan` (this plan, the model, the six pictures) into it. HR-1 can be built before the yes; HR-2 needs the yes and HR-0.

| Slice | What | Done when |
|---|---|---|
| HR-0 Test | The model on a phone, three made-up days, the words at the top covered. Three people, three questions each, 5 seconds: next plan, first free hour, end of the rain | At least 8 of 9 answers right. Fewer: stop. The present page stays and the owner gets a new proposal |
| HR-1 Sums | Written, no page loads it (note below) | Its tests and `check.py` pass |
| HR-2 Ring | Sky header and day line leave. Ring, switch with all items, unit button, finger, arrow keys, row of four, "All hours", header reading; picture choice, `sw.js` rule | Real screen at 320, 375, 1280 px, light and dark, at 07:00, 13:00, sunset, 02:00; every HR-2 row of section 6 forced and seen; each unit switches by tap and key and stays after a reload; pictures show offline; `test_dayline`, `test_daywx` rewritten and passing; `test_steady`; sizes of section 5 |
| HR-2b Places | Zone in the town search, `clocks`, Settings part, Places view | Add, show, move by finger, remove on a preview address; HR-2b rows seen; no Weather card is made; network log shows only the typed town |
| HR-3 Plans and cards | Two lines at the top, one plan list, flat cards, "Hide names" | Each HR-3 row of sections 3 and 6 seen; an old saved layout opens with the same cards in the same order; "Hide names" leaves no name in the page or its spoken text; `test_today`, `test_today_tiles`, `test_postmark`, `test_rtl` pass |
| HR-4 Menu, add line, look | On every screen; tokens, letters, splash, rule files | Each HR-4 row seen; add works from every tab; the keyboard never covers the line; `test_quickadd`, `test_a11y`, `test_targets`, `test_taps`, `test_font`, `test_shell`, `test_update_delivery`, contrast guard |
| HR-5 Proof | Every browser test, `/security-review`, a fresh checker, two fresh reviewers, the owner's iPhone on the preview (opened in the browser, not installed) | Both reviewers 85 or more, owner's yes, merge, live check, an old install updates with typed text kept |
| HR-6 Own photos | Section 7. Own branch from `main` and own merge, after seven days of real use | No request leaves while picking; each hard case seen; 8 of 10 test photos sorted right; owner's answer on the backup |

**Going back:** revert the merge and build a new version; installed phones get the old page by the normal update. `layout.v1`, tasks, calendars and weather
records keep their shape. New saved things (`clocks`, item and picture choice, own photos) are simply not read by the old page and are kept.

**HR-1 as written** (local branch, not pushed): `moon-calc.js` and its test from `feat/sky-start`; new `ring-calc.js` and `places-time.js`; tests `test_ring_calc.js`,
`test_places_time.js`, `test_sun_moon_metno.js`. A fresh reviewer found
four faults on 2026-12-25 (hours at a clock change, marks that touch, letters); all are fixed and tested. Two choices: `sun.js` stays untouched (section 5), and the cloud sums became `cover` in `ring-calc.js`.

## 10. Place in the big plan
HR-0 to HR-5 replace ZP-START-1 (row 2b, on the held branch only); HR-6 takes over the own photos of ZP-START-2 and of MP-6. MP-1b and MP-2 are built; the ring
takes over their "done when". MP-3 stays open. The rest of `docs/MASTER-PLAN.md` keeps its order.

## 11. The owner decides
1. This plan: build it as written, starting with the test (HR-0)?
2. PR 202: close it? Its branch stays until the ring is live.
3. The cool page colour and the new letters instead of the cream ground?
4. Names of places in the backup file, or not? Not included until answered.

Later, with HR-6: own photos in the backup file, or not?
Before these questions go out, two reviewers who do not see each other must both give this text and the design 85 or more.
