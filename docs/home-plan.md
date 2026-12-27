# Home page plan: the ring (2026-12-25, waiting for the owner's yes)

## 0. In short, for the owner
- Today opens with the date, the next plan in words, and one round day: plans, sky colours, sun, moon and weather on a 24-hour ring, with a photo inside.
- One tap switches what the ring shows (temperature, rain, sun and moon, places, more). A tap on a unit switches the unit.
- It starts with your phone's time and the temperature of your first town. If you say yes to question 4, one tap uses the place where you are instead. You can add two more places, each in its own colour and with its name.
- Below it: the plans, then every card as one calm line. At the bottom: the add line and five words as the menu.
- What goes: the small drawings on the cards, the price tile beside the Stocks card, the button "Show more cards" (all cards show), the colour band at the top, the menu at the side on a computer, and the words "Morning", "Afternoon", "Evening" and "Night". On the phone, Search and Settings move from the top to the foot. Section 3 names every change. Saved data keeps its shape, and one step back brings the old page back.
- New and off at first: "Hide names", for when others can see your phone. It shows "Busy" in place of names on this page and in reminders. Other pages, and a card you open, still show them.
- First a small test with three people. If the ring fails it, the ring is not built.
- What you decide is in section 11.

Already picked by the owner on 2026-12-25 (forms in the CEO chat): this direction, without a straight line under the ring; the picture inside
the ring; other places on the ring after a tap on "Places"; at most three places, each in its own colour; all six night and sunset pictures as choices. **The plan itself is not approved.**
Built so far, before a yes: only the sums (HR-1), on a branch of their own; no page loads them, and they are dropped if you say no.
Model: `docs/mockups/home-2026-12-25/mix-2.html`. Ideas and votes: `outside-ideas.md` and `blind-test.md` beside it. Requests: `docs/IDEAS.md`.

## 1. Verdict
Build, on one condition: the five-second test (HR-0) passes first. In the blind test the ring got [score kept private] and the pass mark is 85, because a
circle takes longer to read than a list. So the next plan always stands in words above the ring, the list holds every plan, and "All hours"
gives every hour in words. No fact lives only on the ring.

## 2. The page, top to bottom (phone)
1. **Date** left, with short weekday and month ("Wed 20 Jan"); right the rain in words: "Rain 14:00 to 17:00", "Rain until 17:00", "No more rain today" or "No rain today"
   (the first run of wet hours in the ring's own hours for the rest of today, on the phone's clock; the Weather card keeps its finer words for the next two hours). No "night" or "morning" word. Snow has its own words by the rule of today's sentence (`snowy()` in `daywx-calc.js`): "Snow 14:00 to 17:00" when every wet hour is snow, "Rain and snow" when some are.
   No wet hour found and some hours unknown: "Rain is unknown for some hours"; all unknown: "Rain is unknown". Rain or snow to come stands in blue, bold, with a drop.
   Under it one short line for each place, the own place first, all in the same form: "Harbour Town  now 13:00  7°C", then "NY  New York  07:12  4°C" in that place's colour.
   The unit is a switch, and each time switches 12 or 24 hours as everywhere today; the name does nothing. With "My location" the name is "Here".
   When the first town's clock differs from the phone's, no time may stand beside its name that is not its own: the line reads "Here  now 13:00", then "Harbour Town  19:00  7°C" with "6 h ahead". The ring stays the phone's day. Without weather the rain is absent, without a town the own line too. In large text the own line stays on top and the added places stand under the ring.
