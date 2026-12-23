# Zimpost: one new plan for everything (approved by the owner, 2026-12-23)

Compared: the Gemini plan, the GPT plan, what is on `main` at 2a4ff02, and every open item in `docs/PLAN.md`.
Method: 60 ideas, shuffled, with no names on them, were judged by a council of five. The names were matched after the vote.
Status: APPROVED by the owner on 2026-12-23 (form). It completes and widens slice ZP-RD2-COMPARE and replaces the build order of RD2: own photo moves to MP-6, the low quick add to MP-5, the evening close to MP-9.
The first part of MP-1, the sky header (ZP-RD2-1), is PR 192, built in its own session.

### The owner's decisions (form, 2026-12-23)
1. This plan and this order: yes.
2. Calendars stay, with sign-in. The owner's words: "i still want the calendars to work and the ones I am logged into I want to keep the log in if we can, if we need to I can log in again but I for sure want to have a calendr the way it was discribed". This overrules the council, which voted to stop Gmail and Outlook sign-in. It is now MP-8b and MP-8c.
3. Weather without a key: yes, town only, through our server, never the exact location; the page says so plainly.
4. Reminders with the app closed: yes, with limits. The server keeps the phone's notification address and the times, never the reminder text, and deletes them when the person switches reminders off. Tested on the owner's iPhone first.
5. Bigger stocks section, habits month grid, stamp and Sunday postcard, paper and sage look, outside chart library: the council proposed to stop them, the owner did not drop them. They are PARKED: kept in the backlog, not scheduled.

## 1. The promise

**Zimpost is a living picture of your day. You see your day instead of reading it. It thinks one step ahead, and then it lets you go.**

What it will not be: a wall of equal boxes, a chat robot, an endless feed, a game with streaks, a bank app or a social network.

## 2. The verdict

| Area | Today | Verdict |
|---|---|---|
| Privacy, safe updates, tests | Strong (audit 2026-12-17: Security 8, Tests 8) | KEEP |
| Look of Today | Tidy but generic, cut-off facts (Visual design 4) | CHANGE first |
| First day for a new person | Weather and news fail without a key, without a reason (Task flow 5) | CHANGE early |
| Adding things | Quick add makes tasks only | CHANGE early |
| Lists, Calendar, More, News | Work, but do not look like one product | CHANGE |
| Calendars | Secret links work, read only; Gmail sign-in is only a test button, Outlook sign-in does not exist | KEEP the links, BUILD the sign-in |
| Reminders | Only while the app is open | BUILD, approved with limits |
| Family sharing | Designed, not built | BUILD last, after a security review |
| More specialist cards | Many planned, few improve the daily page | STOP or LATER |

"100 times better" is the direction. Section 8 holds targets that can be measured.

## 3. What the council decided

41 of 60 ideas were voted to build, 14 to wait, 5 to stop. This section shows the votes as they fell; the owner's decisions above come first. "BUILD, changed" means that more members wanted a change or a merge than wanted the idea as it stood.

| Whose idea | Ideas | Build | Later | Stop | Average mark |
|---|---|---|---|---|---|
| Gemini | 23 | 16 | 6 | 1 | 5.9 |
| GPT | 21 | 15 | 5 | 1 | 6.2 |
| Zimpost before | 28 | 16 | 8 | 4 | 5.7 |
| Claude | 5 | 5 | 0 | 0 | 8.4 |

An idea can come from more than one plan, so the rows add up to more than 60.
Claude's group is small and was written last, after both other plans were read. Its higher average is therefore not proof of better ideas.
The five members are all Claude models and may share a taste. The names were hidden, but that taste cannot be ruled out.

### Where the members agreed
- The first job is the look and the daily page. All five put the look and the day line near the top.
- The day line needs a plain list under it. All five: the list idea (55) is not a rival, it is the other half.
- "One thing" and "three priorities" are one feature: one large, up to two small.
- Hints are the engine, and the umbrella is the first hint.
- Four of five would stop the habits month grid, because empty squares show missed days.

### Where they disagreed (not hidden)
- **Month of skies:** marks from 4 to 9. The skeptic would wait: a lovely demo, and gaps feel like guilt. Kept, moved late, and changed so that no gap is ever shown.
- **Home wall:** marks from 3 to 8. Three would wait for sharing. Kept as a later slice on one device.
- **Locked backup:** the security member wants it first. The others want the look first. Middle way: safety copies in slice 7, and its review starts early.
- **The day line:** the highest mark, but the skeptic warns that people may admire it and never drag it, and the architect that dragging is a hidden action. If one week of use shows that, the list leads and the line follows.

