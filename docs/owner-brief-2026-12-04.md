# Zimpost: owner brief, 2026-12-04

What the owner asked for, what the owner answered in a 28-question interview, what 19 other apps
teach us, and the build order. Research behind it: `docs/COMPETITORS-2.md` (round 2) and
`docs/COMPETITORS.md` (round 1). This file adds to `docs/PLAN.md` (decision 33); where the two
disagree, section 6 below lists the change PLAN needs. No code was written for this brief.

## 0. In one picture

```mermaid
flowchart LR
  A[A. Quick wins<br>tap units, fold everything,<br>pick and order home cards] --> B[B. Calendar<br>Google Calendar style,<br>layers, groups, sets]
  B --> C[C. Daily helpers<br>to-do, + button,<br>search, Morning Edition]
  C --> D[D. Sharing<br>round QR code, joint calendar,<br>control centers, reminders]
  D --> E[E. New cards<br>sports, photo, stats, tools,<br>habits, meals, fun]
```

Work already in flight (news on `feat/9-news`, the rain strip) carries on beside this.

## 1. What the owner decided

| Topic | Answer |
|---|---|
| Who it is for | The owner, family and friends now. Built so anyone could use it later. Free for everyone. A public launch still needs the legal contacts first. |
| Units | Tap any unit, anywhere, and that kind of unit changes everywhere at once. Not a Settings item. Covers weather and distance, time and date style, and money. |
| Notes and the phone's notes | Two bridges: send and bring in by hand, and an Apple Shortcut button (after a real phone test). Voice notes live inside Notes. |
| Sharing notes | Notes and voice memos can be sent to WhatsApp and other apps from a Share button. |
| Calendar day view | Google Calendar is the guide for look and behaviour. The whole month stays on top; the tapped day opens large with hours and half hours. |
| Calendar editing | Like Google Calendar: tap an empty slot to add, drag to move or stretch, tap an event to edit everything. |
| Calendar layers | A tick box next to each calendar name. The user makes groups, chooses what is in each, or uses no groups. Groups fold. Saved sets. One "hide private" switch. |
| Share: live or copy | The sharer picks each time: stays live, or a one-time copy. |
| Share: what the receiver may do | A shared calendar is look-only. The receiver may rename it, recolour it and hide it on their own screen. |
| Joint calendar | When sharing, there is an option to add a new calendar that belongs to both people. Both add and edit, both see changes in real time. |
| Share: merging | The shared calendar looks merged into the receiver's own calendar, keeps a tick box, and leaves cleanly. A "Make it mine" button copies events for good. |
| Share: which calendars | The sharer picks one, some or all calendars and gives the bundle its own name. |
| Share: detail | The sharer picks each time: full details or busy times only. Private calendars are left out unless ticked. |
| QR code | A round Zimpost code that any phone camera reads, with a moving ring. Not Apple's swirling code. |
| Share from afar | A one-time link is allowed, but only with a second check (a short code sent another way), so a stolen link alone opens nothing. |
| New friend scans the code | Zimpost opens in the browser, shows the shared calendar at once and invites them to join Zimpost. |
| Identity | Start with no accounts (the phone holds the key, plus a recovery code). An optional sign-in may come later. Nothing readable is kept on a server. |
| New cards | To-do and reminders, habits and trackers, people and birthdays, handy tools, links and files, meals and recipes, sports, featured photo, a separate Stats card. |
| Sports card | Scores and results, standings, and games as a calendar layer. Modelled on the best score sites. |
| Featured photo | The user's own picked photos, a world photo of the day, both or neither: the user chooses. |
| Stats card | Charts and breakdowns by day, week, month and year. The user selects one or several months or years to see together. |
| Home page | The user chooses which cards and topics show and in what order. Not everyone wants sports or news. |
| Folding | Every card, every section and every Settings group folds. Zimpost remembers how it was left. "Fold all" and "Open all" on each screen. |
| Editable | Names, what shows inside a card and in what order, colour and icon, plus any other personal touch Claude can think of (section 4). |
| Wow features | One + button for everything, one search box, a "Morning Edition" brief that can be read aloud, daily delight, countdowns and streaks, wall mode, fridge door, monthly recap, split the bill. |
| Control centers | Family, Roommates, Trip or event, Care circle, Club or team. |
| Reminders | Yes, but only for people who turn them on and only for the things they choose. All editable in Settings. |
| Accuracy | Accurate and current information everywhere. |
| Build order | The owner chose: quick wins, then sharing, then new cards. Claude placed the calendar work and the daily helpers between quick wins and sharing, because sharing shares the calendar. The owner accepted this order on 2026-12-04. |

