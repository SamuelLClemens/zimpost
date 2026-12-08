# Family command centre design (slice ZP-FAMILY)

Status: DESIGN ONLY, no code. Written 2026-12-08 (Opus). Builds on PLAN section 9 (household,
roles, sync, encryption) and `docs/sharing-design.md` (D0: no accounts, key pairs, round QR,
the "Family" control centre in its section 10). Where this file and D0 differ, D0 wins for the
crypto and this file wins for the wall and the family features. It folds in the "kitchen-wall
presence mode" from PLAN "Later". Not legal advice: every point that touches children, health,
location or photos of other people is marked **legal point for the end consultation**; the owner's
legal question goes to Omer Hanegbi or Omri Siri at the end, and this file gives no legal view.
Facts about outside products carry their links; a fact with fewer than 3 agreeing sources is
labelled ESTIMATED. Updated 2026-12-08 with the owner decision below (section 4.0).

Owner's words, 2026-12-08 (desk form 14, L5): "I want to make a family command center that works
with an old ipad and that will be in the living room and then on each phone a family member can
have their own personalized stuff that shares to the family things like the calendars they choose
to share, shopping list, things that could be good to share between the family and maybe photos
or other fun things to share the could help manage the house and the family (I want more ideas
and features from you for this and i want you to build them and merge them and clean and
archeve)".

Owner rule, 2026-12-08: the device talks only to our own server, never directly to an outside
company. Outside data is fetched by our server, with the place rounded or removed, or is
self-hosted. Where something must leave the device, the user is told in plain words.

## 0. In short (plain words)
- **The wall:** an old iPad on a stand in the living room. Always on. Big clock, today, weather,
  the family's week, the shopping list, a message board. Readable from the sofa. Tap to tick.
- **The pocket:** each person's own Zimpost on their phone. Everything is private there until the
  person chooses "Share with family" on one calendar, one list or one album.
- **Nothing is shared by default.** Each person picks, item by item. Un-sharing is one tap.
- **Family data is locked on the phone before it leaves** (end-to-end encryption, like Signal).
  Our server stores the locked boxes so phones that are not on at the same time can still sync; it
  does not hold the keys. It does see which device fetches which box, the sizes and the times.
- **The iPad is its own family member** with its own key. It is only given keys for what people
  put on the wall, so private items are not sent to it.
- **Owner decision, 2026-12-08: build it all.** Every feature has a build slice, including those
  for children, health and place (section 8). Those carry the mark "legal point for the end
  consultation". The child role keeps one gate: the project rule "no child account before the
  legal contacts have answered" (CLAUDE.md) stays until the owner changes it (section 10, Q8).
- **First builds:** the wall screen with clock, date and weather, then a wall shopping list and
  message board.

## 1. The two surfaces
(See section 2 for the old iPad facts this section relies on.)

### 1.1 The wall (shared, old iPad, living room)
- Always on, landscape, on a stand with power. Glanceable from 3 to 4 metres: the clock about
  15 percent of screen height, body text at least 28 px, one accent colour (logo orange) for the
  one thing that needs action now. Night ink theme by default after dark (PLAN section 7).
- Layout: a fixed board, not the phone's card stack. Left column: big time, date, weather now and
  today's high and low. Middle: "Today and next" agenda, one colour band per person (logo bands,
  decision 29). Right: shopping list and message board. A bottom strip rotates one "fun" item
  (countdown, picture of the day, on this day) every few minutes.
- Touch for simple actions only: tick a list item, add an item with the on-screen keyboard, mark a
  chore done, read a message, dismiss a timer. Targets at least 64 px (above the 44 px app
  minimum: people tap a wall screen standing, often in passing).
- No settings on the wall except a hidden long-press corner that asks for the wall PIN (an adult
  sets it on first set-up). Changes to what the wall shows are made from a phone.
- Night and quiet: between set hours the board dims to the clock only; burn-in care shifts the
  board by a few pixels every few minutes (old LCDs do not burn in like OLED, but image retention
  is possible: ESTIMATED, kept as cheap insurance).
- It must survive: Wi-Fi drops (shows the last copy with "as of" time), a server outage, a reboot
  (Home Screen app opens straight to the wall), months without anyone touching it.

### 1.2 The pocket (personal, each phone)
- The normal Zimpost on each person's phone, with their own layout, cards and private items.
- A "Family" group in the phone's layout shows what others share and what this person shares.
- Every shareable card gets "Share with family" in its edit sheet (PLAN 6.2, slice 19), with three
  choices shown as plain words: "Only me" (default), "Family phones", "Family phones and the wall".
  Calendars also choose detail: "Title and time" or "Busy only" (D0 section 6).
- A "What I share" page lists everything this person shares, with one-tap stop for each.
- A "Send to wall" quick action: a short message, a countdown, a list item, a photo (photos wait
  for the legal point, section 7).

## 2. Old iPad support
Researched 2026-12-08 by a research agent. "3/3" means three agreeing sources read; fewer is
ESTIMATED. Which iPad the family has is not known yet (question Q1 in section 10).

### 2.1 Which Safari an old iPad is stuck on
Safari on an iPad has the same number as iPadOS (caniuse and Apple release notes, 2 sources,
ESTIMATED but long-standing).

