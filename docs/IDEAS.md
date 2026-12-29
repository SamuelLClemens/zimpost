# Ideas

- Mobile-first website polish (owner request 2026-12-04): 16 px fields, h1, meta description, tap targets. Shipped in the polish PR. Deferred: canonical, Open Graph and robots (owner decision, personal app); .f-tap hour labels 24x28 px.

## Owner requests, 2026-12-05 (none leaves this list until it ships or the owner drops it)
- **Stock name search.** Type a company name, matching symbols come up, tap one to add it. In progress: branch `feat/stock-name-search`.
- **Notes folders.** Folders in Notes; a folder holds written notes, voice notes or both. SHIPPED (this PR, `feat/notes-folders`): folders, move, per-folder export.
- **Comedy notes.** A ready-made Notes folder for jokes and bits. SHIPPED with notes folders (preset "Comedy"). A set-list output waits for AI clean-up.
- **Final-wishes folder ("If I am gone", to be renamed "After Life", see the After Life list below).** PARTLY SHIPPED: the private preset folder exists (left out of All and the All export; export on purpose from inside it). No legal text yet; wording and sharing wait for the internal legal contact and slice 16. A private Notes folder: where the will is kept, contacts, accounts to close, wishes, everything the family needs. Stored on the phone only; export on purpose. What a will must say is a legal question for the internal legal contact. Sharing with family waits for slice 16.
- **Every note written and voice.** Any note can hold text and voice clips together. ALREADY TRUE since slice 8b.
- **AI clean-up with deliverables.** Owner decision 2026-12-05: a note goes to the AI only when the owner taps "Clean up"; nothing is sent on its own; the final-wishes folder is excluded by default. Output ideas: tidy text, a set list for comedy notes, a checklist, a one-page summary. Labelled "AI note, may be wrong". Needs a server function and a provider choice.
- **News country map.** Each story shows a map of its country with the areas it covers highlighted, as far as the story names them. Interactive and informative, in the logo look. Tiles and shapes must be keyless and degrade gracefully.
- **Best scores on every site.** Owner decision 2026-12-05: ZimPost in this project; each other site (Nomadic Almanac, ZimplyTax, BetterVolunteer test site) in its own session and folder.

## Owner direction, 2026-12-08 (none leaves this list until it ships or the owner drops it)
- **Large update: a fresher look and easier use.** Owner request from the desk, after the iPhone check (the app installs and works): the app feels old in its look and use and needs a large update; the owner sees no stocks and no calendars; wants an easy way to get everything in and to see it all in a fun and beautiful way; wants every part modelled on the best or most used product in its space (leader as the model; say what was taken from each leader). Calendars: Google Calendar is the leader to study. Needs a design pass first (own plan entry, Opus).
- **Why no stocks or calendars show (to check, not confirmed).** Stocks exist in the code but need the app key typed in phone Settings and the Finnhub secret set on Pages (owner desk H9). Calendars need a link or sign-in typed on the phone. A first-run "add everything" path would remove this gap.
- **`www.zimpost.com`.** Owner answer 2026-12-08 (desk E9, AU6): add the `www` address and redirect it to `zimpost.com`. Owner DNS step in Cloudflare; then check the redirect keeps the path.