One reading to confirm: the owner wrote "however google maps does it"; this brief reads it as
Google Calendar.

## 2. Honest limits, and what we do instead

| The wish | The limit | What Zimpost does |
|---|---|---|
| Connect to the phone's Notes app | Apple gives websites no way to read or write Apple Notes. An iPhone web app also cannot receive a share from another app. | A Share button sends a note out. Import by paste or by a Markdown file. A Shortcut the user installs can carry a note across by hand. |
| Featured photo from the phone | A website cannot look through the photo library. | The user picks photos once; copies stay on the phone; one is featured each day. |
| Apple's swirling code | It belongs to Apple and normal cameras do not read it. | A standard QR code drawn round, in Zimpost colours, with only the ring moving. Must be tested on real phones. |
| "One-time copy" with no server | A QR code holds about 2 KB, far less than a calendar. The interview form said a one-time copy needs no server; that was wrong for all but tiny calendars. | The QR carries only a key. The copy waits encrypted on the server for a short time (for example 24 hours), then is deleted. Still far simpler than live sync. |
| Live sharing and a joint calendar | Needs the encrypted sync engine (PLAN slices 16 to 19). | Designed first by Opus, then built. Until then, one-time copies. |
| Reminders when Zimpost is closed | Needs a small server piece (Web Push) and the user's permission on each phone, Home Screen install only. | Opt-in per person and per topic. The server learns a time to ring, never the event text, as far as the design allows. |
| Live sports scores | No free score source has been checked yet for accuracy, limits and terms. | A research slice comes before any sports code. Terms questions go to the legal contacts. |
| Sharing a voice memo to WhatsApp | Sharing files from a Home Screen web app is not verified. | First proof item of that slice, on the owner's iPhone. |

## 3. What the 19 apps teach us

Full tables and links: `docs/COMPETITORS-2.md`. Most rows there are ESTIMATED (fewer than three
sources); Reddit could not be read.

- **Most loved:** one daily view that merges events, tasks and lists (Twos, Any.do, TickTick,
  Morgen). Zimpost takes it as the Today line and Morning Edition.
- **Most hated:** paywalls on basics, ads, slow and heavy phone apps, weak offline use. Free,
  light and device-first is Zimpost's selling point; keep a size budget.
- **Layers:** Fantastical's saved "Calendar Sets" are the best model. Users call Google's
  toggling cumbersome, so Zimpost follows Google for the look and adds sets and one-tap groups.
- **Tap a unit:** Windy cycles wind units by a tap on the unit and applies it everywhere. Nobody
  was found doing it for every unit on every screen.
- **Sharing:** TimeTree joins people by link or a QR code the normal camera reads. No app was
  found that lets a sharer bundle a chosen set of calendars under a new name. That is new.
- **Do we need more than 20?** No. Themes repeat. The weak spot is evidence quality. Worth a
  later look: real user reviews of calendar layers on phones, and hands-on tests on a phone.

## 4. Personal touches (the owner asked Claude to add more)

Rename anything; reorder and hide parts inside a card; colour and icon per card and section;
light, dark or automatic; palette variants inside the logo palette; text size; roomy or compact
spacing; card size; several home pages (for example Home, Work, Family); a greeting name; which
page opens first; week start day; first calendar view; own photo as a quiet background; sounds
and motion on or off. Each is stored with the layout (PLAN 6.3), so updates never reset it.

Accuracy rule for every card with live data: show the source and an "updated" time, mark old
data as old, refresh on return to the app, and never show a stale number as current.

## 5. Build order (proposed slices)

Each slice fits one session and ends shown on the real screen at 375 px. Sonnet builds; Opus
designs D0 and reviews anything with keys. Ids are temporary until PLAN section 10 is renumbered.