### New ideas from the council, not in any plan
| Idea | From | Place |
|---|---|---|
| Leave-by: type the travel minutes once; the line shows "leave at 07:50" as a shrinking block. No location | architect, user | 8 |
| "Ring me": send one item to the phone's own calendar with an alarm, no server | skeptic, cost | 8 |
| Works in the first minute without a key, after choosing a town | skeptic, architect | 4, approved: town only |
| Welcome back: after days away, only what still matters | user | 9 |
| Undo everywhere and a 30-day bin | cost | 5 |
| Undo to yesterday: dated safety copies on the phone | security | 7 |

## 4. The order of work

One slice at a time. "Ideas" are the numbers in section 5. After slice 4 the owner uses the site for a week, then confirms the rest.

| No. | Slice | What the owner notices | Done when | Ideas and old items |
|---|---|---|---|---|
| 1 | MP-1 The sky and the shapes | The page opens on the real sky; no two neighbouring cards look alike | Real screen at 375 px and wide, day, night, no city; text readable on every sky | 25, 29, 60; RD2-1 (unfinished work exists), RD2-3, ZP-TODAY-CARDS, loading shapes |
| 2 | MP-2 The day line | Slide through the day, tap a gap to fill it, plain list below | "What is next, when am I free" answered in 5 seconds, with and without dragging | 43, 55; RD2-2 |
| 3 | MP-3 A short Today | One large thing, two small ones, then an end | No cut line at 375 px; what is folded shows a count; critic 40 of 50 | 3, 5, 9, 12, 42, 56; This Evening |
| 4 | MP-4 A true first day | A useful page in two minutes | A test person without a key has a working day; the privacy table matches the real network calls | 33, 36, 47, no-key start; ZP-FIRSTRUN, ZP-KEY |
| | **Stop: one week of real use** | | The owner confirms or changes the rest | |
| 5 | MP-5 Capture anything | One box for a task, shopping, a note, spending, an event | Five kinds saved, nothing guessed silently, "every Monday" works, everything can be undone for 30 days | 4, 17, 27, 31, 48, bin |
| 6 | MP-6 Make it yours | Sky or own photo, sizes, order, colour, text, in one place | Ten changes without help; all survive an update | 6, 23, 49; RD2-4, RD2-5 |
| 7 | MP-7 Nothing gets lost | "Undo to yesterday", and a backup only you can open | Restore on a clean phone works, wrong passphrase refused; independent review and written yes | 20, safety copies; PLAN 9.4, D-S11 |
| 8 | MP-8 Calendar and leave-by | Events loudest, moons quiet; "leave at 07:50"; "Ring me" | Month readable at 375 px; leave = start minus travel, get ready = leave minus preparation; the alarm rings on the owner's iPhone | 50, leave-by, ring me; ZP-CAL-WIDE, CAL1, CAL3, CAL4 leftovers |
| 8b | MP-8b Gmail sign-in | Sign in once; see, add and change events; the links keep working | An event added here appears in Google Calendar; still signed in after 8 days and after an update; signing out removes the token | 14; slice 13b |
| 8c | MP-8c Outlook sign-in | The same for Outlook; a refused work account falls back to the link | An event added here appears in Outlook; still signed in after an update; signing out removes the token | 14; slice 13c |
| 9 | MP-9 Put the day away | A calm end, routines without score, a kind return | Close, move, let go, undo; a week away shows no pile; streak removed | 7, 45, welcome back; RD2-6 |
| 10 | MP-10 The day thinks ahead | "Take a coat", "This fits before lunch" | Six rules, each with a reason, a test and an off switch; at most two at once | 13, 38 |
| 11 | MP-11 Paste anything | A school message becomes dates to tick | 20 sample messages, no date saved without a tick, pasted text discarded | 16, 46 |
| 12 | MP-12 Closed-phone reminders | Reminders arrive with the app closed | 10 of 10 arrive on the owner's iPhone; switching off deletes the stored address and times | 53; approved with limits |
| 13 | MP-13 Lists and money | Usual shop in two taps; three money numbers | Usual shop in 20 seconds; the age of the numbers is shown | 19, 35, 37, 51, 52; left per day, swipe actions |
| 14 | MP-14 News and paper | News that ends, can be read aloud; a sheet for the fridge | "Caught up" shown; private cards never print unless chosen | 8, 40, 44; ZP-MORE, ZP-ONEVOICE, ZP-N2b, ZP-N3, printable week |
| 15 | MP-15 Your days as skies | A gallery of your own days | 60 test days survive backup; no gap, count or day number on the tiles | 15; a year ago, month look-back |
| 16 | MP-16 Wide screen and home wall | A real desktop page; the family tablet | Private cards are never loaded in wall mode; readable from 2 metres | 1, 2, 10; FAM1, FAM3, FAM4, FAM5 |
| 17 | MP-17 Languages | Seven languages, right-to-left | Every screen in all seven, Arabic and Hebrew checked by eye | 11; ZP-I18N2, ZP-RTL1 leftovers |
| 18 | MP-18 Your second device | Phone and computer agree | Two offline edits both survive; a lost device can be removed | 22, 59; slices 16 to 18 |
| 19 | MP-19 The household | Shared lists, lanes, picture chores, guest view | A removed member sees nothing new | 18, 26, 34, 41, 54; slices 19 and 20, D1 |

