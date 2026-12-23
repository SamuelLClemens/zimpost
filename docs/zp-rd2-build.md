# ZP-RD2: the new Today, build plan (2026-12-23)

Source: slice ZP-RD2-MOCK. Mock-up page in the repo: `docs/mockups/zp-rd2-2026-12-23/index.html`
(owner's private page: https://claude.ai/artifact/Gke1NTqZPondkt9YpGSp8R). Leaders, sources and the
photo licence table are on that page.

## 1. The owner's pick (form, 2026-12-23)
In the owner's words: "I like the dayline, but I want the most customizable and I don't like all of
the chip style of it and I want a mix of the best of each if that is possible but I don't need a
postcard gimmick. I need the best site with the best style and the best UX."

- Base: direction B, Dayline (drag through the day, the sun moves, free time is named).
- From A, Window: the big sky with the weekday straight on it (dark fade under the words), the
  "Light left" line, "Just one thing", the "Your sky" picker with the person's own photo, quick add
  low on the screen.
- From C, Post: the Fraunces display typeface (owner yes, 2026-12-23: self-hosted, no outside
  server) and the evening look-back. Nothing else.
- Dropped by the owner: the postcard frame, postmark and stamps; the pill chip style.
- Most customisable: this was the weakest score of every direction, so it is a slice of its own (4).
- Sky photos (owner, 2026-12-23): public domain only (Wikimedia Commons files marked CC0 or public
  domain, NASA). The licence choice is the owner's; Claude gave no legal advice.

## 2. Critic scores (two fresh Sonnet critics, of 50)
Round 1: A 24, B 28, C 32, with 15 proven faults. All fixed. Round 2: A 31, B 33, C 36.
Words scored: stunning, unique, phone-first, useful, customisable. B round 2: 6, 8, 7, 8, 4.
Honest limits: drawn skies, so "stunning" is unproven until real photos are in; not tested with
very large text or on a real iPhone. Target for the build: 40 of 50 from a fresh critic.

## 3. Replacing the chips
The quick add fields (day, time, list) stop being pills. They become one plain line of words under
the add line ("Friday 25 Dec, 9:00 AM, To-do"), each word a 44 px target with a thin underline. An
unread part is still named before saving (ZP-QUICKADD-2 stays as it is). The first slice shows this
on the real screen; the owner can refuse it there.

## 4. Slices (stacked, in this order: `asset-manifest.json` is a hot line)
**Owner, 2026-12-23: "just use the real in the real site and make it all happen"; form answer "Build
now".** The build runs now, slice by slice, with real photos in the real site.
**ZP-RD2-COMPARE (owner idea, 2026-12-23; Fable, high; docs only) no longer blocks.** When the owner
brings the Gemini and GPT answers (`docs/zp-rd2-outside-prompt.md`): compare, mix the best into the
slices not yet built, check every suggested tool (tool radar), ask the owner by form.

Every slice: Sonnet, medium. Guards and browser tests green, real screen at 375 px and desktop,
light and dark, fresh critic, live check after deploy. No streaks, no loss counters, no red
"missed" state, one orange accent, reduced motion honoured, 44 px targets, text 4.5:1.

1. **ZP-RD2-1, the sky header.** Weekday over a sky in four states (sunrise, day, sunset, night) from
   the real times of the saved place (`lib/skyline-calc.js`). BUILT 2026-12-23 with four real
   public-domain photos (`docs/sky-photos.md`, `lib/sky-head.js`); ZP-RD2-1b typeface BUILT 2026-12-23: Fraunces
   self-hosted (`docs/fonts.md`), byte budget in `check_budget.py`. Still open: quick add fields as plain words (section 3).
   Edge cases: no saved place (day or night by the phone clock, said in words), polar day and night,
   a clock change during the day, a nearly white picture (contrast test), 320 px, 200 percent text.
2. **ZP-RD2-2, the Dayline.** The rail with the day's things, the dot to drag, the sun or moon on
   its arc, named free time, "Back to now", quick add takes the dragged hour. It replaces the Sky
   line band (move `.sky` as one piece). Edge cases: no events, all-day events, events that overlap,
   an event over midnight, a time zone change, a calendar that fails to load, keyboard and screen
   reader use of the slider, reduced motion.
   BUILT 2026-12-23 (`lib/dayline.js`, `lib/dayline-calc.js`); finger drag not yet tried on the iPhone.
3. **ZP-RD2-3, tiles and focus.** Large tiles fold and reopen, the state kept in `layout.v1` by an
   additive migration (layouts never reset). Calm or Full, "Just one thing", "Light left".
   Edge cases: an unknown widget ("Update needed"), a card that fails to load, unsaved input in an
   open tile during an update.
4. **ZP-RD2-4, "Make it yours".** One sheet for look and layout: sky set, own photo, which parts
   show (Now, Dayline, free time, evening look-back), tile size and order, where quick add sits,
   Calm or Full as the start state. All of it is layout, per device. Own photo: device only
   (IndexedDB), made smaller before storing, never sent anywhere; whether it travels in the backup
   file is an owner question for that slice. Edge cases: storage full, a huge or unreadable picture,
   a very bright picture, removing the photo, two devices with different looks.
   Owner rule, 2026-12-23: the person's own photos come from the phone's photo library, only with
   their permission. In a web app that is the system photo picker: the person picks, and the app
   gets only the picked photos (no access to the whole library). Wording on the button says so.
   Mock-up: "My photo" in direction A opens the picker and shows the picked photo, on the device only.
5. **ZP-RD2-5, more sky photos.** The first four shipped in slice 1 with the licence as stated on each
   source page (one source each; the three-source check below is still owed for them). Public domain only. Each file: licence read on its own page, link,
   author and date recorded in a new `docs/sky-photos.md`; three sources agree on the licence terms or
   the file is left out. The owner says yes to each download batch (file name, source, size) first.
   Self-hosted in `site/`, sized for the phone, inside the byte budget, shown offline.
   First four (mock-up, 2026-12-23, owner yes by form): listed with links and licences on the mock-up
   page, files `docs/mockups/zp-rd2-2026-12-23/sky-*.jpg`. Gaps: the night photo is black and white.
6. **ZP-RD2-6, the evening look-back.** After sunset Now turns into a short look back and the first
   thing for tomorrow. Words through `strings/en.json`. Never a count of what was missed.

## 5. Open for the owner (ask by form in the slice that needs it)
- Slice 4: does the person's own sky photo go into the backup file?
- Slice 5: the list of photos, before any download.