| Id | Slice | Done when |
|---|---|---|
| A1 | Tap units everywhere | A tap on any printed unit on any card flips that unit family in every card at once; wind cycles its real set; the Units row is gone from Settings. |
| A2 | Tap time, date and money | A tap on a time switches 12 and 24 hour; on a date, the order; on a currency, the shown currency (rates from `/api/fx`, with "as of"). |
| A3 | Fold everything | Every card section and every Settings group folds; state survives a reload and an update; "Fold all" and "Open all" work. |
| A4 | Home: pick and order | A "What shows" list turns cards and topics on or off and reorders them (joins PLAN slice 4, move and edit). |
| B1 | Google-style month and day | Month stays on top; a tapped day opens below with hour and half-hour rows, scrolled to now; tap a slot to add; tap an event to edit all fields. |
| B2 | Drag to move and stretch | Hold and drag changes the time; the bottom edge changes the length; works by touch on the iPhone. |
| B3 | Layers | Tick box per calendar; user-made groups that fold; saved sets; "hide private" switch. |
| C1 | To-do and reminders | Tasks with due dates show in the calendar and the Today line; in-app reminders only. |
| C2 | The + button | From any screen, typed or spoken text becomes an event, task, list item, note or expense after one confirm. |
| C3 | One search box | One query finds notes, events, tasks, lists, saved news and budget entries (the `search(query)` hook). |
| C4 | Morning Edition | A newspaper-style brief of the day with a clear end; one tap reads it aloud. |
| D0 | Sharing design (Opus) | PLAN slice 16 widened: identity with no accounts, round QR, link plus second code, look-only shares, joint calendar, busy-only, copy versus live, reminders, threats. |
| D1 | One-time copy by QR | A chosen bundle of calendars, with its own name, reaches a second phone by QR; it appears as a layer; "Make it mine" works. |
| D2 | Live shares and the joint calendar | PLAN slices 17 to 19; changes appear on both phones. |
| D3 | Control centers | One-tap shared spaces: Family, Roommates, Trip, Care circle, Club; with fridge door and split the bill. |
| D4 | Reminders by notification | Opt-in per person and per topic; editable in Settings; proved on the owner's iPhone. |
| E0 | Sports data research | A checked, free score source with terms read, or a clear "not possible for free". |
| E1 to E9 | New cards | Sports; featured photo; Stats; handy tools; habits; people and birthdays; meals and recipes; links and files (after a safety design); daily delight, countdowns, monthly recap, wall mode. |
| N1 | Notes bridges | Share out (text and voice memo), import by paste and Markdown, the Shortcut test. |

## 6. What changes in PLAN.md

- Section 4 (out of scope): push notifications move in scope as opt-in (D4). "Any non-family
  user" changes to invited friends; a public launch stays out until the legal contacts answer.
- Decision 21 addendum (family calendars only through the owner's Google): Zimpost's own
  sharing is added beside it.
- Decision 27 (no logins): confirmed as the starting point, with an optional sign-in later.
- Widget 7 sharing ("an events snapshot"): now look-only shares, copy or live, plus a joint
  calendar that both sides edit.
- Settings: the Units row is removed (A1). `js/lib/wx-units-tap.js` already does the tap on the
  weather card and is the base to widen.
- Section 10: the slices above need numbers and a place among slices 4, 6, 7 and 9 to 20.
  PLAN.md is at 57 KB of its 60 KB limit, so the merged slices must be trimmed first.

## 7. Questions for Omer Hanegbi or Omri Siri (not answered here)

1. Friends outside the household using Zimpost, and later a public launch: terms, privacy
   notice, age limits.
2. An optional sign-in: what account data may be held and where.
3. Notification text passing through Apple's and Google's push services.
4. Sports scores and standings: display terms of any source.
5. Care circle (medicine lists, a child's or parent's appointments): health and child data.
6. Links and files: keeping important papers on the phone, and sharing them.
7. Split the bill: confirm that keeping score, with no money moved, needs nothing more.
8. A world photo of the day, and photos of other people on a shared fridge door.

## 8. To verify before the slice that needs it

- Web Share from the installed Home Screen app, with text and with an audio file (N1).
- Apple Notes Markdown export contents on iOS 26, and the Shortcuts note actions (N1).
- `qr-code-styling` (MIT) round code read by an iPhone and an Android camera (D1).
- Web Push on an installed iPhone web app (D4).
- Google Calendar's phone behaviour by hand, since reviews of it were thin (B1).
- Touch drag inside a scrolling day grid on iOS (B2).
- A free sports source: accuracy, limits, terms (E0).