## Carried over from the old `feat/e4-tools` branch (one commit, `1cdb7ad`, 2026-12-04; owner 2026-12-08: take the ideas, implement, then delete the old)
- **Tip and split.** Type a bill, pick 10, 15, 18 or 20 percent and a number of people; see tip, total and each share. BUILT (slice ZP-E4).
- **Unit converter.** Length, weight, volume and temperature, both ways. BUILT (slice ZP-E4).
- **Timer.** 1, 5, 10 or 15 minutes with pause, resume, reset and a buzz when time is up. BUILT (slice ZP-E4).
- **Coin and dice.** Coin, D6, D20 and 1 to 100 from the browser's secure random source, no bias. BUILT (slice ZP-E4).
- **Random picker.** Type options one per line (up to 50), tap to pick one. BUILT (slice ZP-E4).
- **Tools card shell.** A folded card on Home with tabs for the five tools; nothing is sent anywhere; a running timer or typed options hold an app update back. BUILT (slice ZP-E4).
- **Later, not on the old branch:** more converters (currency needs a rates source and the owner's yes), a repeat of the last timer, a "keep screen on" option for the timer.
- **AI tidy (owner decision 2026-12-08: not now).** Kept in the AI clean-up idea above; nothing is built.

## Owner idea, 2026-12-08 (stays until it ships or the owner drops it)
- **Easiest and most secure unlock for the most sensitive data.** Device Face ID, fingerprint or device passcode where the device offers it, and a strong passcode as the fallback. A design is being written for ZimplyTax first; Zimpost reuses it later for the private calendar layers, the "After Life" folder (was "If I am gone"), the vault and encrypted sync. Recorded in `docs/PLAN.md`. Nothing built.

## Owner decisions, 2026-12-08 (legal form L1 to L4; none leaves this list until it ships or the owner drops it)
- **Rich news (L1).** Owner decision, not reviewed by a lawyer. Request: provide the news, modelled on the most read news sites (bbc.com, cnn.com, NPR). Show a picture and a map of the country discussed; for stories about the war in Ukraine, a map of the current reality: who is where and what is attacked where. Show a photo, headlines and a summary, with the choice to listen to audio or read the article. Make it very well organised, searchable and easy to navigate, with the context of each story, statistics on how many organisations picked up which stories and what slant the coverage takes, and everything else that helps a person understand the news in the best and most thorough way. Design: `docs/news-design.md` part 14 (slice ZP-NEWS); build slices ZP-N1 onward in `docs/PLAN.md`.
- **News extras for the owner only (L2).** Owner decision, not reviewed by a lawyer. Decision: build for the owner only. Every planned news extra (live search, saved stories with notes, Internet Archive copies, the Guardian, Wikipedia text with credit, foreign feeds, translation, audio, read aloud) is built for the owner's own use; nothing is offered to others before the legal consultation at the end.
- **Stocks, every free data point (L3).** Owner decision, not reviewed by a lawyer. Add every free data point the source terms allow, with a disclaimer; personal use; not a replacement for an official site. Research and slices: ZP-STOCKS (`docs/stocks-free-data.md`, its own PR).
- **Weather through our own server (ZP-WXPROXY, proposed, waits for the owner's yes).** The app's own server fetches the weather, so the weather company sees only the server and a rounded place, never the phone. Proposed rule for every site: the user's device talks only to the app's own server, never directly to outside companies. Nothing built; after the secret store slice (same server files).

## Family command centre (owner L5, 2026-12-08; none leaves this list until it ships or the owner drops it)
Owner decision, not reviewed by a lawyer: Zimpost is for one household, maybe others later. A wall display on an
old iPad in a shared room plus each person's own phone, sharing only what each person chooses. Design:
`docs/family-command-centre-design.md` (slice ZP-FAMILY); build slices ZP-FAM1 to ZP-FAM22 in `docs/PLAN.md`.
"Legal point" means legal point for the end consultation: children, health, location or photos of other people.
Owner decision 2026-12-08, not reviewed by a lawyer: build it all, end-to-end encrypted with the family's keys (design 4.0, 4.5).
The owner's legal question goes to the internal legal contact at the end. The child role keeps the CLAUDE.md gate (Q8).
- Calendar: C1 shared calendars by choice, "Title and time" or "Busy only" (owner); C2 wall week agenda, colour per person;
  C3 joint family calendar; C4 who is where today, from shared events only; C5 birthdays and countdowns (legal point for children);
  C6 children's school and activity times (legal point).
- Lists: L1 shared shopping list (owner); L2 usual items and aisle groups; L3 "we are out of" tiles on the wall;
  L4 trip and packing lists; L5 shared house to-dos.
- Chores: H1 chore chart with turns (legal point when children take part); H2 morning and bedtime routines (legal point);
  H3 stars and rewards (legal point).
- Meals: M1 week meal plan on the wall; M2 recipe box, ingredients to the list in one tap; M3 dinner vote;
  M4 allergies and diet notes (legal point, health).
- Photos: P1 family photo frame on the wall (owner; legal point, photos of other people); P2 shared albums (legal point);
  P3 on this day from the family album (legal point).
- Notes: N1 wall message board; N2 voice message to the wall (legal point, children's voices); N3 house info card;
  N4 babysitter page (legal point).
- House: W1 wall shell with clock, date, weather through our server; W2 bin day; W3 Privacy mode for visitors;
  W4 home care log; W5 bills due dates without amounts; W6 big kitchen timer; W7 guest Wi-Fi QR on tap;
  W8 "on my way home" typed status, never GPS (legal point, location); W9 medicine reminders (legal point, health).
- Fun: F1 countdowns; F2 picture of the day and on this day on the wall; F3 question of the day; F4 joke of the day file;
  F5 game night picker; F6 good things jar; F7 Sunday recap.
- Existing direct call to an outside company (owner rule 2026-12-08): the phone's Weather card called Open-Meteo
  directly. Fixed by ZP-WXPROXY (`/api/weather`, `connect-src 'self'`); the wall never adds a direct call.
  Still open, user-initiated only (see `docs/what-leaves-your-phone.md`): news "Save a copy" opens web.archive.org
  with the article link (decide: keep, or save through our server).

## After Life (owner L7, 2026-12-08; none leaves this list until it ships or the owner drops it)
Owner decision, not reviewed by a lawyer: rename "If I am gone" to "After Life" and make it a well organised space
prepared in advance of death. Design: `docs/after-life-design.md` (slice ZP-AFTERLIFE); build slices ZP-AL1 to
ZP-AL14 in `docs/PLAN.md`. Every idea is a legal point where the design section 7 says so.
- Core sections: final wishes; the will (where the signed paper is, plus an optional labelled copy);
  per-person folders, one per child; passwords and access for a trusted person; where to find things.
- Suggested sections: AL-I1 people to call first; AL-I2 first 48 hours checklist; AL-I3 bank and insurance list;
  AL-I4 pension, savings and benefits; AL-I5 recurring bills to stop or keep; AL-I6 debts and money owed;
  AL-I7 digital accounts and what to do with each; AL-I8 phone and computer unlock; AL-I9 medical wishes;
  AL-I10 organ donation wish; AL-I11 pets; AL-I12 letters to open on set dates; AL-I13 photos and stories;
  AL-I14 values letter; AL-I15 how the house works; AL-I16 car and vehicles; AL-I17 work and business handover;
  AL-I18 guardianship wishes (legal point); AL-I19 religious and cultural wishes; AL-I20 obituary draft;
  AL-I21 keepsakes wish list (legal point); AL-I22 a personal letter; AL-I23 yearly review.
- Features: AL-I24 "What is missing" view; AL-I25 "Last checked" dates; AL-I26 "Who sees this after" per section;
  AL-I27 printed recovery kit; AL-I28 timed release with a Deny button; AL-I29 encrypted copy on our server;
  AL-I30 open tool for the export format; AL-I31 Face ID unlock; AL-I32 trusted person's read view with first 48 hours.
- Requirement from the design: the folder's notes must be held in an encrypted store, and any export of them must be
  encrypted; ZP-AL2 delivers both.

## Harvest 2026-12-09 (audit session ZP-AUD-A; none leaves this list until it ships or the owner drops it)
Source: the merged session ZP-N2 (PR 109), the handoff, the owner desk and the audit plan `docs/AUDIT-2026-12-09.md`.
- **Map: far-off territories.** An outline leaves out far-off territories (for example Alaska); idea: show them as a small inset. Plan slice ZP-N2b.
- **Map tab on the story page.** Not built in ZP-N2. Plan slice ZP-N2b.
- **Map and news on the iPhone Home Screen.** Not yet checked there. Owner step ZP-IPHONE1.
- **Save a copy through our server.** News "Save a copy" still opens web.archive.org from the phone; the owner rule of 2026-12-08 says the device talks only to our server. Owner decision, then slice ZP-ARCH1.
- **`docs/PLAN.md` is at its size limit** (59,984 of 60,000 bytes on 2026-12-09). Slice ZP-H1 moves merged-slice history to `docs/PLAN-DONE.md`; until then new backlog items go here.
- **Whole-app backup and restore** (audit finding F2). Slice ZP-B1; it must never read the `keys` store.
- **Source register per fact** (3 sources or ESTIMATED). Slice ZP-DATA1.
- **Uptime check and written rollback.** Slice ZP-OPS1.
- **Open Graph, canonical, sitemap.** The 2026-12-04 deferral stands until the owner reverses it (ZP-OWN-SEO). Slice ZP-SEO1.
- **String layer and right-to-left proof** for the Hebrew date. ZP-I18N1 shipped Home, News and Checkup (2026-12-11); ZP-I18N2 moves the widgets, Settings and the quiz; a second language is an owner choice.
- **Found by the right-to-left test (ZP-I18N1), both already in English** at 375 px with 12 cards open: one pair of words overlaps on Home ("Christian" and "Groups", a card in the calendar area) and the News card Refresh button starts 8 px left of the window. Neither is caused by rtl.
- **After ZP-I18N2:** a language picker in Settings (the `lang` key is already read and checked in `app.js`), a native Hebrew review before any `he.json`, and `Intl` dates in the widgets (they still use their own wording).
- **Checkup strings without a request:** the page now fetches one same-origin file (CSP `connect-src 'self'`). A JSON module import would keep `'none'` but needs Safari 17.2 or later; decide if the old `'none'` proof matters more than old phones.
## Nightaroo (owner, 2026-12-09; copied from the paused standalone `Nightaroo/docs/IDEAS.md`; none leaves this list until it ships or the owner drops it)
Provisional name. Design: `docs/nightaroo-in-zimpost.md`. Gates G-CHILD, G-VOICE, G-BOOKS, G-CONSENT: design section 7.
- NR-I1 "Any book" mode: the relative reads a book the family owns; audio only, the child follows in the
  physical book (page-turn chime). Owner, 2026-12-09. Gate: G-BOOKS (book rights).
- NR-I2 Email sign-in for recording relatives (optional, beside the link). Owner, 2026-12-09. Gate: owner yes
  on storing an email address.
- NR-I3 Exact word timing by speech recognition (on our server or on the device). Gate: the voice never goes
  to an outside company without the owner's decision.
- NR-I4 Tap-to-fix word timing for the recorder. Gate: after the family test (NR-16).
- NR-I5 More languages beyond English and Hebrew. Gate: after the Hebrew slice (NR-13).
- NR-I6 Family photo as the story cover. Gate: photos are personal data, owner and legal decision (G-CHILD).
- NR-I7 Pricing: research shows family subscriptions at about $2 to $14 a month and one-time purchases
  (Tonies). Gate: after the family test.
- NR-I8 Child "thank you" voice note back to the relative. Gate: child voice is child data, G-CHILD first.
- NR-I9 (new, NR-1 design) A Zimpost card "new story recorded" for the owner's own family, opening `/tales/`.
  Gate: after NR-11.

Audit files named here left this repository on 2026-12-23; the copy is in the owner's private folder.

## ZP-PRF1 findings (2026-12-10)
- Desktop CLS is 0.070 (3 of 3 runs, before and after the CSS merge) on a fresh profile with the quiz skipped and no network stubs; find which card shifts (PerformanceObserver layout-shift sources) and reserve its height. Target 0.01.
- A real speed measure needs a throttle that shapes the whole connection (server-side shaping, as `CLAUDE.md` of the Almanac notes), not CDP per-request shaping, and Lighthouse once Node is available.
- When the owner picks the new look (ZP-UI), edit the 15 source sheets and rebuild; later the sources could be folded into the bundle once 404, checkup and oauth are moved to it.

## ZP-A11Y1 findings (2026-12-10)
- Measure the cards with live data (Weather, Stocks, Calendar events, Notes with text): `test_targets.py` runs with the stub for News only, so row and chip controls of those cards are measured only when they show in the empty state. Add stubs for `/api/weather` and `/api/stocks`, then re-run.
- Lighthouse accessibility, a VoiceOver pass and a real iPhone Home Screen pass stay open (ZP-IPHONE1); `test_targets.py` also does not measure colour contrast (`check.py` does, from the tokens).
- Hit area is the drawn box plus the `::after` of a control; if the new look (ZP-UI) removes that pattern the test will show it.
- A calendar link (Hebcal.com) is 40.6 px high at 90 percent text size in Courier; give it a 44 px floor.

## ZP-DESIGN2 function ideas (2026-12-11; outside the ZP-UI slices; none leaves this list until it ships or the owner drops it)
- Search across the whole app (cards, tasks, events, notes, settings) from the search button in the top bar; today only News and Settings get a search field in the ZP-UI slices.
- A one-line summary under the date on Today: shipped (ZP-UI3, CAL4); the weather reading joined it 2026-12-16 (SUM1). Hourly rain ("light rain at 14:00") is not in it.
- Swipe on a list row for Done and Delete, always with the same actions in a visible row button (WCAG 2.5.7).
- Loading placeholders (grey shapes) for a whole screen that takes more than 1 second; nothing for shorter waits.

## Council 2026-12-12 harvest check (ZP-P0, verified against the code and docs on 2026-12-12)
Missing and now recorded:
- **Sharing design proofs** (belong to the open sharing design pull request 117, which is in conflict with `main` and needs a rebase by its owner session): the envelope AAD and flow marker in the share link, share route headers (CSP, Referrer-Policy, no-store), and the section 12 proofs (pure-JS QR decoder, token network test).
- **Quiet-machine rerun of the browser tests** (a flaky one is queued as ZP-FLAKE1): run the browser suite once on an idle machine and record the result.
- **Plan size:** `docs/PLAN.md` was trimmed into `docs/PLAN-DONE.md`; the owner says whether any moved section goes back.
- **An unpushed docs-only handoff commit** (`1263174`, ZP-DESIGN1 hand-off) sits on no branch and holds nothing else; its text is recorded in `docs/HANDOFF.md` terms only when the sharing design lands.
Checked and already covered or built: the Notes "Saved on this phone" and "Not saved" wording (the save bar exists), breathing and stretches (PR 67), checkup touch and the Tools timer (listed as phone checks), rate limit (ZP-S1, PR 124; a live burst test is part of the proof).


## ZP-A11Y1 screen pass findings (2026-12-12)
- `test_a11y.py` does not yet open the card dialogs (News label sheet) or the edit sheet; the news screen opens its detail inline. Add each when one appears on a route.
- The Tab walk runs on two of eight combinations (375 light ltr, 1440 dark rtl) to keep the test near 90 seconds; widen it if a theme-only focus ring problem shows.
- Not measured: screen reader speech, Lighthouse, a real iPhone (owner desk). Text zoom is measured as a 320 px layout (WCAG 1.4.10); the CSS uses px, so Dynamic Type is untested.
- The Tales section (`site/tales/`) and the OAuth page are not in the pass. No findings sit in the crypto files or share routes (not read).

## Sharing D1 (review 4, 2026-12-10; stays until it ships or the owner drops it)
- A `scripts/check.py` guard that turns a D-S11 merge red when the diff touches share routes, crypto, `site/s/` or 5.1 render paths and the PR body names no review file (needs the PR body in CI; R4-1).

## Harvest 2026-12-12 and 2026-12-14 (reader labels, not verified; master pass 2026-12-14; source `reports/harvest-2026-12-12/items-Zimpost.md`)
- Notes card says "Saved on this phone" while the save bar says "Not saved": check wording against the save state.
- Replace the fixed Tab press count in the keyboard walk test with "press until focus wraps".
- Harden `test_idb_failure` timing and `test_news_screen` at 1280 px for a loaded machine (ZP-FLAKE1 covers part).
- Decide the 11 px week-grid labels (seventh font size on Today).
- Touch-target tool `measure.js` counts checkbox inputs inside 44 px labels as small (79 of 312); `test_targets.py` counts 0. Align the two.
- Shabbat times: compare against one published table; only an ESTIMATED label exists.
- Real checks still open: `/api/archive` Wayback lookup on a preview with the app key; the "Ask the Archive to save" sheet on screen; the ZP-S1 live check.
- Source register follow-ups: Finnhub key checks (owner step), GDELT 429 recheck, retire "placeholder outlets".
- Owner or legal waits: iPhone Home Screen checks (update path, key and calendars survive, reminders toast, Tools timer, storage persistence), work IT calendar publication, ZP-WXPROXY paid key, Cloudflare settings check, legal packet to the internal legal contact.
- Launch checklist has five UNKNOWN lines (`docs/launch-checklist.md`).

## Owner wishes and decisions, 2026-12-17 (none leaves this list until it ships or the owner drops it)
Copied from the owner's portfolio queue of the same date.
- **ZP-REDESIGN.** The owner asks for a redesign: one Home with everything on it (like the Edge home screen), a detail page for each thing with a constant way back, edit everything in one place, news with pictures laid out like BBC or CNN, a family control center on a shared iPad, and design methods from the YouTube videos. Easy, fun, organized. Plan, three directions and slices ZP-RD1 to RD11: `docs/redesign-2026-12.md`. Mock-ups: `docs/mockups/zp-redesign-2026-12-17/`. Postmark and Sky line are built first and carry over.
- **ZP-FUN-1.** Cool, fun features. The master proposes a ranked list of 5, the owner picks. No paid services. Proposal below.
- **ZP-NEWS-IMG.** Every news item shows an image: the publisher's image from the feed, a graceful fallback tile, lazy loaded. The phone never calls a third party directly when our server can fetch it. Publisher images wait for the recorded sign-off (owner answer 2026-12-13); open-licence pictures and maps come first.
- **ZP-TILES-INFO.** Tiles carry real information in the title line: a live value, a count or a status, not only a label.
- **ZP-DELIGHT.** The whole app is fun to look at and use (motion, colour, small interactions), modelled on the best designed sites. Study the leader for each feature and record what was taken.
- **ZP-DESIGN-REFS.** Use the design references and tools at hand (design checklist, taste skill, best-designed-sites research) and find more free ones.
- **Decisions:** every site feels built by a seasoned professional. Seven core languages: English, Spanish, French, German, Russian, Chinese, Arabic (right to left), in lazy files per language. Machine translation carries "reviewed by AI" until a native speaker confirms. Legal, consent and safety wording stays English until signed off.

### ZP-FUN-1 proposal, ranked (owner picks; all free, all on the phone unless said)
1. **Postmark.** Finishing a task stamps it with a round postmark and the date. Short, still under reduced motion. Small. It fits the name and no other app has this look.
2. **Today's stamp.** A small drawn postage stamp at the top of Today, built from the day's weather, season and moon in the logo colours. A new one each morning, never a collection to keep up. Medium.
3. **Sky line.** A thin band on Today from sunrise to sunset with "now" marked, and the moon at night. Worked out on the phone from the saved place. Small.
4. **Where is this?** One open-licence picture a day through our server; tap the country on the map we already ship; the answer comes with one fact and its source. No score kept. Medium.
5. **A year ago.** One quiet line when the person's own note or event has today's date in an earlier year. Never from the "If I am gone" folder. Small.


## Owner request, 2026-12-17: redesign of ZimPost (stays until it ships or the owner drops it)
- **ZP-REDESIGN.** One home page that shows everything, in the manner of the Edge browser's home screen; a tap on one thing opens its detailed page; a way back home is always in sight; everything can be edited; easy, fun, keeps the owner organised.
- **Family control center.** Zimpost connects with the other members of the family, with a shared screen on an iPad that the whole family uses, so everyone is on the same page. Consent and child-data questions go to the internal legal contact first.
- **News with pictures** the way bbc.com and cnn.com show them. Free-licence pictures only (owner answer ZA-2, 2026-12-17).
- **Design tools from the YouTube videos the owner watched with Claude.** The videos are not located yet.
- Plan and clickable mock-ups: a separate session writes `docs/redesign-2026-12.md`; the owner picks a direction before the site changes.

## ZP-DESIGN2 follow-ups (2026-12-18)
- Shipped already from the 2026-12-17 queue: ZP-TILES-INFO (PR 167), ZP-NEWS-IMG (PR 168), Postmark and Sky line of ZP-FUN-1 (PRs 171, 172).
- Today after round 5 ([score kept private]): shorter date and Sky line block so three Next rows fit the phone fold; no box around the add pill; quieter "Not set up yet"; stronger small grey text; check the dimmed-looking Habits tile in dark mode. Done in rounds 4 and 5: label, hint, Due toast above the tab bar, tile fold, "e.g." placeholder.
- **ZP-TODAY-CARDS (own slice, owner decision 2026-12-18: the timeline shipped first).** Rework the card shelf for 85 or more: 3 or 4 cards by default and the rest behind More (the fold exists), cards that repeat Now and Next (To-do, Calendar) shown as counts or context only, a tile look that is not the stock rounded box, three Next rows above the phone fold.
- Owner request, 2026-12-19: Household sharing (M3) slices list edge cases: other users' data, offline edits, moved or minimized card state, unsaved input on update. Before M3 run /security-review and the Anthropic security plugin once. Source: one video (tool radar, global rules section 11), ESTIMATED; vet any plugin before install and ask the owner first.

## Suggestions saved 2026-12-22 (not decisions)

From a tool and idea review. None is planned. What other apps do, and what each tool sends over the network, is
ESTIMATED. Nothing was installed. Check licence and fit again before using a tool.

- This month against last month, up or down for each category.
- Left per day: target left divided by days left.
- Habit month grid with coloured squares.
- Printable week for the fridge, private items left out.
- Sunday "your week" postcard, no streaks.
- A "This Evening" section (as Things does).
- Tools: uPlot (MIT, fast lines), Chart.js (MIT, month bars, local copy). Study only: Actual Budget (MIT).
- A plain "What leaves your device" table.
- A "Report a wrong fact" button (to a dedicated address, never a personal one).
- A "New since your last visit" line, stored only on the device.

## Owner requests, 2026-12-23 (the ambitious redesign; none leaves this list until it ships or the owner drops it)
- **Dramatically better design.** Impressive and stunning, never generic; really ambitious. Phone first. Bring in the tools, models and experts needed (build in Fable; mock-ups first, fresh critics).
- **Own photos from the phone (owner, 2026-12-23).** The sky can use photos from the phone's photo library, only with the person's permission; they stay on the phone. Planned in `docs/zp-rd2-build.md`, slice ZP-RD2-4.
- **Sky photo behind the day.** A background image behind the day of the week on Today that changes between daytime and night photos, with sunrise and sunset photos at the real sunrise and sunset times of the person's place.
- **Collapsible large tiles.** The larger tiles on Today can be collapsed and opened again.
- **More customising.** The person can shape more of the look and layout themselves.
- **More useful.** New features that improve how useful the app is, how it works and how it feels to use.

## From the council, 2026-12-23 (places are slices in `docs/MASTER-PLAN.md`)
- Leave-by block on the day line and "Ring me" (one item to the phone's own calendar, with an alarm): MP-8.
- Welcome back after days away, only what still matters: MP-9. Undo everywhere with a 30-day bin: MP-5.
- Undo to yesterday, dated safety copies on the phone: MP-7. Works in the first minute without a key: MP-4.
- Parked, not dropped by the owner: habits month grid, stamp and Sunday postcard,
  paper and sage look, outside chart library.

## Owner request, 2026-12-23: one home for everything (none leaves this list until it ships or the owner drops it)
Places are in `docs/MASTER-PLAN.md` section 4b. Ideas marked NEW were not in the backlog before.
- NEW Me page: every personal check-in on one page. NEW Family page: the family fridge as a dashboard. MP-6b.
- NEW home devices controlled from the phone, NEW security cameras: verdict first, MP-16b.
- NEW sleep log (bedtime, wake time, how it felt), no score: MP-8d.
- Private calendar layers grow to the level of the Mekonging and Movin calendars (cycle estimate, pregnancy week,
  symptoms, fuller intimacy entries, private look-backs), each person on their own phone: MP-8d.
- After Life moves up: wishes, will, family access. NEW passwords and digital wallets for the family: MP-7b.
- Voice memo in one tap: MP-5. Comedy writing with tags and a timed set list: MP-13.
- News with maps, large pictures and calm sections, that learns the person: MP-14 and MP-14c. Stocks section: MP-14b.
- Budget and spending: MP-13. Work and personal calendars, modelled on Google Calendar: MP-8 to MP-8c.
- Design: organised, intuitive, inspired by Apple's own apps, never slop; look through GitHub for free design help.

## Owner request, 2026-12-23: more of the picture style
- The owner likes the sky with the bar for the day, the time and the weather, and wants much more of it: as much information as
  fits, in the nicest layout, with graphics that explain. Every page gets one main picture: `docs/MASTER-PLAN.md` section 4c. First: weather as a picture, MP-1b.

## Owner request, 2026-12-25: rethink the home page (none leaves this list until it ships or the owner drops it)
The sky start screen (PR 202) is held. Request: keep one line that holds the weather, the schedule and the rest,
with accurate sunrise and accurate moonrise and moonset, but design it differently. Also get views from Gemini, GPT,
the council and many others, and use many new tools to make it unique; then redesign and build after a blind test and a
CCE or ECC pass on the plan, the design and every aspect of Zimpost. The word "night" is not needed: the time and the
picture show it.
1. Keep one line with weather, schedule and the rest; accurate sunrise; accurate moonrise and moonset. No "night" label.
2. New design directions, unlike the held one; new tools; the council; views from Gemini and GPT (`docs/home-outside-prompt.md`).
3. Blind test, then a review of plan and design across Zimpost, then redesign and build. Nothing is built before the owner
   approves a written plan and a design. "cce or ecc" means two reviewers who do not see each other must both pass (nothing installed).
4. Owner answers, 2026-12-25 (form in the CEO chat): the cards under the start screen AND the look and type must feel most
   different (the photo was not picked as a complaint). Blind test: fresh critics plus the owner, unlabelled, with the current
   screen hidden among them. Design work moves to Opus.
5. Owner's blind pick, 2026-12-25 (form in the CEO chat; K is the ring, R the printed page, T the held screen): a mix of K and T. The owner likes the
   circle and wants a picture inside it and the weather around it; the weather toggles between all weather items and
   units of measure, and also sunrise, sunset, moonrise and moonset; perhaps also the linear look under it, although
   that may be too much; the council reviews this. The owner also likes the bottom menu and the clean, smooth
   add-event look of R.
   menu and adding event look of R that is clean and smooth".
6. Gemini and ChatGPT, same form: ask both to design this and give options;
   share all options from both with the owner, review them in the council and state the recommended choice.

## Owner request, 2026-12-24: the start screen (none leaves this list until it ships or the owner drops it)
Request: the calendar and weather integration on the start screen is great; add more like it, more professional, modern and inspirational. Stocks need not be big on the start; they expand only on request. Show a photo from the library that fits the light of the time of day, or one that we provide, with an overlay of the current weather and clouds outside. The sun and moon icons are great, and so is using them to map out the day; use the real moonrise and moonset, not only night time, so that the moon and the sun can both show.
1. A more professional, modern, inspiring start screen; more integrations like calendar plus weather. KEEP the calendar plus weather day line.
2. Stocks small on the start; they grow only when the person asks.
3. A background photo that fits the light of the time of day: the person's own photo, or one we provide.
4. An overlay with the current weather and the clouds outside.
5. Keep the sun and moon icons and using them to map out the day.
6. Real moonrise and moonset, in daytime too, so sun and moon can show together.
Copied from the held branch `feat/sky-start` (PR 202). Now planned in `docs/home-plan.md` section 4.

## Owner request, 2026-12-25 (evening): more for the ring (none leaves this list until it ships or the owner drops it)
Request: illustrate sunrise, moonrise, moonset and sunset; an idea for the council is to use the picture as the entire background; also add other time zones to the circle, for several locations.
1. Sunrise, sunset, moonrise and moonset as clear pictures on the ring.
2. The picture as the whole background, compared with the picture inside the ring (council).
3. The time in other places, in the circle, for several places at once (council).
Owner's picks, 2026-12-25 (form in the CEO chat): the picture stays inside the ring; places on the ring after a tap on "Places".
Hard cases: no moonrise or moonset that day, places that change their clocks or have another date, many places at once.
Model: `docs/mockups/home-2026-12-25/mix-2.html`. Plan: `docs/home-plan.md`.

## Owner rule, 2026-12-25, for every site: units switch on tap (stays until every page follows it)
"A shown unit is its own switch: the user taps the unit (the C) and it changes to the other (F). The same way for every unit of measure."
1. Home page: in the ring, the header reading and the flat card lines (`docs/home-plan.md` section 5, slice HR-2 and HR-3).
2. Rest of the app: the cards follow it today through `wx-units-tap.js`. Still to check, page by page: the glance line, the search
   results, news, meals and recipes, and the Tales section.

## Owner request, 2026-12-25: choose the picture, or use my own photos (none leaves this list until it ships or the owner drops it)
Request: offer all the options in Settings, including one that uses or cycles through the photos
on the owner's phone, or finds the best matches among them and uses those.
1. All night and sunset pictures as choices in Settings (six new, two present). Slice HR-2. Built on `feat/hr-2-sky-choice`
   (2026-12-28, not merged yet): Settings, "Sky pictures", for the ring and the sky header.
2. My own photos, one after another. Slice HR-6.
3. My own photos, the best match for the light and weather. Slice HR-6.
Photos stay on the phone and are never uploaded. A web app sees only the photos the person picks. Spec: `docs/home-plan.md` section 7.

## Owner idea, 2026-12-25: up to three places, each in its own colour (none leaves this list until it ships or the owner drops it)
Request: Zimpost defaults to the temperature and time zone of the user's location; when the user adds another
time zone, its information appears in another colour; the limit is 3. Form answer: three places in all, the own one and two more.
1. The page starts with the temperature and the time of where the person is.
2. An added place shows its time and temperature in its own colour, always with its letters and name, so colour is never the only sign.
3. At most three. Slice HR-2b (`docs/home-plan.md`).
Hard cases: location refused, switched off or offline; 375 px; a place on another date. Only the rounded position (about 1 km) that the
weather needs leaves the phone. The site blocks phone location today (`site/_headers`), so opening that is part of the owner's yes to the plan.

- 2026-12-25 (owner, CEO chat, current decision on the home ring):
  - Build a 3D ring and make it live as the default now; "Line" (CEO reading: the present look) is the other choice in Settings. No model approval or 3-person test first. This replaces the earlier "model first" and "After model and test" answers.
  - Every part of the ring is 3D: ring, segments, icons or pictures, centre, label plates. News photos are not part of this.
  - Three separate design directions, a fresh critic on screenshots (pass 85+), Blender renders for the ring pictures served from our own server, image weight checked at 375 px.
  - Keep: readable at 375 px in light and dark, no new library without asking, a saved choice is never lost, green CI then merge. Tell the owner if a design needs gradient shading (gradients, streaks, confetti were rejected earlier).
  - 2026-12-25: run the 3-person test (HR-0) after the ring is live ("Yes, after it is live"); send the owner the test steps through the CEO then.
  - 2026-12-25 gradient shading: gradients are allowed (CEO form). Used in the 3D ring and its pictures; ask before using gradients anywhere else. Update docs/DESIGN.md with this decision in the ring branch.

- 2026-12-25 (owner, CEO chat; build after the ring): a place for notes, typed or spoken, kept in folders. One folder for Comedy and one for After Life; both may also get their own section. Exact words are kept outside this public repository.
  - Chosen: both an own section and inside Notes; passwords stay in a password manager, not in Zimpost; dictation uses the phone keyboard microphone, the recording is also kept in Zimpost, and nothing new leaves the app.
  - Before building: competitor check and build/change/stop verdict for Comedy and voice; After Life content encrypted before anything sensitive goes in (design: docs/after-life-design.md); recordings stay on the device unless the owner says otherwise; report where keyboard dictation sends audio.
  - 2026-12-25 (CEO form): add the joke notes tool to Zimpost as part of the project, not connected to the ring. Comedy is its own joke notes tool, never a ring item; still after the ring. Notes and comedy competitor check (partly ESTIMATED) is in the workspace reports folder, zimpost-notes-check-2026-12-25.md; test voice recording on a real installed iPhone app before building that part.
  - 2026-12-25: After Life content is locked behind a passkey, like the private calendar (CEO reading of the owner). Stored text must be encrypted with a key that the passkey unlocks; confirm this before relying on the lock.
- 2026-12-25 (owner): Calendar and After Life both open with Face ID or fingerprint. Build after the ring. Keep a recovery path (PIN or printed code; CEO reading, not asked) so a lost phone or failed scan loses nothing; existing calendar data must survive. Before building, check on the owner's kind of phone that a passkey can give the encryption key, and report if it cannot.

## Owner requests, 2026-12-25: not listed above (none leaves this list until it ships or the owner drops it)
- **News cards with photos.** Approved: show the publisher's own photo beside the headline, credit and link each one. Before shipping, report every outlet whose terms forbid this. Relates to ZP-NEWS-IMG.
- **Team logos in sports.** Show each team's logo beside its name. Check the terms of use before shipping.
- **Maps.** More maps in the app; the news country map (2026-12-05 above) is the first one listed.
- **Voice notes through a Siri shortcut.** Start a voice note or a typed note from a Siri shortcut. Check what an installed web app on the iPhone allows before building.
- **Sleep and health data.** Bring in sleep and health readings. Check feasibility first: what a web app can read at all, and what would have to leave the phone. The typed sleep log (MP-8d) is separate.
- Comedy notes as their own tool: already listed above (2026-12-25, CEO form).

## Added 2026-12-26 (owner, relayed)

- DS-1: one design-system page (type, spacing, colour tokens, 6 to 8 parts). Target looks: Apple Health,
  Apple Fitness, Shopify, Hex, Framer, Duolingo, Opal, Apple Wallet, Tiimo, Lumy, Elevate, Polarsteps,
  Orbit (which app: not yet known). Ideas only, no copied assets. One approval on phone pictures.
- DS-2: apply it to every screen in one pass.
- CAL-G: calendar screens in the style of Google Calendar (day, week, month, coloured blocks on a time
  grid, month grid with the day list below). Zimpost name, colours and type. Keep our simpler layer
  switching. Placed with DS-1 (on the phone pictures) and DS-2.
- GAMES-LINK: a Games entry that links to the game on its own separate address, once that address exists.

**DS-1 approved 2026-12-26** (owner, form in the CEO chat, relayed): "Yes to all 14 (Recommended)" to "Approve the new Zimpost look?". This includes colour blends outside the ring, a small burst on a tick and a small count such as 2 of 5, which change earlier rules in DESIGN.md. Apply in slices, DESIGN.md first. Proposal: workspace `reports/zimpost-design-system-2026-12-26/`.


## Owner request, 2026-12-26 (CEO chat, relayed; none leaves this list until it ships or the owner drops it)
Requests:

- Replace the word "Zimpost" in the top left with the logo as an icon on every page; a tap on it returns home.
- Colour-code every marker for a scheduled time around the circle by its calendar.
- Show the sun and moon that orbit the circle in 3D, as close to realistic as possible.
- Make the picture in the centre a 3D sphere. Show the temperature and time around the circle.
- With several time zones saved, show all of them around the circle, identified and separated by colour.
- Indicate as much as possible around the circle, and make it as easy as possible to toggle and see what is happening.
- Stay true to reality: the moon looks real and waxes and wanes, the sun is bright and looks like the sun, and both
  travel their actual rise-to-set paths.
- Where the screen says rain, put the word inside a rain cloud, with animated rain on the temperature number.
- Turn the word "Search" into a magnifying glass icon and "Settings" into a settings icon.
- Replace the word "Today" with the current date (for example Dec 26).
- A tap on the date in the top left opens the calendar. A tap on the weather icon (cloud, sun or other) for a time
  opens the weather.
- Update weather, news, stocks and all other changing information on the site as often as possible.
- Combine the shopping list and the to-do list in one place: the user adds an item, then chooses its list. The notes
  icon is the default, followed by the shopping list icon, the comedy icon and the coffin icon. Users can create more
  lists, which then appear in the same row of list icons.
- Keep things well organised and as user friendly and easy as possible.
- Model the news on the Google News aggregator.
- Let the calendar toggle each feature or calendar on and off within the calendar.
- The private calendar works like the regular one, but it does not show without Face ID. It lives only on the phone and
  is not shared, except after two verifications (Face ID and password).
- Provide a password and password recovery, if that is free and easy to set up.
- Make a calendar shareable by QR code, if possible and free: a circular code that adds one specific calendar with a
  friend who also uses Zimpost.
- Redesign the stocks, sports and tools sections so that all look much more professional.
- Sports: show team icons if possible, otherwise at least team colours.
- Stocks: show a graph of the price path, as stock sites do.
- News still needs pictures.
- Make notes more fun to take, with icons and design; model this on the most successful note apps.
- Give Gravitiest a landing page instead of opening straight into the game, with levels that users choose and settings.
  Put the game in a section called Games; more games will follow.
- Model the budget on the most successful financial planning apps.
- Question: can a bank card or Apple Pay card connect to the app, so that the app can see, manage and import
  information and help the user financially? Only if it is completely secure and safe for the user.
- Question: which other features to add, what else improves the design, UX and code, and how to make sharing and other
  parts of the app and site easier and better.
- Use new tools, tips and tricks to improve the site substantially.

### Proposed slices, in order (my reading; the owner has not approved this order)
History since 2026-12-27: the only order is `docs/MASTER-PLAN.md` part C; its part F shows where each row went.

Owner, 2026-12-27 (relayed): (1) upload bank statements for a spending and earnings breakdown (MP-13); (2) notes by voice or typing (MP-5); (3) phone photos as background, a featured photo perhaps later (MP-6); (4) comedy notes gain parts of a comedy app (MP-5).

| Order | Slice | Items | Model, effort |
|---|---|---|---|
| now | DS-1 Today A | plan rows on one sheet, tick, larger day name | Sonnet, medium |
| 1 | Header and taps | logo icon home on every page; search and settings icons; date instead of "Today" on the tab; date opens calendar; weather icon opens weather | Sonnet, medium |
| 2 | DS-1 Today B | tiles, sky card, small count, sinking buttons | Sonnet, medium |
| 3 | Calendar colours on the ring | markers around the circle coloured by calendar | Sonnet, medium |
| 4 | 3D ring (already ordered after the 28 December reset) | sphere centre; realistic sun and moon on true rise and set; moon phases; temperature and time around the ring; several time zones in colour; easy toggles | Opus high design, Sonnet build |
| 5 | Rain cloud | "rain" inside a cloud, animated rain on the temperature, still with reduced motion | Sonnet, medium |
| 6 | One add box and fun notes | to-do and shopping in one place; list icons for notes (default), shopping, comedy, After Life (coffin) and own lists | Opus high design, Sonnet build |
| 7 | Calendar layers | switch any calendar or feature on and off | Sonnet, medium |
| 8 | Fresh data | news, weather and stocks update as often as sources and limits allow | Sonnet, medium |
| 9 | News like an aggregator, with pictures | Google News as the model | Opus high design, Sonnet build |
| 10 | Stocks chart, sports colours, tools look | price path graph; team icons or colours; professional design | Sonnet, medium |
| 11 | Games section | section in Zimpost only; landing page, levels and settings belong to Gravitiest | Sonnet, medium |
| 12 | Budget | modelled on the leading planning apps | Opus high design, Sonnet build |
| 13 | Private calendar lock | Face ID and password, recovery, stays on the phone | Opus high, security review |
| 14 | Calendar share by round QR | add one calendar with a friend who uses Zimpost | Opus high, security review |
| 15 | Bank and card import | research only; nothing connects without the owner's yes | Opus, high |
- Also asked: organisation, ease of use and sharing improvements run inside every slice. New feature ideas: see below.
- Not yet done: a fresh study of the news, notes and budget leaders (waits for the 28 December usage reset). Slices 6, 9 and 12 start with it.

### Flags for the owner (ESTIMATED unless a repository document is named)
- Team logos: trademarks. Use team colours and short names until the internal legal contact answers. ESPN data is unlicensed and not used (`docs/sports-source.md`).
- News pictures: publisher pictures carry copyright. `docs/news-design.md` allows only openly licensed pictures; Google News RSS is excluded by plan decision 24.
- Stock data: free plans are for personal use and limit display (`docs/stocks-free-data.md`). A history graph for other users may need a paid plan.
- Server needed: calendar sharing by QR (`docs/sharing-design.md`), password recovery by email, bank import, live notifications.
- Account and money: bank import needs a paid aggregator and accounts. Apple Pay and Apple Card history is not open to web apps (to verify).
- Private calendar: a web app can use Face ID through passkeys. Free recovery without a server means a recovery code that the user keeps.
- Free: header and taps, ring colours, 3D ring in code, moon and sun pictures from openly licensed sources (to verify), rain animation, round QR drawing (scanning needs a test).

### Feature ideas, not asked (at most three)
- One search across notes, lists, calendar and news.
- A morning summary card: weather, first plan, one headline.
- Backup file reminder, so that a lost phone does not lose private data.

### Owner answers, 2026-12-26 (relayed by the CEO chat; record only, nothing started)
1. After Today: "top screen and circle first" (CEO summary). My reading: Header and taps, then the ring slices (orders 1, 3, 4), before Today B.
2. Bank help: import a bank file. No bank connection (changes slice 15).
3. Private calendar recovery: a recovery code (changes slice 13).
4. QR sharing, owner request: since both people use the app, perhaps the other person sees what the owner sees, live; otherwise a snapshot of now that is updated every time the owner offers a QR code, or a shared calendar. The goal is a way for two people to stay current with each other's schedule.
   CEO reading: live preferred, else a refreshed copy. Plan the options first (slice 14); no server or online store without the owner's yes.

## Open items carried from older chats (2026-12-26, consolidation record; not all re-checked in git; no new build task)
- Ring, live: falls back to Line on a slow load; no hold-to-add; the moon can cover the sun. Owner acceptance not recorded.
  RING-1: the Line now says why it stands in, and the moon keeps clear of the sun. Hold-to-add, builder's proposal that
  awaits the owner (not an owner decision): not on the ring, because a press and move there already picks plans and a
  vertical movement scrolls the page; adding stays in the add field, and the Line keeps its hold.
- Not proven on a real device or by hand: phone drag, VoiceOver, keyboard, weather curve (MP-1c).
- Home page plan (PR 206, docs only): no owner yes recorded. PR 202 is closed: keep `feat/sky-start`.
- Unshipped branches to compare with `main` and never delete without the owner's yes: `feat/games-gravitiest`,
  `docs/grill-backlog`, `feat/home-ring`, `docs/zp-news-spec`, `docs/zp-games-backlog`, `claude/zp-mp1b-handoff`,
  `claude/zp-design2-today-67fdb4`, `claude/magical-grothendieck-347a63`, `claude/docs-d0-sharing-8d2a40`,
  `feat/zp-rd1-pages`, the E1, E5, E6 and E7 drafts and the RTL fix `18b28cd`.
- Docs to bring onto `main`: the grill decisions and `docs/handoff-2026-12-26` (`33432a4`).
- Owed to the owner: a short answer to "what other features and improvements" (see the feature ideas above).

## Added 2026-12-27 (from the video review chat, relayed; nothing built)
- Add one transitions.dev transition at the next design slice the owner approves (owner choice of 2026-12-26: "At next design slice").
- Try the Claude Code Setup method at the next slice (a recommendation, not an owner decision).
- Improve Zimpost with the methods from the video review (owner request of 2026-12-27, relayed): design critic on screenshots, one transition, then the 3D ring in the plan order (suggested approach, not an owner decision). Order (owner, 2026-12-27, relayed: "Next design step"): ENG-1 stays next; the critic and one transition join the next design slice the owner approves.

## Newest plan, 2026-12-27 (owner answers relayed by the CEO chat)
- "Yes, go (Recommended)": the new order of `docs/MASTER-PLAN.md` part C, with the evening close early, the locked backup early and a shorter first screen. Heavy building starts after 2026-12-28 15:00 UTC.
- "Yes (Recommended)": one short iPhone check by the owner for each change to a screen.
- "Yes (Recommended)": one date is stored on the phone, the day of the last backup export.
- "Newest first (Recommended)": a learned news order is off unless switched on.
- The comedy set list stays as asked before. New fields, any automatic backup place, installs and any cost are asked with their slice.
- New ideas now scheduled: now and next line, ring sweep, rain mark on a plan, safety net, note a fault, evening close, search everything, type it like you say it, Fits the gap, Park for later, One thing, Day types, calendar files.

## Owner answers, form of 2026-12-27 (project manager chat)
- The iPhone check: "one when we are done buildin the plan". This replaces one check per screen change.
- Calendar files: "Everything at once" (all repeat rules in the first version).
- Yes to: one "next step" button on the first screen; a short page of written promises (the owner approves the words); a "safe to spend" figure; Day types at the end of its stage.
- Text size 13 px or 15 px: "Measure and show me". The order after ENG-1: "Follow the approved order".

## Added 2026-12-28 (owner, a chat in the workspace folder, not the manager chat; nothing built, nothing approved for build)
- The owner asked for design proposals that help with focus and attention, and asked to save them here.
- Everything below is Claude's proposal, a design judgement (ESTIMATED: no three sources, no medical claim). Before any
  of it is built: study the planners built for focus (Tiimo, Structured, Goblin Tools, Amazing Marvin), then a verdict of
  build, change or stop, then the owner's yes. The order of `docs/MASTER-PLAN.md` part C stays until the owner changes it.
- Already in the plan and fitting: FOCUS-1 One thing (34), the "next step" button, GAP-1 Fits the gap (29), Park for
  later (MP-9, 28), CLOSE-1 Evening close (10), no streaks, news that ends with quiet hours (MP-14, 43).
- FOCUSAID-ORDER (a question for the owner, not a change): "Ring me" (MP-8, row 32, no server) and closed-phone reminders
  (MP-12, row 42) come late; a reminder that works only while the app is open does not help when the app stays closed. The add box (MP-5, row 25) is the second candidate to come earlier.
- FOCUSAID-1 Start: a Start tap on the one thing begins a visible countdown. Belongs in FOCUS-1; the Tools timer exists.
- FOCUSAID-2 Pick for me: when no task has a length, GAP-1 offers nothing; propose one task anyway. Check GAP-1 first.
- FOCUSAID-3 First tiny step: a task may hold one small first step, shown in place of its title until it is ticked. A new
  field: ask the owner with the slice.
- FOCUSAID-4 Time left: the now and next line says the minutes left ("42 minutes until the dentist"), not only clock times.
  Check what DS-1B already shows.
- FOCUSAID-5 Where was I: on return to the app, the thing last started is shown first.
- FOCUSAID-KEEP: news, stocks, sports and GAMES-LINK stay off Today (Me page); no red count of overdue things. The small
  burst on a tick and the count such as 2 of 5 (DS-1, approved 2026-12-26) stand.