**Calendars, in every slice:** no update may remove a calendar, its link, its colour or a sign-in. If a sign-in ends for a reason we cannot prevent, the card says so and offers "Sign in again"; events already on the phone stay visible. Design: `docs/calendar-design.md`. Opus reviews how sign-in tokens are handled. The owner makes the Google and Microsoft registrations, one step at a time.

Slices 7, 18 and 19, and any other that touches crypto or sharing, merge only after an independent security review and the owner's written yes.
ZP-MEASURE-2 runs after slices 4, 10 and 17.

### Edge cases to settle in each slice's spec
- 1 and 2: no city, no events, all-day events, two at once, midnight, polar day, clock change, less motion, screen reader, large text.
- 4: refused permission, offline, town not found, provider down.
- 5 and 11: 03/04 dates, no year, several dates, past dates, other languages, very long text, offline.
- 7: lost passphrase, full storage, old backup file, faulty update.
- 8: travel over midnight, changed event, alarm already exported.
- 8b and 8c: refused or cancelled sign-in, sign-in ended by the provider, work account blocked, offline, the same calendar by link and by sign-in (shown once), several accounts, wrong clock.
- 9 and 15: closing after midnight, twice, or not at all; changed city; deleted line.
- 10: old forecast, missing times, wrong hint, deleted event.
- 12: refused permission, new phone, deleted task, server down, two devices, time zone.
- 16: someone taps out of wall mode; tablet left open overnight.
- 18 and 19: two edits at once, removed person, clock wrong on one device.

## 5. All 60 ideas, by the council's mark

Votes are keep / change / wait / stop. Place is the slice number.