2. **The next plan**, two lines, checked every minute and at midnight. Only changed words are replaced, so focus and a tap on a button are never lost.
   A "timed plan" is an event or a task with a time today. The first rule that fits gives line 1:
   - A timed plan is still to come today: "Next 15:00 in 2 h", then its name.
   - None to come, but one is running: "Now: Course until 16:00".
   - Something open for today that no longer or never had a time (all-day event, task due or late, task whose time has passed): the first of those, without a time.
   - Something on a later day: "Next: Dentist on Friday" (the rule of `upcoming()` today; subscribed calendars know seven days ahead).
   - Nothing with a date at all: "Nothing planned", or "Nothing more planned" when today had plans. Tasks without a date stand in the list below.

   Line 2: what is running, when line 1 does not say it already: "Now: Course to 13:15". Under it, stronger, the free time, the first that fits:
   "Free 13:15 to 15:00" (only when a gap follows and every calendar is read); "Then free for the rest of the day" (line 1 says what is running; with two at once, line 1 names the one that ends last);
   "Free until 15:00" (nothing is running and a timed plan follows); "Free for the rest of the day" (nothing is running, none follows). While anything runs, "free" stands only with the time it begins,
   the end of the last thing that runs; a gap under 15 minutes is not called free.
   An event without an end is a point, as in `dayline-calc.js` today: for 5 minutes after its start (`STEP`) it is running, "Now: Course" without an end and without a "free" line; after that it is over
   and stands under "earlier". Lines, list, ring and finger follow this one rule. If line 1 is a task that is open today, its tick and its one button stand under it (a task of a later day has only its tick, so "Tomorrow" cannot pull it forward): "Tonight" before
   18:00, "Tomorrow" from 18:00 on, as today. A task moved to Tonight counts as absent for lines, list and ring until 18:00: all use `snoozeMap()`.
3. **The ring**: 24 hours, noon at the top, midnight at the bottom, clockwise.
   - Middle: a photo that fits the light (the minutes of `skyState` today: 30 before to 45 after sunrise, 45 before to 30 after sunset). No words at rest; words come on a dark veil only while a finger reads.
   - Band: the sky's colour at each minute, from sun height and cloud share. Plans are blocks on it; only the next plan is orange and fills the whole width of the band, plans still to come are filled, past ones are outlines. On a dark page the band has a thin edge.
   - Every third hour has its number, always visible; pictures and letters stand inside the numbers, and the hand ends before the picture, so it never covers one.
   - No town: no picture, because it would claim a weather; the disc is plain and shows the time.
   - The 30 minutes before sunrise have a picture of their own without a sun: the lake (`sunset-lake.jpg`), or the valley (`sunset-valley.jpg`) when the person chose the lake for sunset, so morning and evening never look the same.
     From sunrise to 45 minutes after it the sunrise picture shows; before those 30 minutes the night picture. This picture has no choice of its own in Settings; it is always among the pictures saved for offline use.
   - Outside: one item at a time. A blue arc, 5 px wide with a gap to the band, marks hours with rain in every weather view except Places and Rain, with a drop just inside its start; hours that are over have none. Hours with snow are drawn as a dotted arc with a flake in place of the drop, and the finger says "snow". The Rain view has blue bars and says "up to 1.4 mm an hour".
   - Sun, moon view: one line for the time the sun is up, one for the moon, with both bodies where they are now. The ring is one calendar day, so a moon line that crosses midnight
     opens there: this morning's pass and tonight's pass are two pieces.
   - Four small pictures at the true time of sunrise, sunset, moonrise, moonset, in every view, but not while a finger reads and not in large text, where they stand only in the row. The same four, larger, with word and time,
     stand in one row under the ring. The moon is drawn in its true shape; its phase in words stands in the row and in the ring's spoken text, as today.
   - Corners: left the item's unit (a switch), right its value now. "Now" is one source everywhere (header, corner, place lines, Weather card): `asOfNow(record).current`. Rain, snow and the items it does not hold
     come from the ring's hour, because `current` holds a sum over a shorter time and would not match the bar. Bars and hour values follow the source chosen in the Weather card (`sourceHour`); `current` has no such choice, as in the card today.
   - A finger on the band reads any time: hour, plan or "free" and until when, the value, and "Rain until 17:00" (or snow) in a wet hour. The words stay until a tap in the middle or on
     "Back to now". On free time to come, "Add at 16:00" fills the add line; as today, a time under the finger is also offered to the next thing typed (`holdHour`).
4. **The switch**: Temp, Rain, Sun and moon, Places, Other. Other holds wind, feels like, cloud, humidity, UV, rain chance, gusts, snow.
   - Places: a world-time ring, like the turning ring of a traveller's watch. Each added place has its own row of hour numbers (0, 3, 6 and so on) outside the band, in its colour, turned so that its hour stands
     beside the same moment here. So the whole page has one time axis: at 12 here, New York shows 6. Its letters stand at now. The second row has a dotted line, the first a plain one. The room for the numbers is set first and the ring takes the rest, so the two rows never touch, also at 320 px.
     The picture stays in the middle; while a finger reads, the middle shows name, time and temperature of every place at that moment.
     The list under the ring shows for each added place the hours ahead or behind, "today" with the lowest and highest temperature, and a clock change within a week.
     With fewer than three places the last line is "Add a place".
