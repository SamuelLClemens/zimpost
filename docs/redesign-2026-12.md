# Zimpost redesign, December 2026 (ZP-REDESIGN)

Status: plan and mock-ups. Nothing in `site/` changes before the owner picks a direction.
Mock-ups: `docs/mockups/zp-redesign-2026-12-17/` (start with its `README.md`). Example data only.

## 0. In short (plain words)
- **Home** is one dashboard with everything on it. Today becomes the top part of Home.
- Every card opens **its own full page**. Home is always the first button, and every page also has a Home button at the top.
- **One Edit button** on Home changes everything: move, resize, hide, add.
- **News has big pictures**, laid out like a news site, using free-licence pictures and our own maps.
- **The family** gets one shared page on each phone, and one big screen on the iPad for everybody.
- Nothing the owner has set up is lost. Cards, order, notes, lists and settings carry over as they are.
- Three directions to choose from: **A Dashboard** (recommended), **B Front page**, **C Family board**.

## 1. What the owner asked for, and where it is answered
| Owner's words (2026-12-17) | Answer |
|---|---|
| "see and access everything I need in one place" | Home, section 4 |
| "connect with other members of the family" | Family page and sharing, section 7 |
| "a family control center on an ipad that is used by all the family" | The family screen, section 7 |
| "the news to show pictures" like BBC and CNN | Picture-led News, section 6 |
| "a dashboard like the way that edge browser home screen has one" | Direction A, section 3 |
| "click into one thing it brings you to a more detailed page" | Detail pages, section 5 |
| "always a way to get back to the home page" | The Home rule, section 5 |
| "edit everything" | One Edit mode, section 4.3 |
| "accessible and fun and keeps me organized" | Sections 4, 8 |
| "use the tools from the youtube videos" | Section 2.2 |

## 2. What we learned from

### 2.1 The leaders
Rule: a claim with fewer than three agreeing sources is marked ESTIMATED. Home-page designs change
often; the BBC and CNN material found is old and is used for lasting ideas only, not as a
description of those sites today. Both sites refused our automated reading on 2026-12-08
(`docs/news-design.md`), so they were not opened again.