| Mark | Idea | From | Result | Votes | Range | Place |
|---|---|---|---|---|---|---|
| 9.8 | 43 Day line | Gemini, GPT, Zimpost before | BUILD | 4/1/0/0 | 9 to 10 | 2, with a plain list under it |
| 9.4 | 48 One capture box | Gemini, GPT | BUILD | 5/0/0/0 | 9 to 10 | 5 |
| 9.2 | 29 Every card has its own form | Claude | BUILD | 5/0/0/0 | 9 to 10 | 1 |
| 9.0 | 53 Reminders with the app closed | Claude, Zimpost before | BUILD | 4/1/0/0 | 8 to 10 | 12, approved with limits |
| 8.8 | 38 Hints between cards | Claude | BUILD | 5/0/0/0 | 8 to 9 | 10 |
| 8.6 | 25 Sky look, logo colours, Fraunces | Zimpost before | BUILD | 4/1/0/0 | 8 to 9 | 1 |
| 8.6 | 33 First run that tells the truth | Zimpost before | BUILD | 5/0/0/0 | 8 to 9 | 4 |
| 8.4 | 16 Paste a message, get the dates | Claude | BUILD | 5/0/0/0 | 8 to 9 | 11 |
| 8.2 | 12 Limit on how much Today shows | GPT | BUILD | 5/0/0/0 | 7 to 9 | 3 |
| 8.2 | 20 Locked backup | Gemini, GPT, Zimpost before | BUILD | 4/1/0/0 | 7 to 10 | 7 |
| 8.2 | 31 Repeats such as every Monday | Zimpost before | BUILD | 5/0/0/0 | 8 to 9 | 5 |
| 8.2 | 50 Calendar as a full page | Zimpost before | BUILD | 5/0/0/0 | 8 to 9 | 8 |
| 8.0 | 7 Evening close | Gemini, GPT, Zimpost before | BUILD | 5/0/0/0 | 7 to 9 | 9 |
| 7.6 | 45 Routines without streaks | GPT | BUILD | 5/0/0/0 | 7 to 8 | 9 |
| 7.4 | 47 What leaves your phone | Zimpost before | BUILD | 5/0/0/0 | 7 to 9 | 4 |
| 7.2 | 5 Just one thing, large | Zimpost before | BUILD, changed | 2/3/0/0 | 6 to 8 | 3 |
| 7.2 | 19 Used recently in shopping | Gemini | BUILD | 5/0/0/0 | 7 to 8 | 13 |
| 7.2 | 23 Make it yours, one place | Zimpost before | BUILD | 3/2/0/0 | 6 to 8 | 6 |
| 7.2 | 54 Household sharing | Gemini, GPT, Zimpost before | LATER | 0/0/5/0 | 5 to 8 | 19 |
| 7.0 | 3 Up to three priorities | GPT | BUILD, changed | 1/4/0/0 | 6 to 8 | 3, joined with 5 |
| 6.8 | 15 Month of skies | Claude | BUILD | 2/2/1/0 | 4 to 9 | 15, changed: no gaps shown |
| 6.8 | 42 Visible end of the page | Gemini | BUILD | 4/1/0/0 | 6 to 7 | 3 |
| 6.6 | 52 Money in three numbers | Gemini, GPT | BUILD | 4/1/0/0 | 5 to 7 | 13 |
| 6.6 | 60 Drawings and short motion | GPT | BUILD | 5/0/0/0 | 6 to 7 | 1 |
| 6.4 | 44 Three headlines, then caught up | Gemini | BUILD | 5/0/0/0 | 6 to 7 | 14 |
| 6.2 | 13 Umbrella cue | Gemini | BUILD, changed | 1/4/0/0 | 6 to 7 | 10, as the first hint |
| 6.2 | 37 Swipe a row | Zimpost before | BUILD | 5/0/0/0 | 5 to 7 | 13, with undo and buttons |
| 6.2 | 55 Morning spine list | Gemini | BUILD, changed | 0/5/0/0 | 5 to 7 | 2, as the list form of the day line |
| 6.0 | 17 Sort later | GPT | BUILD, changed | 1/4/0/0 | 4 to 7 | 5, inside the box |
| 6.0 | 22 Second device | Zimpost before | LATER | 0/0/5/0 | 5 to 7 | 18 |
| 6.0 | 27 Note becomes a task | GPT | BUILD | 5/0/0/0 | 5 to 7 | 5 |
| 6.0 | 56 Calm / Full switch | Zimpost before | BUILD, changed | 0/5/0/0 | 5 to 7 | 3 |
| 5.8 | 2 Home wall on a tablet | GPT, Zimpost before | LATER | 1/1/3/0 | 3 to 8 | 16 |
| 5.6 | 9 This Evening pocket | Gemini | BUILD | 3/2/0/0 | 4 to 7 | 3, with a visible count |
| 5.4 | 8 Print for the fridge | Gemini, Zimpost before | BUILD | 5/0/0/0 | 5 to 6 | 14 |
| 5.2 | 46 Import a calendar file | Gemini | BUILD | 5/0/0/0 | 4 to 6 | 11 |
| 5.0 | 6 Three card sizes | Gemini, GPT | BUILD, changed | 1/4/0/0 | 4 to 6 | 6 |
| 5.0 | 10 Family noticeboard | GPT | LATER | 0/2/3/0 | 4 to 6 | 16, one device first |
| 5.0 | 51 Smart lists | GPT | BUILD, changed | 2/3/0/0 | 4 to 6 | 13, two or three views |
| 4.8 | 18 Children's picture chores | Gemini | LATER | 1/0/4/0 | 3 to 7 | 19 |
| 4.8 | 36 Example day | Gemini | BUILD, changed | 0/5/0/0 | 3 to 6 | 4, as an optional preview |
| 4.6 | 1 Wide screen in three zones | GPT | BUILD, changed | 1/2/2/0 | 3 to 6 | 16 |
| 4.6 | 41 Family lanes | Gemini | LATER | 0/0/5/0 | 3 to 6 | 19 |
| 4.6 | 49 Real sky photos | Zimpost before | BUILD, changed | 0/4/1/0 | 4 to 6 | 6, a few, optional |
| 4.2 | 4 Quick action icons | GPT | BUILD, changed | 1/4/0/0 | 4 to 5 | 5, as four words under the box |
| 4.2 | 11 Seven languages | Gemini, Zimpost before | LATER | 0/1/4/0 | 4 to 5 | 17; layout is ready for right-to-left from slice 1 |
| 4.2 | 59 Compare two versions | GPT | LATER | 0/0/5/0 | 3 to 5 | 18 |
| 4.0 | 57 Face ID for private cards | Zimpost before | LATER | 0/0/5/0 | 3 to 6 | later; only with real encryption |
| 3.8 | 26 Guest view for a sitter | Gemini, GPT | LATER | 0/0/5/0 | 3 to 4 | 19 |
| 3.8 | 32 After Life | Zimpost before | LATER | 0/0/5/0 | 2 to 5 | later, may be its own product |
| 3.8 | 34 Me / Shared / Kid switch | Gemini | LATER | 0/0/5/0 | 3 to 4 | 19 |
| 3.8 | 40 Listen to the news | Zimpost before | BUILD | 3/0/2/0 | 3 to 5 | 14 |
| 3.6 | 35 Old notes fold away | Gemini | BUILD, changed | 1/4/0/0 | 3 to 5 | 13, only offered |
| 3.2 | 24 More news depth | Zimpost before | LATER | 0/1/4/0 | 3 to 4 | later |
| 3.0 | 28 Paper and sage look | Gemini, GPT | STOP | 0/0/0/5 | 3 to 3 | parked |
| 2.6 | 21 Children's tales | Zimpost before | LATER | 0/0/5/0 | 2 to 3 | paused by the owner |
| 2.4 | 14 Gmail and Outlook sign-in | Zimpost before | STOP | 0/0/0/5 | 2 to 3 | 8b and 8c, kept by the owner |
| 2.4 | 58 Habits month grid | Zimpost before | STOP | 0/1/0/4 | 2 to 3 | parked |
| 1.8 | 30 Stocks extension | Zimpost before | STOP | 0/0/0/5 | 1 to 2 | parked |
| 1.0 | 39 Stamp and postcard | Zimpost before | STOP | 0/0/0/5 | 1 to 1 | parked |