5. **Plans**: first what is running ("Now"), then the timed plans still to come today. Then "Any time": all-day events, tasks due today without a time,
   tasks from earlier days or whose time has passed (oldest first, no red, no label), and last the open tasks without any date (three, then "4 more", folded). Then the next plan or task of a later day, always visible as one line ("Tomorrow 09:00 Dentist"), unless line 1 names it. Then "5 earlier",
   "Later this week" and "All hours" (a plain table: hour, plan or "free", temperature, rain or snow, and the item chosen on the ring), each folded. Every task has its tick. The first task of "Any time", with or without a date, shows the same one button
   as above (Tonight or Tomorrow), unless it already stands in line 1 with its button. A tap on an event opens the calendar.
6. **Cards**: every card as one flat line: colour mark, name, and the text the card sends as the first value of `ctx.summary` (not its
   second set of words for tiles); the small drawings of the tiles go. A tap opens the card in place; a long press moves it. Then the "Not set up yet" row.
7. **Foot**: Search, Settings, "Choose and move cards" (opens the present Settings part "What shows"), Phone Checkup, ZimplyTax, the word Zimpost, version line.
8. **Fixed at the bottom**: the add line and five words as the menu. No line of the first screen is cut by it.

Desktop: ring left, words and lists right, menu and add line at the bottom, Search and Settings also top right.