| Leader | What it does | What we take | What we leave |
|---|---|---|---|
| **Edge new tab page** | Search at the top, a row of quick-link tiles, then a news feed; a picture behind; ready-made layouts plus Custom; one settings control at the top right (several guides agree; the two pages read in full are from 2020 and 2026) | One box at the top, quick tiles, cards, then picture news. A scene behind the top. One Edit control in a fixed place. | Links picked by tracking what you visit. A feed that never ends. Parts you cannot turn off. |
| **BBC** | Large pictures, clear section labels, a bigger headline for the main story (reports of 2010 to 2015, ESTIMATED for today) | One clear lead; size shows importance; a section name on every block. | A rotating carousel. Pictures so large that the words disappear (users complained in 2015). |
| **CNN** | Stories are cards, cards sit in containers, containers sit in zones that rearrange by screen width (one designer's case study, 2015, ESTIMATED) | The same three-level build: story, block, zone. One News page works at every width. | Heavy pages: one 2015 test measured 21.5 seconds to load. Headlines printed over busy pictures. |
| **Skylight, Hearth, Cozi** | Studied with links in `docs/family-command-centre-design.md` 5b. New: Skylight's large model hangs either way up and offers day, week and month (vendor page only, ESTIMATED). Hearth uses big pictures and taps for children's routines (sponsored review, ESTIMATED). | A colour for each person everywhere; tick with one tap; both ways up. | Yearly fees; everybody sees everything. |

Links: https://www.howtogeek.com/659869/how-to-customize-microsoft-edges-new-tab-page/ (2020) ,
https://learn.microsoft.com/deployedge/microsoft-edge-enterprise-ntp (2026) ,
https://www.windowscentral.com/how-customize-new-tab-page-new-microsoft-edge (search summary only) ,
https://www.journalism.co.uk/bbc-launches-redesigned-news-website/ (search summary only) ,
https://mobilemarketingmagazine.com/bbc-redesigns-homepage-for-mobile-criticised-by-users/ (2015, search summary only) ,
https://mbarilla.pages.dev/projects/cnn-redesign (2015) ,
https://digiday.com/media/cnns-latest-redesign-puts-mobile-social-core/ (2015) ,
https://myskylight.com/compare-calendars (vendor) ,
https://www.thequalityedit.com/articles/hearth-vs-skylight-review (2026, sponsored by Hearth).
Eleven more leaders are in `docs/design-leaders-zimpost.md` and still apply.

### 2.2 The YouTube design videos
Two design videos were found in the earlier work sessions. The owner supplied both. Each lesson below
rests on one video, so it is ESTIMATED under the three-source rule. If the owner meant another video,
its link is still welcome.

**Video 1.** "I Found The Best Hack AGAINST the Vibe-Coded AI Look (UI Libraries)", channel RoboNuggets,
https://youtu.be/rXAUswb1pyM (supplied 2026-12-17). Read from its transcript in an earlier session; its
PDF guide is behind a sign-up and was not read.

| What it teaches | How this redesign uses it |
|---|---|
| Give the builder a short written design system to read first | `docs/DESIGN.md`, one page: colours by role, type, spacing, radius, motion, tone, do and do not. Written in ZP-RD1, read before every slice. |
| Name the exact part, so nothing is improvised | Each slice names its part: `<details>` for Later, `<dialog>` for Add and card settings, the postmark module, the news story block. |
| Build in three layers: fundamentals, features, flair | Fundamentals RD1 to RD4; features RD5 to RD10; flair is the Postmark, the Sky line and the drawn sky. |
| Be choosy; every library adds weight, and mixed libraries look like several products | No library is added. The ones shown are made for React or Tailwind, which this app does not use. We take the patterns (a note that slides in with Undo, one search box) and build them small. |
| Check that a library is still maintained | Last release, licence and size are checked before anything is ever added. |

**Video 2.** "Nano Banana 3 Just Changed Claude Web Design Forever", channel Nate Herk,
https://youtu.be/7DuqiSJj5kA (supplied 2026-12-16 for the Better Volunteer site). Only its title and
description were read, not the spoken words, so the steps in it are not claimed here.

| What its description says | How this redesign uses it |
|---|---|
| One picture is split into separate layers, and the layers make a page with depth | The sky at the top of Home is drawn in layers (sky, sun or moon, far hills, near hills), so it can change with the time of day. |
| It uses a Google image model with an API key | Not used. It needs an account, a key and perhaps a payment, which is the owner's decision. Our layers are drawn by the app, free and tiny. |

Layers that move while you scroll are left out of Home: it is a page for quick daily use.

## 3. Three directions
All three share the same parts: the same pages, the same Home rule, the same Edit mode, the same
family screen, the same data. They differ in what Home looks like and what comes first.

| | A. Dashboard | B. Front page | C. Family board |
|---|---|---|---|
| Idea | A personal control panel, like the Edge home screen | Your own morning newspaper | The family's day comes first |
| First thing you see | A drawn sky for the time of day, one box to add or find, the thing to do now | A big picture story next to "Your day" | A row for each person with their day on it |
| Cards | Different sizes: big for what matters, small for the rest | Newspaper sections with thin lines, no boxes | Large blocks in each person's colour |
| News on Home | A picture row below the cards | The main thing on the page | Small, at the bottom |
| Best for | Everything in one place | Reading | A busy household |
| Weak side | Needs good default sizes, or it looks crowded | Tasks get less room | Almost empty until others join |
| Size of the work | Medium | Medium | Large: needs sharing to be useful |

**Recommended: A.** It is the closest match to the owner's words, it keeps the Now, Next and Later
list the owner chose on 2026-12-16, and it works on day one for one person. The picture-led News page
from B and the family page from C are built inside A as full pages, so choosing A drops neither.

The audit of 2026-12-17 faulted "12 equal tiles". All three remove that: size now says what matters.

## 4. Home

### 4.1 The name
The first page is called **Home** everywhere: button, title and back link. "Today" stays as the name
of the part that shows Now, Next and Later. The address stays `#/`, so installed copies keep working.

### 4.2 What is on Home (direction A)
1. **Top band.** Greeting, date, weather now, in front of a scene drawn by the app for morning, day,
   evening or night. The Sky line is the lower edge of this band (section 8).
2. **One box.** Type to add ("Dentist Friday 9am") or to find. Today these are two places.
3. **Today.** Now, Next, Later. Same ranking rules as now (`lib/today-rank.js`, `today-plan.js`).
4. **Quick tiles.** Small round shortcuts to the owner's own websites, starting with ZimplyTax and Phone
   Checkup. The app's own pages are cards, so they are not repeated here. The links are typed on the
   device and stored there as a small piece, never in the repo.
5. **Cards.** Small, medium or large. Each shows its real value, as built in ZP-TILES-INFO.
6. **News in pictures.** One lead and three more, then "All news". It ends; it does not scroll forever.

### 4.3 Edit everything in one place
- One **Edit** button, always at the top right of Home. It opens Edit mode on the page itself.
- In Edit mode the cards become one list, in the same order. Each row has: size (S, M, L), move earlier,
  move later, settings, remove. Buttons, not only dragging, so it works with one thumb, a keyboard and
  a screen reader.
- **Add a card** sits below the list and shows every card that is not on Home.
- **Remove** keeps the existing 30-day undo. **Done** closes Edit mode. Each change saves at once.
- Every detail page has its own **Edit** button in the same corner, for that card's settings.

### 4.4 Every screen size
| Screen | Home | Way around |
|---|---|---|
| Phone, 375 px | One column; small cards two across | Bar at the bottom: Home, News, Calendar, Lists, Family |
| iPad upright, 768 and 820 px | Two columns; Today full width | Same bar at the bottom |
| iPad sideways, 1024 and 1180 px | Three columns; Today stays on the left | Narrow side bar, Home first |
| Desktop, 1440 px | Four columns filling the width | Side bar with names, Home first |

"More" leaves the bar. Its content is already cards, so it lives on Home, and Settings sits at the
top. The old address `#/more` keeps working and opens the same cards, so no saved link breaks.

## 5. Detail pages and the Home rule
- Tapping a card opens a full page for it, at `#/c/<card id>`. Cards that already have a page
  (News, Calendar, Lists) open that page.
- **The Home rule:** Home is the first button in the bar or side bar on every page, and every detail
  page also has "Home" at the top left. The phone's own back action works too. Home comes back at the
  place where you left it.
- A page that holds unsaved typed text is kept, as the router already does today.
- An address that does not exist says so and offers Home. Today it silently shows Today (audit).
- Each page has the same order: title and Edit, the main answer in large type, the detail, then where
  the data came from and when.

## 6. Picture-led News
- **Layout:** one lead with a wide picture; then two or three medium stories; then sections (World,
  Business, Science, Sport) each with one picture story and text lines beside it.
- **Words sit under pictures, never on top of them.** Text stays readable on any picture.
- **Every story has something to look at**, in this order: a free-licence photo with its credit; our
  own map of the place; a drawn section tile. No empty grey boxes.
- Every picture that is not from the event says so, as it does now ("Photo of ..., not of the event").
- A story page shows the picture, the summary we hold, the source, the map, and a link to read it.
- The lead picture loads first; others load when they come near. Space is kept, so nothing jumps.
- Buttons become quiet text links: the audit found them heavier than the headlines.
- It ends with "That is the news for now".

**Open decision, not switched on: pictures from the publishers** (as BBC and CNN show their own).
The last recorded answer is "No, not yet". The layout works the same with or without them. Rights
questions go to Omer Hanegbi or Omri Siri (legal item 16 in `docs/news-design.md`); this document gives no
view on them. If the answer becomes yes, pictures still go through our own server.

## 7. The family

### 7.1 Two places
- **Family page** on each person's own phone: who is doing what today, the shared lists, dinner, and
  messages. It shows only what each person chose to share.
- **The family screen** on the iPad, at `/wall/`, always on, for everybody.
The full design is `docs/family-command-centre-design.md`. This section adds what was missing.

### 7.2 Who may see what on a screen everybody uses
This is the rule that keeps a shared screen safe:
1. The iPad **never signs in as a person**. It joins as its own member, called the family screen.
2. It receives only items that someone marked **"Family phones and the wall"**. Everything else is
   never sent to it, so there is nothing private on the iPad to find.
3. Each shared calendar is set to **"Busy only"** or **"Title and time"**. New ones start at "Busy only".
4. Money, notes, health, stocks and the "If I am gone" folder **cannot** be shared to the wall.
5. When somebody ticks something, the screen asks **"Who did it?"** with coloured names. It is a label,
   not a sign-in.
6. **Guest view**, one tap: the screen shows only the clock, the weather and a picture.
7. Settings are behind a PIN in a corner.
8. No child account and no data about a child's own account before Omer Hanegbi or Omri Siri answer.

### 7.3 Both ways up
- **Sideways:** time and weather on the left, everyone's day in the middle, lists and messages on the
  right.
- **Upright:** time and weather across the top, everyone's day below, then lists and messages side by
  side.
- Touch targets 64 px, main text at least 28 px, so it reads from across a room. It dims at night.

### 7.4 What works before sharing is built
Slices FAM1 to FAM5 need no sharing: the screen itself, weather, a list and a message board that live
only on the iPad. So the family can start using it early.

## 8. Fun, and the two features already ordered
Both stay ordered and are built **before** the redesign slices, in this order, because neither needs a
new layout.

| Feature | Where it lives in A | In B | In C |
|---|---|---|---|
| **ZP-DONE-FEEL (the Postmark)**: finishing a task stamps it, with Undo | On Now, Next, the to-do page and the family screen | On the "Your day" column | On each person's row |
| **Sky line**: sunrise to sunset with "now" marked, moon at night | Lower edge of the top band | The line under the newspaper title | The time scale above everyone's day |

To make them carry over, each is built as its own module that draws into the place it is given, with no
knowledge of the page around it. The redesign then moves them without rewriting them.

Two things the mock-up taught us about the Postmark: it sits where the date was, never over the words, and
its entrance made a 375 px page 13 px too wide until the page area was clipped. Both go in the slice's test.

Also fun, and kept from `docs/IDEAS.md`: Today's stamp (top band), Where is this? (a medium card),
A year ago (one quiet line under Today). Kept rules: no streaks, no guilt, no red "missed" state,
still under reduced motion.

## 9. What carries over, and how nothing is lost
| What exists | What happens |
|---|---|
| Cards, their order, size and settings (`layout.v1`) | Read as they are. One new optional field only: `tile` (small, medium, large). Old fields are never rewritten. |
| Cards without a `tile` value | Get one when drawn, from the card type. It is saved only when the owner changes it. |
| A card moved by the owner (`ordered: true`) | Keeps its place. |
| Removed cards | Stay in the bin for their 30 days. |
| Unknown card types | Stay, shown as "Update needed". |
| All piece data: tasks, notes, budget, people | Not touched. |
| Old addresses: `#/news`, `#/calendar`, `#/lists`, `#/more`, `#/search`, `#/settings` | All keep working. |
| Going back to an older version | Works: the old version ignores the new field. |
| Typed text during an update | Kept, by the existing "Update ready" rule and its browser test. |

A test proves it: load a saved layout from today's version, open the new Home, and compare every old
field before and after.

## 10. Build plan: small slices
**First, already ordered:** ZP-STEADY, then ZP-DONE-FEEL, then Sky line.
ZP-STEADY merged on 2026-12-17 (#170). ZP-DONE-FEEL was being built the same evening.

| Slice | What it delivers | Done when |
|---|---|---|
| **ZP-RD1** Pages and the way home | Every card opens its own page; Home rule; unknown address says so; the one-page `docs/DESIGN.md` | At 375, 820, 1180 and 1440 px every card opens, and Home returns to the same place |
| **ZP-RD2** New Home frame | Top band, one box, Today, the wide grid, the new bar | No empty side at 1440 px; today's saved layout opens with nothing changed (test) |
| **ZP-RD3** Card sizes | Small, medium, large for each card | Every card has all three sizes; no text cut at 375 px |
| **ZP-RD4** Edit mode | One Edit button; move, size, settings, remove, add | All done with one thumb and with a keyboard; undo works; data unchanged (test) |
| **ZP-RD5** Picture-led News | Section 6 page and story page | Every story has a photo, map or tile with its credit; nothing jumps while loading |
| **ZP-RD6** News on Home | Lead and three stories | Same pictures as News, no extra download for the same picture |
| **ZP-RD7** Settings and More | Short Settings list; More folded into Home (takes in ZP-MORE) | Settings under two screens at 375 px; `#/more` still works |
| **ZP-RD8** iPad | Both ways up for Home, News, Calendar (takes in ZP-CAL-WIDE) | Checked at 768, 820, 1024 and 1180 px |
| **ZP-RD9** Family screen, first version | FAM1 to FAM5, plus upright | Runs a full day on the owner's iPad |
| **ZP-RD10** Family page | On the phone, with your own items first | Useful for one person; says plainly who can see what |
| **ZP-RD11 onward** Real sharing | FAM6 to FAM22, with PLAN slices 16 to 19 | Each part passes an independent security review and has the owner's written yes (D-S11) |

ZP-FIRSTRUN and ZP-QUICKADD-2 keep their place in the build order: FIRSTRUN goes after RD4, so the
first visit teaches the new Home once; QUICKADD-2 goes with the one box in RD2. The re-score, ZP-I18N2,
ZP-ONEVOICE and ZP-MEASURE-2 stay after the redesign.

Choosing **B** swaps RD5 and RD6 to come right after RD1. Choosing **C** moves RD9 and RD10 right after
RD2, and most of its value waits for RD11.

Each slice ships alone, behind the normal update path, and can be rolled back alone.

## 11. Risks
| Risk | What we do |
|---|---|
| Home becomes crowded | At most two large cards by default; the rest small. Count before and after. |
| Pictures make Home slow | Four pictures at most on Home; fixed space; loaded late. Measure before any speed claim. |
| A drawn scene hurts contrast | Text sits on the flat part of the sky, whose colour is fixed per theme and checked by the contrast guard. |
| Large change to a page used every day | One slice at a time; the saved-layout test runs on every PR. |
| The old iPad cannot run it | It is an older one (owner, 2026-12-17). FAM1 tests on the real device before more is built. |
| `docs/PLAN.md` is nearly full (49,176 of 50,000 bytes) | The plan lives here; PLAN.md gets one line when ZP-STEADY has merged. |

## 12. Decisions by the owner
Answered by the owner on 2026-12-17, in the question form, after the mock-ups were shown:
1. **Direction: A, Dashboard.** The build order in section 10 stands as written.
2. **Pictures from publishers: stay off.** News gets the big-picture look with free-licence photos and
   our own maps. Omer Hanegbi or Omri Siri answer the rights question before anything changes.
3. **The family iPad exists and is an older one** (more than about 5 years). Model and iPadOS version:
   not known yet. The device check (FAM1) therefore comes before ZP-RD9 is planned in detail, and no
   redesign slice may assume a new Safari.

Later, when needed: who is in the family and their colours (Q3), calendar detail (Q4), night dim (Q5).