LATER ideas that have a slice number wait for that slice. STOP is the council's vote, not a deletion: idea 14 is built by the owner's decision, the other four are parked.
Also taken from the two plans: 48 px targets for main actions (GPT), the five-second test (GPT), the seven ownership questions before MP-18 (GPT), and right-to-left tests from the start (Gemini). Already built: offline use, reorder, weather, chosen news.

## 6. What keeps it from being slop

1. Every card gets its form from its content: a list is a list, a number is big, weather is a curve.
2. The sky is the only decoration. No gradients for effect, no icon in a coloured circle, no confetti.
3. No pills or chips. Choices are plain words with an underline.
4. Every line says something true and useful. No cut-off sentence.
5. Logo orange means "do this" and nothing else (decision 29).
6. Fraunces for the day and big moments, the system font for the rest.
7. Motion takes 140 to 250 ms, and is off when the phone asks for less motion.
8. The sky has a height limit, so the next fact is always on the first screen.

Replaced when the slices ship: the postmark on Today, pill-shaped fields and tabs, "system fonts only", the Habits streak.

## 7. Every open item we already had

| Item | Place |
|---|---|
| ZP-RD2-COMPARE | This document completes it |
| ZP-RD2-1 to RD2-6 | MP-1, 2, 1, 6, 6, 9 |
| ZP-FIRSTRUN, ZP-KEY | MP-4 |
| ZP-TODAY-CARDS, loading shapes | MP-1 |
| ZP-CAL-WIDE, CAL1, CAL3 and CAL4 leftovers | MP-8 (first check what already shipped) |
| Swipe row actions, left per day | MP-13 |
| ZP-MORE, ZP-ONEVOICE, ZP-N2b, ZP-N3 (listen), printable week | MP-14 |
| ZP-I18N2, ZP-RTL1 leftovers | MP-17 |
| ZP-MEASURE-2, ZP-A11Y1 owner runs, Lighthouse, re-score of the 19 angles | After MP-4, MP-10, MP-17 |
| ZP-BAR1 | Shipped 2026-12-20; correct the list |
| ZP-PRIVACY-LINES | Stays held; the owner decides on the wording |
| "What leaves your device" table | MP-4 |
| This Evening | MP-3 |
| A year ago, this month against last | MP-15 |
| Slices 16 to 20, D1 calendar QR | MP-18, MP-19 |
| ZP-FAM1, FAM3, FAM4, FAM5 | MP-16 |
| ZP-FAM2, FAM6 to FAM22 | Wait for MP-19 |
| Secure unlock | Later; reconsider with MP-7 |
| ZP-N4, N6 to N11 | Later |
| ZP-AL1 to AL14 After Life | Later |
| Nightaroo NR-4 to NR-17 | Paused by the owner; correct the line in PLAN that says to start NR-5 |
| Where is this?, New since your last visit, wrong-fact button | Later |
| 13b and 13c Gmail and Outlook | MP-8b and MP-8c, kept by the owner |
| ZP-ST1 to ST9 stocks | Parked; the present card stays |
| Habit month grid | Parked; routines come first |
| Today's stamp, Sunday postcard | Parked; not in the owner's redesign pick |
| uPlot or Chart.js | Parked; our own small drawings are enough for now |
| ZP-WXPROXY leftovers, ZP-UPD1 phone check, ZP-DATA1, ZP-SEO1, ZP-OPS1 | Upkeep, with the nearest slice |
| ZP-FLAKE1 leftovers (check first), ZP-P11 storage failure on a real iPhone, live network log | Upkeep, with the nearest slice |
| Open the exact search result | MP-13 |
| ZP-SCOPE | Answered by section 4 |
| ZP-ARCH1, `www` redirect, `api-flood` rule, ZP-PHONE | Owner steps, unchanged |