| iPad model | Last system | Agreement |
|---|---|---|
| iPad Air (1st), iPad mini 2, iPad mini 3 | iOS 12.5.x (12.5.8 is the latest) | ESTIMATED (Wikipedia list read; matches Apple's security releases index for 12.5.8) |
| iPad Air 2, iPad mini 4 | iPadOS 15.8.x (15.8.8 is the latest) | 3/3 (Wikipedia, Apple iPadOS 15 compatibility page, Apple 15.8.8 security page) |
| iPad 5th generation | iPadOS 16.7.x | ESTIMATED (one source read) |
| iPad 6th generation | iPadOS 17.7.x | ESTIMATED (one source read) |
| iPad 7th generation | iPadOS 18.x | ESTIMATED (one source read) |

Security updates: Apple still ships rare, backported fixes for the 12.5, 15.8 and 16.7 lines
(security releases index, 3 entries agree). The 12.5.8 release lists no published CVEs; 15.8.7
backported WebKit fixes. Plain words: an iOS 12 iPad is old and lightly patched, so the wall must
hold only what any visitor to the living room could see (section 9, T-F3).

Links: https://en.wikipedia.org/wiki/List_of_iPad_models , https://support.apple.com/HT212712 ,
https://support.apple.com/en-us/127114 , https://support.apple.com/en-us/100100 ,
https://support.apple.com/126632

### 2.2 Browser features (first iPad Safari version; caniuse.com unless noted)
| Feature | Works from | On iOS 12 | On iPadOS 15.8 |
|---|---|---|---|
| ES modules, dynamic `import()` | 11 | Yes | Yes |
| Service worker, Cache Storage | 11.3 (3/3: WebKit blog, Apple notes, firt.dev) | Yes | Yes |
| CSS grid, custom properties, `prefers-reduced-motion` | 10.3 | Yes | Yes |
| `env(safe-area-inset-*)` | 11.3 | Yes | Yes |
| `Promise.allSettled` | 13 | No | Yes |
| `prefers-color-scheme` | 13 | No | Yes |
| `?.`, `??`, `replaceAll`, `clamp()` | 13.4 | No | Yes |
| `:is()` | 14 | No | Yes |
| flexbox `gap`, `inset` | 14.5 | No | Yes |
| `aspect-ratio` | 15 (ESTIMATED) | No | Yes |
| `Array.prototype.at`, `structuredClone` | 15.4 (structuredClone ESTIMATED) | No | Yes |
| class fields (public, static, private) | 14 to 16 (ESTIMATED, sources differ) | No | Not safe |
| top-level `await` | 15 partial (ESTIMATED) | No | Not safe |
| Screen Wake Lock | 16.4; in Home Screen apps only from 18.4 (3/3) | No | No |

### 2.3 Home Screen app, storage and keeping awake
- Home Screen web apps keep their own storage and are exempt from Safari's "delete after 7 days
  without use" rule, which exists from 13.4 (WebKit blog, 1 source, ESTIMATED). iOS 12 has no
  such rule. The wall runs as a Home Screen app either way.
- IndexedDB can fail after Safari is backgrounded ("An internal error was encountered in the
  Indexed Database server"), seen on iOS 12.2, 13 and 17.6 (WebKit bugs 197050, 202705, 277615:
  3/3). The wall must catch it, reopen the database and retry; also reopen on `visibilitychange`
  and `pageshow`, and do a quiet full reload once a night when nothing is being typed.
- Keeping the screen awake: Settings, Display and Brightness, Auto-Lock, Never is the reliable way
  on any old iPad and needs no web feature (ESTIMATED: Apple's Guided Access page mentions the
  auto-lock setting; the Auto-Lock page itself was not read). The Wake Lock API does not exist on
  iOS 12 or 15. The silent looping video trick (NoSleep.js) needs a tap to start, may show media
  controls and costs battery; on iOS 12 it is unproven (ESTIMATED). Plan: Auto-Lock Never first,
  Wake Lock where it exists, the video trick only if a test on the family's iPad shows it is needed.
- Guided Access (Settings, Accessibility, Guided Access; triple-click the Home button to start; a
  passcode to end) locks the iPad to one app, can turn off touch in circled areas, the Home button,
  volume and the keyboard, and has its own display auto-lock setting (Apple support pages for
  iPadOS 15 and 16 and the general page: 3/3). It exists since iOS 6 (2 sources, ESTIMATED). This
  is the kiosk mode. Single App Mode needs the iPad erased and supervised with Apple Configurator
  (3/3): not recommended for a family.
- Web Crypto: `crypto.subtle` exists on iOS Safari 11 and later (caniuse, MDN). That each of
  AES-GCM, ECDH P-256, AES-KW, HKDF and PBKDF2 works on Safari 12 is ESTIMATED (no source read
  tested 12 exactly). Storing a non-extractable CryptoKey in IndexedDB works from the page since
  Safari 11.0.3, one key per record (not a key pair object), and not from a service worker until
  2024 (WebKit bugs 162554, 164868, 183167 and Mozilla bug 1434898: 3/3 for the behaviour, 12
  itself not tested). This must be proven on the family's iPad before any shared slice (FAM6).
- Battery: iPads plugged in for months have swollen batteries in forum reports (ESTIMATED, no
  official finding). Advice for the owner: a smart plug or a timer that charges a few hours a day,
  keep it cool, and stop using it if the screen lifts.

Links: https://caniuse.com/es6-module , https://caniuse.com/es6-module-dynamic-import ,
https://caniuse.com/wake-lock , https://caniuse.com/cryptography ,
https://webkit.org/blog/8216/new-webkit-features-in-safari-11-1/ , https://firt.dev/ios-11.3 ,
https://firt.dev/notes/pwa-ios/ , https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ ,
https://bugs.webkit.org/show_bug.cgi?id=197050 , https://bugs.webkit.org/show_bug.cgi?id=202705 ,
https://bugs.webkit.org/show_bug.cgi?id=277615 , https://bugs.webkit.org/show_bug.cgi?id=254545 ,
https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes ,
https://progressier.com/pwa-capabilities/screen-wake-lock , https://github.com/richtr/NoSleep.js ,
https://support.apple.com/en-us/111795 , https://support.apple.com/en-lk/guide/ipad/ipada16d1374/15.0/ipados ,
https://support.apple.com/en-ae/guide/ipad/ipada16d1374/16.0/ipados ,
https://support.apple.com/en-lamr/guide/apple-configurator-2/cadb1d640325/mac ,
https://bugs.webkit.org/show_bug.cgi?id=162554 , https://bugs.webkit.org/show_bug.cgi?id=183167 ,
https://bugzilla.mozilla.org/show_bug.cgi?id=1434898

## 3. What it means for the code
- **A separate wall entry.** The wall lives at `site/wall/` (`index.html`, `wall.js`, `wall.css`
  and small `wall-*.js` modules). It does not load the phone app: three phone modules already use
  `?.` (`screens/quiz.js`, `lib/private-vault.js`, `lib/news-ui.js`), and one syntax error on old
  Safari stops the whole module graph. The phone app keeps modern syntax.
- **Wall-safe subset (target iOS 12 until the family's iPad is known).** Allowed: ES modules,
  dynamic `import()`, `const`/`let`, arrow functions, classes without fields, `async`/`await` inside
  functions, template strings, destructuring, `Object.entries`, `fetch`, `Promise`. Not allowed:
  `?.`, `??`, class fields, top-level `await`, `replaceAll`, `.at()`, `structuredClone`,
  `Promise.allSettled`. CSS: grid, flexbox with margins (no `gap` on flex), custom properties,
  `env()`; not `aspect-ratio`, `inset`, `:is()`, `:where()`, `clamp()`, and the night theme is
  set by the wall's own schedule, not `prefers-color-scheme`.
- **A guard.** `scripts/check_wall_syntax.py`, run by `scripts/check.py`, fails on any of those
  tokens in `site/wall/` and in any shared module the wall imports (the import list is read from
  the wall files). Shared helpers the wall needs (`lib/dom.js`, `lib/store.js`) must pass it or the
  wall gets its own small copy.
- **No build step stays true.** No transpiler. If the family's iPad turns out to be iPadOS 15.8 or
  newer, the subset widens in one PR (the guard's token list is data).
- **Service worker.** The existing `sw.js` and `asset-manifest.json` cover `site/wall/` too, so a
  wall update follows the same rules: it waits while anything is typed (CLAUDE.md, update
  delivery), and the wall shows its version line.
- **Same strict security headers** as the app (`site/_headers`); no inline style or script.
- **Testing.** Headless Chrome at 1024 by 768 landscape and 375 px for the layout. Real proof only
  on the family's iPad (owner step): Xcode simulators do not run iOS 12.

## 4. Sharing model and privacy (modelled on Signal)

### 4.0 Owner decision, 2026-12-08 (not reviewed by a lawyer)
Owner's words: "build it all. the family can have all this sesative info because we are building
the site to not save the info and it all lives on their family network that cant be infiltrated
because we are building it that way and it is safe and secure because we are building it that
way. is there a legal issue with that?"

What this file does with it:
1. Every feature gets a build slice, including children, health and place (section 8). Each keeps
   the mark "legal point for the end consultation".
2. Option B (end-to-end encryption, section 4.2) is the chosen option. Sync, key handover to a new
   member and recovery after a lost device are designed in section 4.5.
3. Texts say what is done ("locked on the phone before it leaves", "our server does not hold the
   key"), never that something "cannot be broken" or "cannot be infiltrated".
4. The legal question ("is there a legal issue with that?") goes, word for word, to Omer Hanegbi or
   Omri Siri at the end consultation. This file gives no legal view, and encryption is not offered
   as the answer to it.

Two facts the owner and the lawyer need, in plain words (design facts, not legal ones):
- **Our server does store family data, in locked form.** Phones and the wall are rarely on at the
  same moment, so each locked box waits on our server (Cloudflare) until the other devices fetch
  it. The site does not keep a readable copy, and our server does not hold the keys.
- **The data does not stay on the home network.** A web app in Safari cannot talk to another device
  on the home Wi-Fi (Option C), so every share travels over the internet through our server,
  locked. What the server can see (which device, sizes, times, who shares with whom) is listed in
  4.3.

### 4.1 What Signal does that we copy
Signal keeps message content on the devices and encrypts it end to end; its server holds as little
as it can (Signal publishes the little it could hand over when asked: account creation time and
last connection time). We copy the stance, not the protocol: the phone is the source of truth
(PLAN 9.4), content is locked on the device before it leaves (PLAN 9.5, D0), and the server keeps
only what it needs to route locked boxes. Link: https://signal.org/bigbrother/ (ESTIMATED as a
summary: one source, Signal's own page).

### 4.2 Two options compared

**Option A: plain server storage behind a family login.** One family account (or one per person)
with a password. The server stores lists, calendars and photos as readable data and checks the
login before it hands them out.
- Good: simplest to build; a lost phone loses nothing; the server can search, resize photos and
  send reminder texts that say what the event is; easy to add a new device with a password.
- Bad: whoever gets into the server (a bug, a stolen key, a hosting company employee, a legal
  order) can read the family's lists, calendars and photos. Passwords get reused and phished.
  Breaks the owner's Signal model. Adds an account system with personal data (email, password
  resets), which is new data collection.

**Option B: end-to-end encrypted family data with a family key (recommended).** This is PLAN 9.5
and D0, not a new scheme. Each shared item (a "piece") has its own random key. Each device has a
key pair made on the device. A piece key is wrapped (locked) once for each device allowed to read
it. The server stores locked blobs and a list of device ids and levels. Joining is by a one-time
code or round QR shown in person.
- Good: content is locked on the device and our server holds no key, so a copy of the server's
  store holds locked lists, events and photos, not readable ones. No
  passwords, no email, no account data. Matches the owner rule and the Signal model.
- Bad: more work to build and test (Opus review needed); a lost device plus a lost recovery code
  means re-sharing from another member's phone; the server cannot do smart things with content
  (search, photo thumbnails, reminder texts), so the phones do them; some facts still show (see
  4.3). Old iPads must be proven to run the crypto (section 2.3, slice ZP-FAM6).

**Option C (noted, not recommended): no server at all.** Phones and the iPad swap data only on the
home Wi-Fi. A web app in Safari cannot open a local network connection to another device, so this
would need native apps. Out of scope for a static PWA.

**Chosen: Option B (owner decision, 2026-12-08).** It is the model already designed and reviewed
for sharing (D0), it keeps the owner's rule, and it removes the largest risk (a readable server).
The cost is build time and a recovery code, both stated to the family in plain words.

### 4.3 What lives where (Option B)
| Data | On the phone | On the wall iPad | On our server | Can the server read it? |
|---|---|---|---|---|
| Private items (not shared) | Yes | Never | Never (unless the person turns on their own backup sync, still locked) | No |
| Shared item content (list text, event titles, photos, messages) | Yes, for members it is shared with | Only if shared "to the wall" | Locked blob | No |
| Piece keys | Yes, wrapped for this device | Only for wall pieces | Wrapped copies only | No |
| Device key pairs (private half) | Yes, never leaves | Yes, never leaves | Public half only | Public half only (that is fine) |
| Member display names, colours | Yes | Yes | Inside locked blobs only | No |
| Device ids, piece ids, sizes, times, who may read what | Yes | Its own | Yes (needed to route) | Yes: accepted metadata leak, stated plainly (PLAN 9.5) |
| Calendar links (Google, ICS) | Yes, secret | Never | Never as part of sharing (decision 5) | No |
| Weather place | Yes | Yes (typed on the wall) | Rounded place in a POST body, not stored | Sees the rounded place for the request only |
| IP address of each device | n/a | n/a | Seen by Cloudflare on each request; we do not log it | Not stored by us |

Plain words for the family: "Your phone keeps your things. When you share, your phone locks the
item before it goes. Our server keeps the locked box and does not have the key. It does know that
a box exists, how big it is, when it changed and which family devices may open it."

### 4.4 Sharing rules
1. Nothing is shared by default, including for the admin. Each person shares item by item.
2. Each share says where it goes: "Family phones" or "Family phones and the wall".
3. Calendars share events, never the calendar link (decision 5). Detail is "Title and time" or
   "Busy only", per calendar.
4. Private calendar layers (PIN vault, PR 37) and the "If I am gone" folder can never go to the
   wall; they are not offered in the share sheet for the wall.
5. Un-share is one tap, rotates the piece key (D0 8.5) and says plainly that people already saw it.
6. The wall only shows; it never re-shares. Items added on the wall (a list item, a message) are
   signed by the wall device and show "added on the wall".

### 4.5 Family keys: sync, a new member, a lost device
"The family key" in plain words means the family's keys. It is not one long-lived key: one key
that every device holds forever could not be taken back from a removed member. The design uses
the D0 parts already reviewed (D0 sections 3 and 8): one key per shared item (piece), one key pair
per device, each piece key locked (wrapped) for each device allowed to read it, and a new piece key
whenever someone loses access.

**Groups of keys.**
- *Family items* (shopping list, meals, house, shared calendars): wrapped for every adult device;
  for the wall only when shared "to the wall".
- *Sensitive items* (health, a child's items, place status, photos of people): wrapped only for the
  members the sharer names; never for the wall unless the sharer picks the wall for that item; the
  share sheet labels them "Sensitive".
- *Private items*: never wrapped for anyone else (D0 8.1).

**Sync (PLAN 9.4, D0 8.3).**
1. A change is saved on the device first, then locked with the piece key and a fresh random IV,
   then sent as one blob `{v, rev, epoch, iv, ct, by, at}` in a POST body.
2. Our server checks the device token and the grant list, keeps the newest blob per piece, and
   returns blobs only to devices on that piece's grant list.
3. Phones ask for changes when the app comes back to the front; the wall asks every 2 minutes while
   awake and less at night, backing off on errors. No push.
4. `doc` pieces (meal plan, house info) merge last-write-wins by `rev`, with a visible conflict
   copy. `log` pieces (shopping list, messages, chores) are append-only with tombstones, so two
   devices adding at once both keep their items. Nothing typed is silently dropped.
5. Offline: changes wait in a queue on the device and go at the next sync; the wall keeps its own
   copy and keeps working through Wi-Fi or server outages.

**A new member or a new device (key handover).**
1. In person: an adult's phone shows the round QR (D0 4.1). The new device scans it and sends its
   two public keys with the pairing proof HMAC(P, keys) (D0 8.2); the adult's device checks that proof, so a key swapped in on the way is refused.
2. Both screens show the same fingerprint words; the adult taps "Same words" (not skippable for a
   member who will get sensitive items).
3. The adult's device adds the new device to the signed grant manifest (D0 8.4) and wraps the keys
   of the family items for it. Sensitive items are wrapped only by the person who shared them,
   when they choose to add the new member.
4. A person's second device (a new phone next to the old one) joins the same way, from their own
   old phone, and receives that person's own pieces.
5. From afar: link plus second code (D0 4.2), for family items only; sensitive items wait for an
   in-person check.

**A lost or stolen device.**
1. Any adult opens "Family" on their phone and taps "Remove this device". The device token is
   deleted on our server, and every piece that device could read gets a new key, re-locked and
   re-wrapped for the remaining devices (D0 8.5). The text says: "That device keeps what it had
   already downloaded."
2. The person's new phone joins as a new device (above). Their own private pieces come back from
   their recovery code R, written on paper at set-up (D0 section 3), or from an export file.
3. Family items come back from the family through the new wraps; sensitive items are re-offered by
   the person who shared them.
4. The wall iPad lost: an adult removes the wall; it only held wall items.

**Gap D0 leaves open, and the answer here.** If the only admin loses their phone and their recovery
code, nobody can add or remove members. So: a second admin is offered at set-up ("Add a second
adult as admin"), and every adult gets their own paper recovery code. A recovery code is a secret:
never photographed into the app, never typed into chat, never stored by us. Using it is shown to
the whole family as an event, and a new code is issued afterwards.

## 5. Family accounts, roles and the shared iPad

### 5.1 How members join (no accounts, no email, no password)
1. An adult (the admin) creates the family on their phone: a name and a colour. This makes the
   family space (PLAN 9.1) and the admin's recovery code (D0 section 3), written on paper.
2. To add a person: the admin taps "Add to family". The admin's phone shows a round QR (D0 4.1).
   The new person scans it with their phone, in person. A link plus a second code (D0 4.2) is the
   option for someone far away.
3. To add the wall: on the iPad, open zimpost.com/wall and tap "Make this the family wall". The
   iPad makes its own key pair and shows a round QR. An adult scans it with their phone and taps
   "Yes, this is our wall". The wall is then a member with role `wall` (new, see 5.2).
4. Each new member picks a display name and colour, shown only inside the family (encrypted).

### 5.2 Roles (extends PLAN 9.3)
| Role | Can | Cannot |
|---|---|---|
| admin (adult) | Everything an adult can, plus add and remove members and the wall, see the family list | See anyone's private items |
| adult | Share own items, edit family lists, post to the wall | Add or remove members |
| teen or child | Planned (ZP-FAM17): see family items an adult picks for them, tick chores and routines, post to the wall. **Legal point for the end consultation.** Gate: no child account before Omer Hanegbi or Omri Siri answer (CLAUDE.md, PLAN 9.5, D-S1). | See any adult's private or sensitive items by default; invite; be admin |
| wall (new) | Show pieces shared "to the wall"; add list items and messages, signed as the wall | Hold any private item; share; invite; see who shared what beyond the colour band |
| guest | View named pieces (D0) | Post to the wall |

Private items of other adults are not wrapped for the admin. PLAN 9.3 says an admin can see a child's space;
that default stays open (PLAN section 12 item 3) and is a legal point for the end consultation.

### 5.3 Signing in on the shared iPad without exposing private items
- Recommended: the iPad never signs in as a person. It is its own member and only holds keys for
  pieces shared to the wall, so private items are never sent to it. This is stronger than a PIN
  screen, because the private data is not on the iPad to leak.
- "Who did this?": when someone ticks an item or marks a chore on the wall, a row of colour dots
  asks who it was. It is a label, not a sign-in, and is shown as such.
- Personal views on the wall (for example "my day" for one person) are only built from items that
  person shared to the wall.
- Alternative (asked in section 10): each person has a short PIN on the wall and their own items
  show for 2 minutes. This puts private keys on a shared device and is weaker; not recommended.

## 5b. Leaders studied
Researched 2026-12-08 by a research agent from vendor help pages and reviews. "3/3" means three
agreeing sources; anything under 3 is ESTIMATED. Prices are as read on that day and may change.

| Leader | What it does (facts) | What we take | What we avoid |
|---|---|---|---|
| Skylight Calendar | Wall touch screen; syncs Google, Outlook, Apple and Yahoo calendars (3/3). Plus plan adds meal planning and star rewards (3/3); "Sidekick" turns a forwarded school email or a photo of a poster into events (2, ESTIMATED). Imported calendar data is kept in its cloud for a limited time (vendor only, ESTIMATED). Prices disputed between sources (ESTIMATED). | The wall as the family's shared surface; rewards as stars; "turn this note into an event" as a later idea (on the phone, no AI by default). | Basic features behind a yearly fee; cloud-first storage of calendars and photos. |
| Hearth Display | Each profile has a colour on its events, to-dos and routines (3/3). Morning, afternoon and evening routines children tick off (vendor). **Privacy Mode** replaces the calendar with a wallpaper, also after inactivity (vendor only, ESTIMATED). Expensive hardware plus membership (2, ESTIMATED). | Colour per person everywhere; routines; a visitor-safe "Privacy mode" on the wall (idea W3). | Hardware plus subscription; a screen that is "just a calendar". |
| Cozi | Shared calendar with colour per member, shopping and to-do lists, meal planner and recipe box, chores (3/3). One shared family account: everyone sees and edits everything (3/3). Free tier has ads; paid tiers remove them (3/3). | The simple set: calendar, lists, meals, chores. One tap "recipe ingredients to shopping list" (idea M2). | All-or-nothing sharing (our per-item choice fixes it); ads; a shared password. |
| Google Family Link | Parent creates a supervised account for a child under 13 or the local age; parent controls apps, screen time, location of an Android device (3/3). Supervising an existing account needs the child's consent and the parent is told if the child stops (2, ESTIMATED). | Consent when supervision starts and a "what your parent can see" screen, if child features are ever approved. | Hidden supervision; platform lock-in. Child features stay a **legal point for the end consultation**. |
| Apple Family Sharing | Organizer plus up to five others, each with their own account (3/3). Setup creates a Family calendar, a shared reminders list and a Family photo album (older help pages, ESTIMATED). Location via Find My, which each person can pause (2, ESTIMATED). | Ready-made shared containers on the first day (a Family list, a Family calendar, a wall board), each still opt-in per person. Anything a person shares can be paused by that person. | One organizer owning everything with no path for a teen to grow out of it. |
| Google Calendar | Sharing ladder: free/busy only; event details; make changes; make changes and see sharing; manage sharing (3/3, a new level was added in July 2026). A Family group makes a Family calendar every member can edit (3/3); deleting the group deletes the calendar (2, ESTIMATED). Private events show as busy only (1, ESTIMATED). | The ladder in plain words: "Busy only", "Title and time", "Can change". A per-event "private" flag that shows as busy only. Colour per calendar. | A family calendar that dies with the group: ours exports any time (decision on export). Permission names that need explaining. |

Others, one line each: DAKboard and Mango Display run on your own screen with chores on paid tiers
(vendor pages, ESTIMATED); MagicMirror is free and open source but needs coding (ESTIMATED);
OurHome is chores on phones only (ESTIMATED).

What the market leaves open (our place): every leader charges yearly or shows ads; none lets each
person choose item by item what to share; only Hearth hides the wall for visitors; none says plainly
"your family's data is locked on your phone and our server does not hold the key".

Links: https://myskylight.com/products/calendar-skylight-plus ,
https://www.slashgear.com/2105122/skylight-calendar-2-review-features-specs-price ,
https://greenlight.com/learning-center/reviews/skylight-calendar-review ,
https://skylight.zendesk.com/hc/en-us/articles/23137609973659-Skylight-Calendar-Privacy-and-Security ,
https://www.target.com/p/skylight-15-34-touchscreen-smart-calendar-white/-/A-89566848 ,
https://hearthdisplay.com/pages/features , https://hearthdisplay.com/products/hearth-display ,
https://www.thequalityedit.com/articles/hearth-display-review-2025 , https://www.cozi.com/ ,
https://www.cozi.com/compare-plans/ , https://apps.apple.com/app/id407108860 ,
https://support.google.com/families/answer/7101025 , https://support.google.com/families/answer/9055704 ,
https://safety.google/intl/en_GB/families/parental-supervision , https://support.apple.com/en-ug/105062 ,
https://www.apple.com/family-sharing , https://help.apple.com/ipod-touch/10/en.lproj/iph4cd8953e2.html ,
https://support.google.com/calendar/answer/15716974 , https://developers.google.com/calendar/concepts/sharing ,
https://support.google.com/calendar/answer/37082 , https://support.google.com/calendar/answer/7157782 ,
https://www.macrumors.com/2017/05/24/google-family-sharing-calendar-keep-photos ,
https://workspaceupdates.googleblog.com/2026/07/new-calendar-sharing-permission-level-and-changes-to-recurring-event-visibility.html ,
https://dakboard.com/c/comparisons/dakboard-vs-skylight/ , https://mangodisplay.com/best-dakboard-alternatives/

## 6. Feature ideas
Every idea has an id, what it does, who benefits, the data it needs and a size (small: one
session, medium: one or two, large: several). "Legal point" in the table means **legal point for
the end consultation**: it touches children, health, location or photos of other people. By the
owner decision of 2026-12-08 these are all planned (section 8); the owner's legal question goes to
Omer Hanegbi or Omri Siri at the end. Owner's own items are marked **(owner)**.
Nothing here is shared by default: each item is shared only when a person chooses it.

### 6.1 Calendar
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| C1 | **(owner)** Shared calendars by choice: each person picks which of their calendars go to family phones and the wall, as "Title and time" or "Busy only". The calendar link never leaves the phone. | Everyone | Event title, time, colour of the chosen calendars | Large | No (yes if a child's calendar) |
| C2 | Wall week agenda: today and the next 6 days, one colour band per person. | Everyone at a glance | Shared events only | Medium | No |
| C3 | Joint family calendar anyone in the family can add to (D0 joint calendar). | Adults | Events | Medium | No |
| C4 | "Who is where today", from shared calendar events only ("Work until 18:00"), never from GPS. | Everyone | Shared events | Small | No |
| C5 | Birthdays and anniversaries with countdowns on the wall. | Everyone | Name, date | Small | Legal point for the end consultation (children's birthdays) |
| C6 | School and activity timetable for the children, with pick-up times. | Parents | Child's schedule | Medium | Legal point for the end consultation (children) |

### 6.2 Lists
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| L1 | **(owner)** Shared shopping list: add on any phone or on the wall, tick in the shop, everyone sees it. Merges without losing items (`log` piece, PLAN 9.4). | Whoever shops | Item text, done, who added | Medium (needs sync); a wall-only version is small (FAM4) | No |
| L2 | Usual items: one-tap tiles for staples (milk, bread) and aisle groups. | Whoever shops | Item names | Small | No |
| L3 | "We are out of": tap a staple tile on the wall as you finish it. | Everyone | Item names | Small | No |
| L4 | Trip and packing lists with templates (beach, ski, school trip). | Everyone | Item text | Small | No |
| L5 | Shared house to-dos with "who" colour and a due day. | Adults | Task text, due day | Medium | No |

### 6.3 Chores and routines
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| H1 | Chore chart with turns (rotates each week), ticked on the wall. Adults-only version first. | Everyone | Chore name, who, done | Medium | Legal point for the end consultation (when children take part) |
| H2 | Morning and bedtime routines children tick off (Hearth). | Children, parents | Routine steps, done | Medium | Legal point for the end consultation (children) |
| H3 | Stars and rewards for chores and routines. | Children | Star count | Small | Legal point for the end consultation (children) |

### 6.4 Meals
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| M1 | Week meal plan on the wall ("Tonight: soup"). | Everyone | Meal names per day | Small | No |
| M2 | Recipe box with "ingredients to shopping list" in one tap (Cozi). | Cook, shopper | Recipe text | Medium | No |
| M3 | "What is for dinner?" vote from phones or the wall. | Everyone | Options, votes | Small | No |
| M4 | Allergies and diet notes beside meals. | Everyone | Health data | Small | Legal point for the end consultation (health) |

### 6.5 Photos
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| P1 | **(owner)** Family photo frame on the wall when idle: each person picks photos one by one to send; resized and locked on the phone. | Everyone | Photos (often of people) | Large | Legal point for the end consultation (photos of other people, children; D0 LEGAL item 8) |
| P2 | Shared albums between phones (a trip album). | Everyone | Photos | Large | Legal point for the end consultation (same) |
| P3 | "On this day" from the family album. | Everyone | Photo dates | Medium | Legal point for the end consultation (same) |

### 6.6 Notes and messages
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| N1 | Wall message board ("fridge note"): short notes with the writer's colour, fading after a set number of days. | Everyone | Short text, colour | Small | No |
| N2 | Voice message to the wall: record on the phone, play on the wall. | Everyone | Audio clip | Medium | Legal point for the end consultation (voices of children) |
| N3 | House info card: bin days, who to call for the boiler, the plumber. | Adults, guests | Names, numbers of services | Small | No (medical contacts would be health: legal point) |
| N4 | Babysitter page: house rules, bedtimes, numbers, shown on the wall for one evening. | Parents, sitter | Child routines, contacts | Small | Legal point for the end consultation (children) |

### 6.7 House
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| W1 | Wall shell: big clock, date, weather through our own server, night dim, burn-in shift. | Everyone | Rounded place for weather | Small | No |
| W2 | Bin and recycling day reminder on the wall the evening before. | Everyone | Weekday rule | Small | No |
| W3 | Privacy mode: one tap or a schedule turns the wall into clock and art for visitors (Hearth). | Everyone | None | Small | No |
| W4 | Home care log and reminders: filter change, boiler service, warranty end dates. | Adults | Item, date | Small | No |
| W5 | Bills due dates on the wall without amounts (amounts stay on the phone, budget card). | Adults | Bill name, due date | Small | No |
| W6 | Big kitchen timer visible across the room (reuses the Tools timer). | Cook | None | Small | No |
| W7 | Guest Wi-Fi QR: shown only on tap, hidden after 30 seconds; the password is locked like any shared item. | Guests | Wi-Fi name and password (a secret) | Small | No |
| W8 | "On my way home" button: a person taps it on the phone; the wall shows "on the way, about 20 minutes". Typed by hand, never GPS. | Everyone | A short status | Small | Legal point for the end consultation (it says where someone is) |
| W9 | Medicine and vitamin reminders. | Adults | Health data | Small | Legal point for the end consultation (health) |

### 6.8 Fun
| Id | Idea | Who benefits | Data | Size | Legal |
|---|---|---|---|---|---|
| F1 | Countdowns: holiday, trip, visit. | Everyone | Name, date | Small | No |
| F2 | Picture of the day and "on this day" on the wall (existing G2, PR 64), through our server. | Everyone | None | Small | No |
| F3 | Question of the day or family poll; answers shown at dinner time. | Everyone | Short answers | Small | No (legal point if children answer) |
| F4 | Joke or riddle of the day from a file in the repo (no outside call). | Everyone | None | Small | No |
| F5 | Game night picker using the Tools random picker, with the family's game list. | Everyone | Game names | Small | No |
| F6 | Good things jar: anyone adds a good moment; the wall shows them on Sunday. | Everyone | Short text | Small | No |
| F7 | Sunday recap on the wall: done this week, coming next week. | Everyone | Shared items only | Medium | No |

Count: 41 ideas. The owner's own items are C1, L1 and P1.

## 7. Server and storage
- **Phone and wall:** IndexedDB pieces and the layout, as today (PLAN 9.4). The wall keeps its own
  copy of every wall piece so it works through Wi-Fi drops and server outages.
- **Server, small data:** one locked blob per piece in Cloudflare KV (PLAN 9.4), plus the strongly
  consistent store for share envelopes and counters that D0 4.4 needs (owner account step, PLAN
  section 13). Lists and calendars are small; a month of a busy shopping list is a few KB.
- **Server, photos (P1 to P3, legal point for the end consultation):** photos are resized on the phone (about
  1600 px, JPEG), locked, then uploaded. KV is for small values; photos go to Cloudflare R2 object
  storage, which is a new binding the owner creates (owner account step). KV value size and free
  tier limits for KV and R2 are ESTIMATED until read at the slice that uses them.
- **Write budget:** KV free tier writes per day are limited (ESTIMATED; D0 finding M7 still open).
  The wall mostly reads. Ticks are batched (a few seconds) and a list chunk is one write. Slice 17
  measures the real budget before FAM8.
- **How the wall stays fresh:** it is always visible, so it asks for changes every 2 minutes while
  awake (longer at night, backing off on errors). Phones ask on return to the app (PLAN 9.4). No
  push needed.
- **Weather:** through our own server (ZP-WXPROXY), with the place rounded. Today the phone's
  Weather card still calls Open-Meteo directly (an existing direct call, listed in the backlog and
  fixed by ZP-WXPROXY); the wall never adds a direct call.
- **Export:** the family's shared items export like personal ones (PLAN 9.4), so nothing is locked
  in, unlike a family calendar that dies with its group.

## 8. Build order
One slice is one PR. Paths are inside `site/` unless they start with `scripts/`, `docs/` or
`functions/`. Every slice that changes shipped files rebuilds `asset-manifest.json`
(`scripts/build-manifest.py`). Models: Sonnet medium for a planned build, Opus high for
architecture and crypto. FAM1 to FAM5 need no sync. FAM6 is the proof gate for everything
shared. FAM7 onward needs PLAN slices 16 to 19 (crypto prototype, sync, household, share a piece)
and the D0 slices they name. By the owner decision of 2026-12-08 every idea has a slice;
"Legal point" in a row means legal point for the end consultation.

| Id | What | Needs first | Done when | Likely files | Model |
|---|---|---|---|---|---|
| ZP-FAM1 | Wall shell: big clock, date, night dim on a schedule, burn-in shift, Privacy mode (W3), version line, update check; the wall-safe syntax guard | Nothing | `/wall/` shows clock, date, night dim and Privacy mode at 1024 by 768 and 375 px in headless Chrome, and the wall-safe guard is green in CI | `wall/index.html`, `wall/wall.js`, `wall/wall.css`, `scripts/check_wall_syntax.py`, `scripts/check.py`, `asset-manifest.json` | Sonnet medium |
| ZP-FAM2 | Wall weather through our own server (W1) | ZP-WXPROXY merged | The wall shows now, high and low from `/api/weather` with the place rounded; no outside host in the wall's requests | `wall/wall-weather.js`, `asset-manifest.json` | Sonnet medium |
| ZP-FAM3 | Wall set-up guide and keep-awake: a picture guide (Add to Home Screen, Auto-Lock Never, Guided Access), Wake Lock where it exists, nightly quiet reload, IndexedDB reopen and retry | FAM1 | The owner's iPad shows the wall for 24 hours without sleeping or leaving the wall (owner check on the desk), and the guide reads well at 375 px | `wall/setup.html`, `wall/wall-awake.js`, `wall/wall-store.js` | Sonnet medium |
| ZP-FAM4 | Wall-only shopping list and message board, typed and ticked on the iPad, kept on the iPad (L1 small, L3, N1) | FAM1 | Add, tick and clear on the wall survive a reload and an update; nothing is sent to any server | `wall/wall-list.js`, `wall/wall-board.js`, `wall/wall.css` | Sonnet medium |
| ZP-FAM5 | Wall fun and house strip: countdowns, bin day, picture of the day and on this day through our server, joke of the day file, big timer (F1, F2, F4, W2, W6) | FAM1 | The strip rotates items at 1024 by 768; picture and on-this-day come only from `/api/*` | `wall/wall-strip.js`, `wall/jokes.json`, `asset-manifest.json` | Sonnet medium |
| ZP-FAM6 | Proof on the family's iPad: Web Crypto (ECDH P-256, AES-GCM, AES-KW, HKDF, PBKDF2), CryptoKey in IndexedDB, the `wall` role written into the sharing design | FAM1; the iPad model known | A pass or fail table from the real iPad is in `docs/sharing-design.md`, with the `wall` role and its threats reviewed | `wall/proof.html`, `wall/proof.js`, `docs/sharing-design.md`, this file | Opus high |
| ZP-FAM7 | Family space and wall member: create a family, add a phone by round QR with fingerprint words, pair the wall, second admin, remove a member or the wall (rotates keys) (section 4.5) | FAM6, PLAN slices 16 to 18 | Two phones and the wall join one family in headless tests; removing the wall stops its access | `js/lib/family.js`, `js/screens/family.js`, `wall/wall-pair.js`, `functions/api/sync.js` | Sonnet medium, Opus reviews |
| ZP-FAM8 | Shared shopping list between phones and the wall (L1, L2); the wall-only list from FAM4 moves in, additive | FAM7, PLAN slice 19 | An item added on one phone shows on the other phone and the wall after one sync; a tick on the wall shows on both phones; nothing typed is lost | `js/widgets/shopping.js`, `wall/wall-list.js`, `js/lib/sync.js` | Sonnet medium |
| ZP-FAM9 | Shared calendars by choice (C1, C2, C4): per calendar "Title and time" or "Busy only", wall week agenda with colour per person | FAM7, D0 D2 (live shares) | A calendar shared "Busy only" shows only busy blocks on the wall; un-sharing removes it at the next sync | `js/lib/calendar-share.js`, `wall/wall-agenda.js` | Sonnet medium |
| ZP-FAM10 | "What I share" page with one-tap stop, and the wall message board shared from phones (N1) | FAM7 | Every shared item of a person is listed and stops with one tap; the wall drops it at the next sync | `js/screens/sharing.js`, `wall/wall-board.js` | Sonnet medium |
| ZP-FAM11 | Meals: week plan on the wall and recipe to shopping list (M1, M2, M3) | FAM8 | A recipe's ingredients land on the shared list in one tap; the wall shows tonight's meal | `js/widgets/meals.js`, `wall/wall-meals.js` | Sonnet medium |
| ZP-FAM12 | House: care log, bills due dates without amounts, house info, guest Wi-Fi QR on tap (W4, W5, W7, N3, L4, L5) | FAM7 | The Wi-Fi password shows only after a tap and hides after 30 seconds; bills show no amounts on the wall | `js/widgets/house.js`, `wall/wall-house.js` | Sonnet medium |
| ZP-FAM13 | Photos frame and shared albums (P1 to P3); legal point | FAM16, R2 binding by the owner | Photos chosen one by one show on the wall when idle; the server holds only locked photos | `js/lib/photos.js`, `wall/wall-photos.js`, `functions/api/blob.js` | Opus high design check, then Sonnet medium |
| ZP-FAM14 | Chores chart for adults (H1); legal point when children take part | FAM8 | Chores rotate weekly and tick on the wall | `js/widgets/chores.js`, `wall/wall-chores.js` | Sonnet medium |
| ZP-FAM15 | Lost device and recovery: "Remove this device", recovery code per adult, recovery shown to the family, new code issued (section 4.5) | FAM7 | In headless tests a removed device gets no new blobs, every piece it could read has a new key, and a new phone restores its own pieces from the code | `js/lib/family.js`, `js/screens/family.js`, `functions/api/sync.js` | Opus high |
| ZP-FAM16 | Sensitive items: share to named members only, "Sensitive" label, never to the wall unless picked per item, in-person fingerprint check | FAM7 | A sensitive item reaches only the named devices and not the wall in headless tests | `js/lib/share-sheet.js`, `js/lib/family.js` | Sonnet medium, Opus review |
| ZP-FAM17 | Child role and child device; legal point. Gate: answer from Omer Hanegbi or Omri Siri (CLAUDE.md rule) | FAM16 and that answer | A child device sees only items an adult picked for it, never adults' private or sensitive items | `js/lib/family.js`, `js/screens/family.js` | Opus high |
| ZP-FAM18 | Children's routines and stars, chores with children, school and activity times, babysitter page (H1 with children, H2, H3, C6, N4); legal point | FAM14, FAM17 | Routines tick on the wall; the babysitter page shows for one evening only | `js/widgets/routines.js`, `wall/wall-routines.js`, `wall/wall-sitter.js` | Sonnet medium |
| ZP-FAM19 | Birthdays and countdowns with every family member (C5); legal point for children | FAM8 (FAM17 for children) | Birthdays show on the wall with a countdown; a child's date only after FAM17 | `js/widgets/birthdays.js`, `wall/wall-strip.js` | Sonnet medium |
| ZP-FAM20 | Health: allergies by meals, medicine reminders, medical contacts (M4, W9, N3 medical); legal point | FAM16 | Health items are Sensitive; the wall shows "Medicine 08:00" without the name unless the sharer picks more | `js/widgets/health.js`, `wall/wall-health.js` | Sonnet medium, Opus review |
| ZP-FAM21 | Place: "On my way home" typed status, expires after 2 hours, never GPS (W8); legal point | FAM16 | The status shows on the chosen devices and is gone after 2 hours; no location permission is asked | `js/widgets/onmyway.js`, `wall/wall-status.js` | Sonnet medium |
| ZP-FAM22 | Voice messages to the wall (N2); legal point | FAM16, R2 binding by the owner | A clip recorded on a phone plays on the wall; our server holds only the locked clip | `js/lib/voice.js`, `wall/wall-voice.js`, `functions/api/blob.js` | Sonnet medium |

Ideas F3, F5, F6, F7 and M3 fit into FAM5, FAM10 or FAM11 when there.

## 9. Threats (adds to D0 section 11)
| Id | Threat | Answer |
|---|---|---|
| T-F1 | A visitor in the living room reads family items on the wall | Only items shared "to the wall" are there; Privacy mode (W3) on a tap or schedule; calendars can be "Busy only" |
| T-F2 | The iPad is stolen or lost | It holds only wall items; an adult removes the wall from a phone, which rotates the keys (D0 8.5); Guided Access passcode |
| T-F3 | The old iPad's browser has unpatched holes | The wall opens only zimpost.com under Guided Access, holds no private data and no sign-ins to other services; the family is told not to use it for email or browsing |
| T-F4 | Someone adds rude or false items on the wall | Wall items are signed "added on the wall"; any adult can remove them from a phone; nothing typed is silently dropped |
| T-F5 | A child sees an adult's private plans | Adults' private and sensitive items are never wrapped for a child device by default; calendars can be "Busy only" |
| T-F6 | Our server is breached | It holds locked blobs and routing metadata only (section 4.3) |
| T-F7 | Hostile text in a shared item | D0 5.1 rules: text only, length caps, no HTML, no links that open on their own |
| T-F8 | The guest Wi-Fi password is seen by anyone passing | Shown only on tap, hidden after 30 seconds, locked like any shared item |
| T-F9 | The always-on iPad drains, swells or overheats | Charging timer advice (section 2.3); the wall dims at night |
| T-F10 | A lost phone holds health or child items | Device passcode; "Remove this device" rotates keys (4.5); the text says the device keeps what it already had |
| T-F11 | Timing gives things away (a daily medicine piece changes at 08:00) | Stated as metadata (4.3); health reminders run on the device and do not sync on each tick |
| T-F12 | A recovery code is stolen | Paper only, never in the app or chat; using it is shown to the family and a new code is issued |
| T-F13 | A hostile or tricked new member joins | In person by round QR with fingerprint words; sensitive items are wrapped only by their sharer, by choice |
| T-F14 | The wall shows a health or child item to visitors | Sensitive items go to the wall only when picked per item; Privacy mode (W3) |

## 10. Open questions for the owner
The same questions are on the owner desk (2026-12-08). Defaults apply if unanswered.

- **Q1. Which iPad is it?** (Settings, General, About, Model Name.) 1. I will write the model name
  on the desk. (Recommended) 2. Build for the oldest (iOS 12) to be safe. 3. You decide.
- **Q2. How is family data kept on our server?** DECIDED by the owner, 2026-12-08 (not reviewed by
  a lawyer): locked on the phone with the family's keys, our server does not hold the keys (Option
  B, section 4.5).
- **Q3. How does the wall iPad know who is who?** 1. The iPad is its own family member and only
  sees what people put on the wall. (Recommended) 2. Each person has a short PIN on the wall and
  sees their own things for 2 minutes. 3. You decide.
- **Q4. When someone shares a calendar, what does the wall show first?** 1. Title and time.
  (Recommended) 2. Busy only. 3. You decide.
- **Q5. Should the wall dim at night?** 1. Yes, clock only from 22:00 to 06:30. (Recommended)
  2. No, always the same. 3. You decide.
- **Q6. Children, photos, health and location features.** DECIDED by the owner, 2026-12-08 (not
  reviewed by a lawyer): build it all (FAM13 to FAM22); each keeps the mark "legal point for the end
  consultation", and the owner's legal question goes to Omer Hanegbi or Omri Siri at the end.
- **Q7. Where do we start?** 1. The wall screen now (ZP-FAM1 to FAM5), sharing after the sync
  work. (Recommended) 2. Wait and build it all after the sync work. 3. You decide.
- **Q8. The child account rule.** CLAUDE.md says "no child account before the legal contacts have
  answered". "Build it all" plans the child role (FAM17), but this file keeps that gate. 1. Keep the
  rule; FAM17 waits for the answer, everything else goes ahead. (Recommended) 2. The owner changes
  the rule themself. 3. You decide.