## 3. What happens to everything on Today now
| Now | Then | Slice |
|---|---|---|
| Sky photo header | Photo moves into the ring | HR-2 |
| "Morning", "Afternoon", "Evening", "Night" word | Goes (owner's wish) | HR-2 |
| Day line and slider, "Back to now", "Add at" | The ring, a finger or the arrow keys; both buttons stay | HR-2 |
| Weather picture and sentence of the day line | Ring, header reading, and the same sentence at the top of "All hours" | HR-2 |
| Now card: Done; Tonight before 18:00, Tomorrow after | Under the next plan when it is a task, and on the first task of "Any time". Other tasks have only their tick | HR-3 |
| Open tasks without a date | Last in "Any time" | HR-3 |
| Now card: Open calendar | A tap on any event | HR-3 |
| Now ranks due tasks before later events | Changes: timed plans at the top; all-day plans and then due tasks in "Any time" | HR-3 |
| Next, Later this week, tick and its hint, postmark | One list. Tick, Undo and postmark keep their code; the list needs new code, because `plan()` in `today-rank.js` drops what has started and `dayItems()` gives no id or kind and does not know tasks moved to Tonight. Today up to two plans of a later day can stand open in Next; then one does, the rest are in the folded "Later this week" | HR-3 |
| Sunrise of tomorrow in the header after sunset | The ring and its row show today only; tomorrow's sunrise stands in the sentence at the top of "All hours" after sunset | HR-2 |
| Undo bar, tied to the Now card | Same bar, tied to the two lines at the top | HR-3 |
| Tap on a time or date switches 12 or 24 hours and the day order (`fmt-tap.js`) | Stays: times and dates stand as plain text beside a button, never inside it. The ring's own times follow at once: `fmt-tap.js` sends a new event `zim:fmt` and the ring redraws | HR-2, 3 |
| "Next: ... on Friday" when today is empty | The two lines at the top | HR-3 |
| "A calendar did not load", "Your calendar is loading" | Same words, in line 2 (section 6) | HR-3 |
| Card tiles, their colour bands, "Show more cards" | Flat lines, all shown, with a small colour mark. A tap opens and closes the same card, with "Open page" inside | HR-3 |
| Small drawings on tiles (week bars, habit marks, lists) | Go; the words stay | HR-3 |
| Moving a card by a long press; arrows, hide, edit in Settings | Stay. Before the first move the order on the screen is saved: today `moveBefore` moves inside the stored order and sets `ordered`, so all other cards would jump. `drag.js` ignores a press on a button today; it will accept the line's own opening button | HR-3 |
| Size and width of a card, order | Kept in `layout.v1`, used when the card is open. A layout nobody has moved keeps the order it has now (`ORDER` in `today.js`) | HR-3 |
| Stocks: a tile with one price beside the card | The tile goes (`today-stocks.js`). The Stocks card keeps one line: "3 picks" and the time of the reading, no price; a tap opens the card; "Information only, may be delayed" stands with every number inside | HR-3 |
| Sun times of the town on the town's own clock | On the phone's clock, like everything on the ring; a town elsewhere says "The town is 6 h ahead" | HR-2 |
| Saved heights, so nothing jumps while loading (`today-shape.js`) | A closed line has one fixed height. `today-shape.js` stays, smaller: it remembers which cards were empty (they move to "Not set up yet") and how many rows the list had, so both keep their room; the two top lines always have theirs | HR-3 |
| "Not set up yet", Phone checks, first-run hints | Same, after the cards | HR-3 |
| The word Zimpost and the colour band at the top | The word moves to the foot (and stays as the page's spoken title), the band goes | HR-4 |
| Quick add: word reader, preview, warning, date, time, list | Same code at the bottom; the fields open above the line while typing | HR-4 |
| "Update ready", Undo, "Could not save" and short notes | Same words, above the add line: a new value `--dock-h` (menu and add line together) lifts these bars and the end of the page; `--tab-h` stays, because it is also the height of each menu word | HR-4 |
| Desktop: menu as a column on the left | Bottom menu, as on the phone | HR-4 |
| Search, Settings in the header; tabs Today, News, Calendar, Lists, More | Foot and More page, desktop also top right; the same five tabs as words | HR-4 |

Other screens get the new menu, add line, colours and letters in HR-4; their content and order do not change. The Tales section and ZimplyTax are not touched.

## 4. PR 202 (the held start screen)
Taken over: `moon-calc.js` with its test, the cloud sums, the small Stocks line. Left: the full-width photo with panels, the separate slider.
PR 202 is not merged; after the owner's yes it is closed and its branch stays until the ring is live. The six wishes of 2026-12-24 stay covered:
calendar plus weather (ring), small Stocks (line), photo by the light (middle), weather and clouds now (band colour, header), sun and moon marks
(ring), real moon times (row under the ring).

## 5. Rules for the build
**Data**
- **Own place:** the time is always the phone's own and needs no permission. The temperature belongs to the first town in Settings, as today, or to
  "My location" (Places, below). No new weather source.
- **Weather:** the ring only reads. It takes the record that this town's Weather card saves (`weatherPid`, `pieces.watch`, `sourceHour`, as `dayline.js`
  does today) and never writes it. Closed cards are still drawn hidden, so they keep loading as they do now. No Weather card, or a hidden one: section 6.
- **Hours:** rain, snow, rain chance, gusts and UV count for the hour before their stamp (Open-Meteo's documentation); the rest is at the hour.
  All stamps carry one offset, the town's when it was asked, also past a clock change (seen 2026-12-25). Today's day line reads them as
  clock time and stands one hour off after a change until the next reading; the ring's sums do not. The ring gets the saved hours, not
  the cut list of `asOfNow`. The day's sentence and "All hours" get the same 24 hours, so `daywx-calc.js` no longer reads stamps itself.
- **Sun and moon:** ring, row and header use `skyMarks` (nearest minute, within 3 minutes of met.no on 119 values). `sun.js` is not changed: candle
  lighting and nightfall in Calendar keep the minutes they show now. The glance card's sunrise and sunset
  move to the same sums in HR-2b, when the saved forecast knows its zone; until then they can differ a little from the ring.
- **Memory:** the chosen item, pictures and places stay on the phone (`store.js`). A finger's reading lives in memory only, as today.

**Places** (three at most: the own one and two more; owner, 2026-12-25)
- **Which three:** without "My location", the first three towns of the present list "Weather places" (`lib/places.js`), the first one being the own place. With it:
  "My location" and the first two towns. The list, its cards and its place in the backup stay as they are; the arrows in Settings choose which towns count.
  "Add a place" on the ring opens that part of Settings; with three places it is not shown.
- **Zone:** a town gets a new field `zone` when it is added: the place search already returns it and our server (`pickGeo`) and `findPlace` drop it. A town saved earlier
  gets it with its next reading: server and `processForecast` pass `timezone` on, and `loadWeather`, the one place both the card and the ring go through, saves it with a new `places.setZone(id, zone)`, and for "My location" into `here`; the card itself still touches only `host` and `ctx`. Both
  answers get a new cache key. Until then its last reading's offset counts. With neither: "Time not known yet".
- **Loading:** normally the Weather card of a town loads and saves its reading. A ring place without a working card (hidden, removed, or "My location") is
  loaded by the ring through the same `loadWeather` with the same 15 minutes; it saves the air reading too, or `loadWeather` would fetch it again each time. That reading is cut to three days and the ring's items, but keeps `code` for each hour (fog in the band), `current`, `daily`, `utcOffset` and `fetchedAt`, which `asOfNow` needs (about 5 KB a place, estimated)
  and stands in its own `localStorage` entry `zp.ringwx`: not in the store, which is rewritten at every key press, and not in the backup. If saving fails, it lives in memory.
- **Colour:** own place in the page's text colour, the second teal, the third violet, as tokens for light and dark, 4.5 to 1 as text and 3 to 1 as line. Orange stays
  for the next plan. Letters and name always stand with the colour, and the two rows have different lines (plain, dotted), so colour is never the only sign.
- **"Use my location"** is a button in Settings and on a page without a town. Only a tap asks the phone; the page never asks by itself. The position is rounded to
  2 decimals (about 1 km) on the phone, before it is saved, as **one record of its own, `here`** (position, zone, time). It is not in the list of towns. So News
  never searches for it, Calendar's candle lighting and the glance card keep the first town, it is not in the backup file, and no typed town is ever changed.
  The Privacy page says so in the same slice (a new line beside `privacy.srv3`). A second tap updates it; "Remove my location" deletes it and its reading. It travels only to our own `/api/weather` in the POST body, and from there rounded to Open-Meteo.
- When the phone's present offset differs from that of the zone saved in `here` (offsets, because one zone can have two names), one line asks "Are you somewhere else? Update my location". No tracking.
- `site/_headers` blocks location for every page today, and `/*` keeps blocking it, so an address written in code (`/%74ales/`) stays closed too. Only `/` and `/index.html`, the app itself, first remove
  that line (`! Permissions-Policy`) and then set it again with `geolocation=(self)`, because Cloudflare otherwise joins both. The real headers of the app, `/tales/`, `/oauth/`, `/checkup/` and of one address in code are read on the preview. **Needs the
  owner's yes** (section 11), because it is new data. Without it, HR-2b is built without this button and the first town is typed, as today.

**Pictures**
- Files in `site/img/sky/`, at most 160 KB each. They stay out of `asset-manifest.json`, as today, so an install does not load them all. A changed
  picture gets a new file name; a small check fails when a file keeps its name but its bytes change.
- `sw.js` gets one rule: a request for `/img/sky/` is answered from its own store `zimpost-sky`, else from the network. That name does not start with
  `myday-`, so an update does not delete it. The page fills the store itself: after each first paint, online, it looks which of the chosen
  pictures are missing and saves only complete, successful answers. So it also works on a first visit, when the worker does not control the page yet.
- A picture that is not saved yet, offline: the middle shows the sky colour of the hour.

**Look**
- **Colour:** one orange. Text 4.5 to 1, bars and marks 3 to 1, light and dark; measured in HR-2 and again in HR-4, when the colours change.
- **Letters:** Didot and Avenir Next where the device has them, else Fraunces and the system font. No new font file. Other phones show a heavier letter than the model.
- **Changed rules:** cool page colour and these letters replace the cream ground (decision 29). After the owner's yes HR-4 changes, in one step,
  `docs/DESIGN.md`, "Look" and "Today" in `CLAUDE.md`, decision 29 in `docs/PLAYBOOK.md`, the tokens, `theme-color` and the manifest splash.

**Units:** tap the C and it becomes F, everywhere at once, and it is remembered. The corner's unit has no number beside it and the unit code looks for
number plus unit, so the ring makes its own button: it calls `units.toggle` and sends `zim:units`. In a flat card line the value stands
beside the opening button, not in it, and `[data-tiles] .wcard-sum` leaves the skip lists of `wx-units-tap.js` and `fmt-tap.js`. 44 px, spoken as "°C, switch to °F". Percent and UV have no second unit.

**Size:** boot code is 197,790 of 198,000 bytes, the style file 157,127 of 158,000. No limit is raised.
| Slice | Leaves | Comes, at most |
|---|---|---|
| HR-2 | boot: `sky-head.js` 1,669 and `skyline-calc.js` 5,504; late: `dayline.js` 16,164; style: `dayline.css` 4,907 and the sky header's rules | boot 1,600 (a loader and `zim:fmt`); late 60,000 with the 22,758 of HR-1 in it; style 4,500 |
| HR-2b | nothing | boot 300 (the field `zone`); late 6,000; style 700 |
| HR-3 | boot: `today-stocks.js` 2,613, most of `today-shape.js` (1,879), `today-more.js` 1,715, the Now, Next, Later drawing in `today.js`; style: tile, Now and Next rules in `today.css` | not more than leaves, in both. `dayline-calc.js` (3,844) moves to boot, because the two lines at the top must work without the ring |
| HR-4 | boot and style: the old bar and header parts | not more than leaves, in both |

**Other**
- **Room:** the ring's square is reserved before it loads; `test_steady.py` covers it.
- **Security:** names go in as text, never as markup. Strict content policy: classes, SVG attributes and `applyCss`, no inline style. No outside address.
- **Privacy:** "Hide names" in Settings, off at first, prints "Busy" for an event and "Task" for a task in the two lines at the top, the
  ring, the list, "All hours", the tick's spoken text, the "Due" bar (`todo-toast.js`), the phone's reminder notifications (`reminders.js`, without the place too), the Undo bar, the "Could not save" bar and the "Added" note. Closed card lines then show the card's name and no words, except Weather, News, Stocks, Sports and
  Tools. An opened card shows its content as always. Private calendars show only where they show today.
- **Words:** all from `strings/en.json`. In right-to-left languages the page turns, the clock does not.
- **Screen reader:** the ring is a slider "Time of day" whose value says hour, plan or "free", and the item. Arrow keys move 15 minutes. The switch is a group of buttons.
- **Finger:** starting on the band reads and does not scroll; starting in the middle or outside scrolls.
- **Motion:** bars grow in 200 ms, not at all with reduced motion. The hand moves once a minute.

## 6. Hard cases
| Case | What the page does | Slice |
|---|---|---|
| No town | Grey ring with plans and phone clock; "No town chosen", "Choose a town" | HR-2 |
| Town, no Weather card | HR-2: sun, moon and plans; "Add a Weather card to see the day's weather", with a link. From HR-2b the ring loads the weather itself and the line goes | HR-2, 2b |
| Weather card hidden in Settings | HR-2: its last reading with its age, and "The Weather card is hidden. Show it". From HR-2b the ring loads it itself and the line goes | HR-2, 2b |
| No app key, or no reading yet | Sun, moon and plans; "No weather reading yet" and why | HR-2 |
| Offline, or reading older than an hour | Values stay, with "Weather read 3 h ago" (words of today) | HR-2 |
| Reading from an earlier day | Still used when it holds today's hours (16 days from the card, three from the ring's own store), with its age; else "The last weather reading has nothing for today" | HR-2 |
| Weather missing for some hours | Those bars are left out, the finger says "unknown"; "no rain" is never said while hours are unknown | HR-1, 2 |
| No moonrise or moonset that day | Only the one that happens; neither: "Moon up all day" or "No moon today" | HR-1, 2 |
| Sun never sets or rises | "Sun up all day" or "No sunrise today"; the band follows the real height | HR-1, 2 |
| Town in another time zone | The ring is the phone's day: "The town is 6 h ahead" | HR-1, 2 |
| Phone travels to another zone | The ring redraws for the phone's new clock at the next minute or return to the app | HR-2 |
| Clock change | 24 wall-clock hours. The missing hour stays empty; a repeated hour is one row: temperature of its first pass, the wetter rain. Plans in it all stand in the list | HR-1, 2 |
| Snow, or rain and snow in one run | Own words in header, finger and "All hours", dotted arc with a flake; `nextRain` returns the kind | HR-2 |
| No rain found, but hours unknown | "Rain is unknown for some hours", never "No rain today" | HR-2 |
| Event without an end | Running for 5 minutes, then "earlier"; on the ring 12 minutes wide; it parts the free time | HR-1, 2, 3 |
| A plan starts while a longer one runs | Line 2 names the one that ends last; no "free" before that end | HR-3 |
| Midnight passes while open | The page redraws for the new day; typed text stays | HR-2 |
| Plan over midnight | Drawn to midnight today, from midnight tomorrow; the list prints the real end | HR-1, 2, 3 |
| Two or three plans at once; more | Side by side; from the fourth on "+2" in the list, nothing hidden there | HR-1, 2, 3 |
| Very short plan | At least 12 minutes wide on the ring | HR-1, 2 |
| All-day plan | First in "Any time", not on the ring | HR-3 |
| Task with a time that has passed | Moves to "Any time", tick and buttons stay | HR-3 |
| Task moved to Tonight | Hidden until 18:00 in the lines, the list and on the ring | HR-3 |
| Only untimed things today | Line 1 names the first, line 2 as in section 2; never "Next: Friday" while something due today is shown (a task moved to Tonight is not shown until 18:00) | HR-3 |
| Calendar still loading | Saved plans show; line 2 says "Your calendar is loading", never "Nothing planned". The word "free" appears nowhere: not in the lines, not under a finger, not in the ring's spoken value; there it says "No plan seen" | HR-3 |
| A calendar did not load | The plans that did load, and "A calendar did not load, so this may be incomplete" in place of every line with "free" and of "Nothing planned"; finger and spoken value as in the row above | HR-3 |
| Long name | Two lines at the top, full in the list | HR-3 |
| No list card | The add line offers to add the list; the typed text stays | HR-4 |
| Text typed, not saved, update arrives | No reload; "Update ready" stands above the add line | HR-4 |
| Place with another date, or a clock change within a week | "Thu 01:00"; "clock changes Sun, then 5 h behind" | HR-1, 2b |
| More than three towns saved already | The first three count; Settings says so and has the arrows | HR-2b |
| Two places at nearly the same time | Each has its own row, so letters never touch; same letters twice: a third letter | HR-1, 2b |
| Location refused | "Location is off for Zimpost. Choose a town, or allow it in the phone's settings." The time works; nothing is asked again without a tap | HR-2b |
| Location switched off, no answer in 10 seconds, or offline | "Your location could not be found. Try again" and "Choose a town"; the last saved place and reading stay with their age. No answer from the forecast: the position is kept, its zone comes later | HR-2b |
| "My location" within 1 km of a saved town | The ring shows the place once, as "My location", and the next town takes the free place. The town itself stays unchanged | HR-2b |
| A place without a reading, or offline while adding | Its time, and "no weather yet" in place of the temperature; adding: "Adding needs a connection", the typed name stays | HR-2b |
| Weather card of a place hidden or removed | The ring loads that place itself | HR-2b |
| Three places at 375 and 320 px | One line each; a long name is cut with dots, never the time or the temperature; the ring keeps its size | HR-2b |
| Storage fails or a card breaks | The bar and "This card could not load. Retry" of today | HR-3 |
| Ring code fails to load | The room closes and the rest of the page works. After HR-3 that includes the two lines at the top | HR-2, 3 |
| 320 px, 200 percent text | No sideways scroll; hour labels every 6 hours; shorter hint in the add line | HR-2, 4 |

## 7. Photos
**Four kinds of light to choose, and one fixed picture for the half hour before sunrise (section 2):** sunrise and day (one present picture each), sunset and night (four each: the present one and three new ones). First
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
(History: the only order is `docs/MASTER-PLAN.md` part C.) All on `feat/home-ring`, in this order, one merge to `main` after HR-5, so nobody gets a half-changed page. The first step of HR-2 merges
`main` (with this plan, the model and the six pictures) into it. HR-1, sums and tests that no page loads, was written before the owner's yes; nothing else is built before it. HR-2 needs the yes and HR-0.

| Slice | What | Done when |
|---|---|---|
| HR-0 Test | The model on a phone, only the ring visible, 5 seconds a question. Three people, three made-up days, three questions: start of the next plan, end of the next plan, end of the rain. Days, order and right answers: `docs/home-test.md` | At least 8 of 9 answers right. Fewer: stop. The present page stays and the owner gets a new proposal |
| HR-1 Sums | Written, no page loads it (note below) | Its tests and `check.py` pass |
| HR-2 Ring | Sky header and day line leave. Ring, switch with all items except Places, unit button, finger, arrow keys, row of four, "All hours", header reading; picture choice, `sw.js` rule | Real screen at 320, 375, 1280 px, light and dark, at 07:00, 13:00, sunset, 02:00, with a finger on the owner's iPhone too; every HR-2 row of section 6 forced and seen; each unit and the 12 or 24 hour clock switch by tap and key and stay after a reload; pictures show offline; `test_dayline`, `test_daywx`, `test_skyline` rewritten and passing; `test_steady`; sizes of section 5 |
| HR-2b Places | Zone in the saved forecast, colours, place lines, Places view, "Use my location" and its page policy (if the owner says yes) | Three places at 320 and 375 px, light and dark: name, time and temperature readable, also in a grey picture; a fourth cannot be put on the ring; every HR-2b row seen, with location refused, silent and offline; the network log shows only the rounded position, News asks for no "My location", candle lighting is the same before and after, the glance card shows the same sun minutes as the ring when the first town has the phone's clock and "My location" is off, the backup file does not hold it; an old saved reading still works; the Privacy page names the location; `test_page_policies`, `test_backup`; `/security-review` of this slice |
| HR-3 Plans and cards | Two lines at the top, one plan list, flat cards, "Hide names" | Each HR-3 row of sections 3 and 6 seen; an old saved layout opens with the same cards in the same order, and after the first long press only the moved card has another place; with "Hide names" on and all cards closed no name can be read or heard, also not in a "Due" bar or a phone notification; long press still moves a card; undated tasks seen. `test_today_rank`, `test_taps`, `test_today`, `test_today_tiles`, `test_postmark`, `test_stocks_page` are rewritten for the new page and keep their checks of tick, Undo, Tonight, order and the stocks notice; `test_rtl`, `test_steady` pass |
| HR-4 Menu, add line, look | On every screen; tokens, letters, splash, rule files | Each HR-4 row seen; add works from every tab; no bar covers the add line; on the owner's iPhone, in the browser, the keyboard never covers the line; `test_quickadd`, `test_a11y`, `test_targets`, `test_taps`, `test_font`, `test_shell`, `test_update_delivery`, contrast guard |
| HR-5 Proof | Every browser test, `/security-review`, a rehearsal of going back on the preview (old page, same cards and tasks, `here` and `zp.ringwx` deleted), a fresh checker, two fresh reviewers, the owner's iPhone on the preview (opened in the browser, not installed). Keyboard and finger on the installed app are checked right after the merge, with the step back ready, because previews are never installed | Both reviewers 85 or more, owner's yes, merge, live check, an old install updates with typed text kept |
| HR-6 Own photos | Section 7. Own branch from `main` and own merge, after seven days of real use | No request leaves while picking; each hard case seen; 8 of 10 test photos sorted right; owner's answer on the backup |

**Going back:** revert the merge and build a new version; installed phones get the old page by the normal update. `layout.v1`, tasks and calendars keep
their shape; the old page does not read the extra field `zone`. The build that goes back keeps one small step that deletes `here` and `zp.ringwx`, so no position stays on a phone without a button to remove it. Item and picture choice and own photos are kept, not read.

**HR-1 as written** (local branch, not pushed): `moon-calc.js` and its test from `feat/sky-start`; new `ring-calc.js` and `places-time.js`; tests `test_ring_calc.js`,
`test_places_time.js`, `test_sun_moon_metno.js`. A fresh reviewer found
four faults on 2026-12-25 (hours at a clock change, marks that touch, letters); all are fixed and tested. Two choices: `sun.js` stays untouched (section 5), and the cloud sums became `cover` in `ring-calc.js`.

## 10. Place in the big plan
HR-0 to HR-5 replace ZP-START-1 (row 2b, on the held branch only); HR-6 takes over the own photos of ZP-START-2 and of MP-6. MP-1b and MP-2 are built; the ring
takes over their "done when". MP-3 stays open. The rest of `docs/MASTER-PLAN.md` keeps its order.

## 11. The owner decides
1. This plan: build it as written, starting with the test (HR-0)?
2. PR 202: close it? Its branch stays until the ring is live.
3. The cool page colour and the new letters instead of the cream ground? If no: only the colours and letters stay as today; every other change of HR-4 still happens.
4. "Use my location": may Zimpost ask the phone for its position after a tap, rounded to about 1 km, only for this page's weather, sun
   and moon? It goes through our server to the weather service we use now. Without it, you type your town.
   On 2026-12-23 you decided: weather without a key sends the town only, never the exact location. A yes here widens that to a rounded position, only after a tap. A no keeps that rule as it is.

Later, with HR-6: own photos in the backup file, or not?
The scores of the blind reviews, for this text and for the design, go to the owner together with these questions, also where they are below 85.