## 8. How we know it is better

| Measure | Now | Target |
|---|---|---|
| Fresh critic on real screens, of 50 | 31, 33 and 36 for the three mock-ups | 40 or more |
| Find the next thing and the next free gap | not measured | 5 seconds |
| New person to a useful page | 7 taps, then weather and news fail | 2 minutes, nothing fails unexplained |
| Add a thing of any kind | tasks only | under 5 seconds, five kinds |
| Facts cut off on Today at 375 px | several | 0 |
| Overall audit score | 5.4 of 10 (2026-12-17) | 8 after slice 10, 9 at the end |
| Owner opens it by choice | not measured | 6 mornings of 7, told by the owner, no tracking |

If slices 1 to 3 do not reach 40 of 50, the design changes before more is built on it.

## 9. Tools

The present approach (plain code, no build step) stays.
- Use: axe-core for accessibility checks (already planned). Real browser tests as today.
- Later: a small QR code library, only with MP-18, after a check of its licence and upkeep.
- Skip: Dexie, idb-keyval, i18next, Lucide, Playwright, chart libraries, ical.js. We have working equivalents.

## 10. Risks

- The sky is beautiful for a week and then daily use fails. Limit: capture is the first slice after the week of use.
- A wrong hint is worse than none. Limit: two at once, always a reason, one tap to stop that kind.
- One phone holds the only copy. Limit: until MP-7, the existing backup export, with its age shown from MP-4.
- Closed-phone reminders store a phone address and times on our server. That is new data; the owner said yes on 2026-12-23, with the limits above.
- A no-key start sends a town to a weather service through our server. The owner said yes on 2026-12-23: town only.
- A sign-in can end from the provider's side (access removed, or six months without use, `docs/calendar-design.md` 2.3). Limit: a clear "Sign in again", and the link as a second way.
- The plan is long. Limit: four slices, one week of use, then confirm.
- "Unique" and all sizes are ESTIMATED. No new market search was made; the competitor notes in the repository were used.
- "Ring me" is ESTIMATED until it is tried on the owner's iPhone. So is reading stored words when a push wakes the phone.

## 11. Sources
- iPhone push for Home Screen apps (iOS 16.4 and later): https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ , https://documentation.onesignal.com/docs/en/web-push-for-ios , https://www.macrumors.com/2023/02/16/ios-16-4-web-push-notifications/
- Repository: `docs/AUDIT-2026-12-17.md`, `docs/COMPETITORS.md`, `docs/COMPETITORS-2.md`, `docs/zp-rd2-build.md`, `docs/PLAN.md`, `docs/IDEAS.md`
- Both outside plans: pasted by the owner on 2026-12-23. Council votes: 2026-12-23, five members, Sonnet.
