# Nightaroo inside Zimpost: design (slice NR-1, 2026-12-09)

Design only. Nothing here is built. Not legal advice: every legal point is a question for the owner, who
decides with Omer Hanegbi or Omri Siri. "Nightaroo" is a provisional name (owner, 2026-12-09).

Owner decision, 2026-12-09: until a domain is bought and the name is final, Nightaroo is built as a section
of Zimpost, in this repository. The standalone project in `/Users/zim/Claude Code/Nightaroo` (its own repo,
kickoff branch `kickoff/plan`, not pushed) is paused, not deleted. Its plan is the product source; this file
says how it fits Zimpost's rules and how it leaves again.

What it is: a relative records themselves reading a children's story; the child plays it back later with
the pages and the words lit in time with the voice. Stories travel by private link. Children never have
accounts.

## 1. Leader studied, and what we take

Leader in family-recorded stories for children: **Yoto** (audio player for children with "Make Your Own"
cards). Second, for the word highlighting only: **Apple Books Read Aloud**. Each fact below comes from the
vendor's own pages (checked 2026-12-09). One vendor is one source, so every fact is ESTIMATED: it guides the
design and does not ship as a fact.

| Leader | What it does (ESTIMATED) | What we take |
|---|---|---|
| Yoto, Make Your Own ([support: record your own stories](https://support.yotoplay.com/en-US/record-your-own-stories-11557), [make a card from recordings](https://support.yotoplay.com/en-US/make-a-card-from-your-own-recordings-and-create-playlists-21683), [MYO page](https://yotoplay.com/myo)) | A grown-up records in the parent app (3-second countdown, pause, save). Family members added to the family account record in their own app and the clip appears on the parent's phone, where the parent links it to a card. The child only ever plays a card: no browsing, no account. | 1. The parent is the gate: a relative's recording reaches the child only through a link the parent sends. 2. The child side is "one story, press play": no library browsing, no extras. 3. Recording with a countdown, pause and re-record. 4. Works offline once loaded. |
| Apple Books Read Aloud ([Apple Books Asset Guide](https://help.apple.com/itc/booksassetguide/en.lproj/), [W3C EPUB Media Overlays](https://www.w3.org/publishing/epub32/epub-mediaoverlays.html)) | Text and audio are tied by fragment (EPUB Media Overlays, a subset of SMIL). For children's books, word-by-word highlighting is strongly preferred. | The standalone plan's story format already follows it: each text line has an id, a clip and word times, so exact timing can replace estimated timing later without a format change. |

Where we differ from Yoto: no hardware, no app store, no family account. A link carries both the right to
play and the key to unlock (section 6).

## 2. Entry point, route and file layout

### 2.1 A separate entry, not a screen of the Zimpost app

Nightaroo lives at **`https://zimpost.com/tales/`**: its own `index.html`, its own small router, its own
service worker and its own web manifest, like `/checkup/` and `/oauth/` already have their own pages.

Why not a `#/tales` screen inside the Zimpost app (`site/js/app.js`):
1. The Zimpost router reads `location.hash`. Nightaroo links carry their secret in the hash (`#p=...`), so
   the two would collide.
2. An unknown hash falls back to Today, and a fresh install is sent to the quiz. A grandparent or a child
   opening a link would land in the owner's personal app, load the owner's screens and ask for the app key.
3. A separate entry installs as its own Home Screen app with its own name and icon, and lifts out as one
   folder when Nightaroo moves to its own domain (section 5).

Why `/tales/` and not `/nightaroo/`: the path is part of every shared link. A neutral path survives a
rename with no redirect. The same goes for every stored or server-side id (section 4).

Alternative weighed and not chosen: a subdomain (`tales.zimpost.com`, as ZimplyTax uses). It would give the
section its own storage, which isolates it from the owner's Zimpost data on the owner's phone. It costs an
owner DNS step and host-based routing in a Pages middleware for every request, and the move to the final
domain is an origin change either way. The path is chosen; the shared-origin risk is handled in 2.4.

### 2.2 Files (paths inside `site/` unless they start with `functions/`, `scripts/` or `docs/`)

```text
site/tales/
  index.html              entry page: links its own CSS, manifest, one module script
  manifest.webmanifest    name stamped from the constant; start_url "./", scope "./"
  sw.js                   own service worker, scope /tales/
  asset-manifest.json     own release list and version, built by scripts/tales/build_manifest.py
  icons/                  own icons
  css/tokens.css          night-sky tokens (midnight blue, warm cream); logical CSS properties only (Hebrew)
  css/tales.css           layout; per-screen CSS files when a screen needs its own
  js/brand.js             THE name constant (section 4)
  js/app.js               router, at most 300 lines; reads its own fragment format
  js/screens/             one module per screen: library, reader, record, play, share, write, privacy
  js/lib/                 store.js, db.js, update.js, i18n.js, dom.js, timing.js, story.js,
                          recorder.js, clips.js, crypto.js, links.js, api.js
  js/i18n/en.json, he.json  every string; the name appears as {name}
  stories/<id>/           story.json, pictures, SOURCES.md (data, fetched when opened)
functions/api/tales/      Pages Functions for the section only (family, lines, play, delete)
functions/_lib/tales/     gate.js (token check), tokens.js, store.js (R2), caps.js
scripts/tales/            build_manifest.py, the name guard, its negative test
scripts/test_tales_*.js   unit tests (run by the existing tests guard)
scripts/browser/test_tales_*.py  headless Chrome tests (update delivery, storage failure)
```

### 2.3 Zimpost's rules, applied

| Rule | How the section meets it |
|---|---|
| File size: 1,500 lines and 100 KB per source file | `scripts/check.py` adds `site/tales` to `SRC_DIRS`, so parse, size and csp scan it. One module per screen from the start. |
| One module per screen | `js/screens/*.js`, loaded lazily by `js/app.js`. |
| Lazy JSON data | Stories are `stories/<id>/story.json`, fetched when opened, never bundled. Story pictures are not precached; a story is saved for offline only when played or saved (section 3). |
| Storage wrappers | `js/lib/store.js` (localStorage, try and catch, the "Not saved" bar) and `js/lib/db.js` (IndexedDB) are the only storage code. No raw `localStorage` elsewhere (guard: grep in `site/tales`). |
| CSP | The root `/*` policy already applies (`connect-src 'self'`, no inline script or style, `microphone=(self)`). `_headers` adds a `/tales/*` block: `Referrer-Policy: no-referrer` and `Cache-Control: no-cache` for the entry page. No new outside host. |
| No inline style | `applyCss` pattern copied into `js/lib/dom.js`. |
| Third-party code | None planned. |
| Self-contained folder | Code under `site/tales/` imports only from `site/tales/`; `functions/api/tales/` imports only from `functions/_lib/tales/`. Small helpers (store wrapper, recorder, `esc`, `applyCss`) are copied once with a header line naming the source file. Guard in `scripts/tales/` fails on an import that leaves the folder and on an absolute path other than `/api/tales/`. |

### 2.4 Living next to Zimpost on one origin

- **Service worker.** The section has its own worker (`/tales/sw.js`, scope `/tales/`). The browser picks the
  longest matching scope, so `/tales/` pages are served by it once it is installed. The root `site/sw.js`
  needs three small changes (slice NR-2): pass through every `/tales/` request (as it does for `/oauth/`), so
  its offline fallback never answers a child with the Zimpost shell; ask only non-`/tales/` windows in
  `zp-dirty?`, so an open Nightaroo window never holds back a Zimpost update; and the root
  `build-manifest.py` keeps `tales` out of its `INCLUDE` list (it already is).
- **Caches.** The section's release caches are `tales-rel-<version>`; its offline stories live in
  `tales-media`, which no release ever deletes. The root worker deletes only `myday-*`; the section's worker
  deletes only `tales-rel-*` other than its own.
- **Device storage.** IndexedDB database `tales`, localStorage keys `tales.*`. Zimpost code never reads them,
  and Zimpost's "back up everything" (audit P2) skips them; the section has its own export.
- **Shared origin risk.** On the owner's phone, section code runs on the same origin as the Zimpost secret
  store. Mitigation: the strict policy (no inline script), family-typed text only ever set with
  `textContent` or `esc()`, a csp guard over `site/tales`, and an Opus review in NR-9 and NR-14.
- **Two version lines.** The section has its own `asset-manifest.json`, so a Nightaroo release does not change
  the Zimpost version and the other way round. Slices that change only `site/tales/` stack with each other,
  not with Zimpost slices.

## 3. What carries over, and what changes because the host is Zimpost

Carries over unchanged from the standalone plan (`Nightaroo/docs/PLAN.md` sections 4 to 8):
the product, the tagline, the cozy night-sky look, English and Hebrew from the first screen (`dir`, logical
CSS, i18n files), the story format (`story.json` with pages, lines, ids, sources), word timing v1 (one clip
per line, word times estimated by weighted length), the line-by-line recorder with re-record, the calm child
player with no games, streaks or badges, the 3-source rule per story text and picture, no child accounts,
no analytics, links that last until the family deletes them, separate tokens for manage, record and play,
tokens in the URL fragment and sent as a header, only token hashes on the server, upload size and type caps,
and the family test as the success signal.

| Area | Standalone plan | Inside Zimpost |
|---|---|---|
| Hosting | Own repo, own Pages project (owner steps N1, N4) | This repo and the Zimpost Pages project. N1 and N4 are not needed until the move (section 5). |
| Device storage | Own origin, its own IndexedDB and caches | Shared origin with Zimpost; own names `tales`, `tales.*`, `tales-rel-*`, `tales-media` (2.4). Each recorded line is written to IndexedDB before upload and uploaded as soon as it is recorded, so a link opened in a messaging app's built-in browser (which may clear storage on close) loses at most the line being recorded. |
| Server gate | Own Functions, token check | Zimpost's `functions/_lib/guard.js` cannot be used: it needs the owner's app key and caps bodies at 8 KB. The section gets its own gate `functions/_lib/tales/gate.js`: a token header, hashed (SHA-256) and looked up in R2; audio bodies capped per line (2 MB, `audio/mp4`, `audio/webm`, `audio/ogg` only); JSON bodies capped at 8 KB; no body or token logging (the existing console guard covers `functions/`). |
| Who creates a family | Anyone with the site | Only the owner, during the Zimpost phase: "New family" in Zimpost Settings calls `/api/tales/family` with the app key and shows the family's manage link. This keeps zimpost.com from becoming an open upload host and makes every family a test family the owner chose. |
| Voice recordings | Stored as plain audio in a private R2 bucket | **Encrypted on the phone.** Zimpost's rule is that the server never holds plaintext content. Each story gets a random AES-GCM key made on the parent's phone (Web Crypto, no library). The key rides in the link fragment next to the token (`#p=<token>.<key>`), which never reaches the server. R2 holds only ciphertext, sizes and times. Family-typed story text is encrypted the same way. Public-domain stories are public files and are not encrypted. Opus designs and tests this in NR-4. |
| R2 bucket | One private bucket on the Nightaroo project (N5) | One private bucket, bound to the Zimpost Pages project as `TALES` (changed owner step). Kept as its own bucket, never mixed with Zimpost data, so it can be bound to the new project at the move without a copy. Metadata (token hashes, story lists) lives in the same bucket as small JSON objects; no KV or D1 needed. |
| Private-link sharing | Record link, play link, family key | Same three links, now with the story key: manage link (family token, can delete), record link (record token plus story key, can add lines), play link (play token plus story key, read only). Shared through the phone's own share sheet. A play link can never write or delete. |
| Update delivery | Own worker, own manifest | Same pattern, own worker and manifest under `/tales/` (2.4). On return to the app: `registration.update()` and a no-store fetch of `tales/asset-manifest.json`. No reload while a line is recording or typed story text is unsaved: "Update ready" instead. A new worker waits until every `/tales/` window answers clean. A version line on every screen. `store.js` and `db.js` carry a schema version with additive migrations. Browser test in `scripts/browser/`. |
| Guards | Own `check.py` | Zimpost's `check.py`, extended in NR-2 (scan dirs, the section's manifest, the name guard, the folder-boundary guard). The standalone guards add nothing Zimpost lacks. |

## 4. The provisional name in one constant

- The name lives in exactly one place: `site/tales/js/brand.js`, one line: `export const NAME = "Nightaroo";`
  (the tagline sits beside it as `TAGLINE`).
- Screens and i18n strings never contain the name: strings use `{name}`, filled from `NAME`.
- Two files cannot import JavaScript: `site/tales/manifest.webmanifest` (`name`, `short_name`) and the
  `<title>` and `apple-mobile-web-app-title` of `site/tales/index.html`. `scripts/tales/build_manifest.py`
  stamps them from `NAME` before it hashes the release, so a rename is: edit the one line, run the builder
  (which runs after every shipped change anyway).
- Never derived from the name: the route `/tales/`, the API path `/api/tales/`, the R2 binding `TALES`, the
  IndexedDB and cache names, the localStorage keys, file names. Renaming any of these would break links or
  lose data, so they stay neutral forever.
- **Guard** (`scripts/tales/check_name.py`, run by `scripts/check.py`): it reads `NAME` from `brand.js`, so it
  follows a rename, then searches every tracked text file under `site/` and `functions/` and `scripts/`
  (case-insensitive, also the lowercase slug). The name is allowed in `brand.js` and in the three stamped
  fields (manifest `name` and `short_name`, the `<title>` and `apple-mobile-web-app-title` of
  `site/tales/index.html`), which must equal `NAME`. Anywhere else, or a stamped field that differs, fails. `docs/`, `CLAUDE.md` and the guard's own
  test fixture are exempt. Negative test (`scripts/tales/test_check_name.py`): a planted file with the name
  makes the guard fail; a stamped title that differs makes it fail; the clean tree passes.

## 5. The later move to its own domain, with nothing lost

Starts only after the owner buys the domain (desk N2) and says go. The principle: **the server copy is the
source of truth**, and device copies are moved on purpose before anything forwards.

1. **Server data stays where it is.** The owner creates the new repo and Pages project (N1, N4 return), and
   binds the same `TALES` R2 bucket to it. No copy, so every token hash and every recording stays valid.
   UNCONFIRMED: that one R2 bucket can be bound to two Pages projects in one account; check the Cloudflare
   docs at the start of NR-17.
2. **Code moves as a folder.** `site/tales/*` becomes the new `site/`, `functions/api/tales/` and
   `functions/_lib/tales/` keep their paths, `scripts/tales/` moves too. Relative paths and the unchanged
   `/api/tales/` path mean no code edit beyond the name line if the name changes then.
3. **A "We moved" release on the old address.** A last Zimpost-side release of `/tales/` reaches installed
   copies through the normal update check. On open it (a) uploads every line and draft still waiting on the
   device and waits for the server's confirmation, (b) builds a move link to the new address with the
   device's tokens and story keys in the fragment (never sent to any server), (c) opens it; the new address
   stores them and downloads the offline copies again from R2. A child's device holds only play links and
   copies, so it re-downloads. Old device data is marked moved, never wiped.
4. **Old links keep working forever.** The page at `zimpost.com/tales/` stays as a tiny forwarder that keeps
   the path and fragment (after the move step if the device has data). A `_redirects` rule is added only
   after the owner sets an end date for the move screen. Listed in PLAN section 14.
5. **UNCONFIRMED until proven on the owner's iPhone:** that a fragment survives the forward, and what a
   Home Screen app does when sent to another origin (it may open Safari instead). The move slice proves both
   with an installed copy from the old address and an old play link.
6. Zimpost keeps nothing of the section afterwards except the forwarder and the PLAN entry.

## 6. Privacy: what leaves the phone

The device talks only to our own server (`connect-src 'self'`, owner rule 2026-12-08). No analytics, no
tracking, no outside company called from the phone.

| What | Leaves the phone? | What our server can see |
|---|---|---|
| Public-domain story texts and pictures | Downloaded from our server | Which story file was fetched |
| A relative's recorded lines | Yes, encrypted on the phone first | Ciphertext, its size and time; it cannot hear the voice |
| Family-typed story text (may hold a child's name) | Yes, encrypted on the phone first | Ciphertext and size |
| Word timings | Yes, encrypted with the lines | Nothing readable |
| Link tokens | Sent as a header with each request | Compared with a stored hash; never logged |
| Story keys | Never sent to our server | Nothing |
| Anything about the child | No: no account, no name field, no usage data | Nothing |
| The phone's address on the internet | Seen by Cloudflare with every request | Our Functions do not log it; Cloudflare's own logging is its own terms (legal point G-VOICE) |

Said plainly: whoever holds a link can play or record that story, and the app the family uses to send the
link (WhatsApp, Messages, email) sees the link like any message. Deleting a story removes its audio from R2 at
once and makes every link to it dead. Zimpost production gets a Cloudflare analytics script injected that the
policy blocks (audit S4); the section inherits the same block. `docs/what-leaves-your-phone.md` gets a
Nightaroo part in NR-15.

## 7. Legal gates (owner decisions, no view given here)

Four legal items. Each is a question in the OWNER DESK (`reports/owner-desk-2026-12-08.md`, section
"Nightaroo NR-1"). A slice marked with a gate does not start until the owner's decision on that gate is
recorded in PLAN decisions with its date.

| Gate | Item | Blocks |
|---|---|---|
| G-CHILD | Child data: a children's service under COPPA, the UK Children's Code and GDPR Article 8; the child's age range | Any real child using the player (NR-12, NR-14, NR-16), ideas NR-I6 and NR-I8 |
| G-VOICE | Voice recordings of family members as personal data: storing them (even encrypted) on our server, where Cloudflare keeps them, how long, how deletion works | The recorder, anything that stores or sends a voice, and the retention promise (NR-8 to NR-11, NR-13 to NR-16) |
| G-BOOKS | Book rights: the public-domain basis for shipped tales, translations and pictures; reading shop-bought books aloud | Shipping story content other than our own text (NR-7, NR-13 if not our own text, NR-16), idea NR-I1 |
| G-CONSENT | Consent: who agrees to what (the recording relative, the parent for the child), and how that agreement is recorded | Every slice that lets a family other than the owner record or share (NR-9, NR-11, NR-16) |

## 8. Slices NR-2 onward

Rules for every slice: branch `feat/nr-<n>-<name>` in its own worktree, guards green, done shown on the real
screen at 375 px and desktop (headless Chrome over CDP), recording and install work also on the owner's
iPhone Home Screen and an Android phone, then `/handoff`.

Stacking: slices that change `site/tales/` share the section's version line (`site/tales/asset-manifest.json`)
and are stacked, one after another. Slices that change other shipped files (`site/sw.js`, `site/_headers`,
Zimpost screens) share the Zimpost version line and stack with every in-flight Zimpost slice. Slices that
change only `functions/`, `scripts/` or `docs/` can run beside them.

| Id | Goal | Files | Done when | Model, effort | Needs | Gate | Parallel |
|---|---|---|---|---|---|---|---|
| NR-2 | Section shell with own worker, update delivery, name constant and guards | `site/tales/{index.html,manifest.webmanifest,sw.js,asset-manifest.json,icons/,css/,js/app.js,js/brand.js,js/lib/{store,db,update,i18n,dom}.js,js/i18n/}`; `site/sw.js`, `site/_headers`, `site/asset-manifest.json`; `scripts/check.py`, `scripts/tales/`, `scripts/browser/test_tales_update.py`; 3-line pointer in `CLAUDE.md` | `/tales/` shows the night sky with the name from `NAME` and a version line, in English and Hebrew, at 375 px and desktop; an installed copy gets a new release on return without losing typed text; an open `/tales/` window does not hold back a Zimpost update; the name guard and the folder guard fail on planted files | Sonnet, medium | none | none | yes, now (stacks with in-flight Zimpost slices) |
| NR-3 | Story format, reader and highlight engine, with a test story we write ourselves | `site/tales/js/screens/{library,reader}.js`, `js/lib/{story,timing}.js`, `site/tales/stories/test-1/`, `scripts/test_tales_timing.js` | The test story opens, pages turn by tap and swipe; with made-up line times, words light in order in English and in Hebrew right to left | Sonnet, medium | NR-2 | none | stacked, tales line |
| NR-4 | Encryption and link format | `site/tales/js/lib/{crypto,links}.js`, `scripts/test_tales_crypto.js` | Test vectors pass in `jsc` and Node; a wrong key and a changed byte both fail to open; the key never appears outside the fragment (test) | Opus, high | NR-2 (stacked after NR-3) | none | stacked, tales line |
| NR-5 | Server gate with no voice: owner-only family creation, token hashes, caps | `functions/api/tales/family.js`, `functions/_lib/tales/{gate,tokens,store,caps}.js`, `scripts/test_tales_gate.js` | On a Pages preview: a family is created only with the app key, a bad or missing token gets a bare 401, oversized and wrong-type bodies are refused, R2 holds only hashes; Opus review recorded | Sonnet, medium; Opus review | owner binds `TALES` (desk NR-Q7) | none | yes, now (functions and tests only) |
| NR-6 | Plain-words packet for the legal questions | `docs/tales-legal-packet.md` | The four gates described with what data exists, where it goes, how long, how it is deleted; no advice; linked from the desk | Sonnet, medium | none | none | yes, now (docs only) |
| NR-7 | Three public-domain English tales with pictures | `site/tales/stories/<id>/` with `SOURCES.md` (3 sources per text and picture) | A child turns the pages alone; every item has 3 sources | Sonnet, medium | NR-3 | G-BOOKS | stacked, tales line |
| NR-8 | Recorder on the device, line by line | `site/tales/js/screens/record.js`, `js/lib/{recorder,clips}.js` | Record, listen, re-record any line; kept after a reload and after an update; iPhone Safari and Android Chrome | Sonnet, medium | NR-3 | G-VOICE | stacked, tales line |
| NR-9 | Upload and fetch encrypted lines; delete | `functions/api/tales/{lines,play,delete}.js`, `site/tales/js/lib/api.js` | Each line uploads as soon as it is recorded, encrypted; a play link fetches and opens it; delete removes the audio and kills the links; Opus review recorded | Sonnet, medium; Opus review | NR-4, NR-5, NR-8 | G-VOICE, G-CONSENT | stacked, tales line |
| NR-10 | Highlight playback of a real recording | `site/tales/js/screens/play.js`, `js/lib/timing.js` | Words light in time with the voice, no visible lag at line starts, English and Hebrew, on the iPhone | Sonnet, medium | NR-8 | G-VOICE | stacked, tales line |
| NR-11 | Share flow between two phones | `site/tales/js/screens/share.js`; Zimpost `site/js/screens/settings.js` ("New family", owner only) | Owner makes a family; parent sends a record link; relative records; parent gets the play link; two real phones | Sonnet, medium | NR-9, NR-10 | G-VOICE, G-CONSENT | stacked, tales and Zimpost lines |
| NR-12 | Calm child player, offline | `site/tales/js/screens/play.js`, `site/tales/sw.js` (`tales-media`) | Plays in airplane mode after one play, on the iPhone Home Screen; no extras on screen | Sonnet, medium | NR-10 | G-CHILD | stacked, tales line |
| NR-13 | One Hebrew story | `site/tales/stories/<id>/` (our own text, or 3 sources), `js/i18n/he.json` | Recorded and played with correct right-to-left highlight order | Sonnet, medium | NR-10 | G-VOICE; G-BOOKS if not our own text | stacked, tales line |
| NR-14 | Family-written stories, encrypted, drafts never lost | `site/tales/js/screens/write.js`, `js/lib/{store,db}.js` (migration) | A half-written story survives an update (browser test) and is stored encrypted on the server; Opus review of text handling | Sonnet, medium; Opus review | NR-9 | G-CHILD, G-VOICE | stacked, tales line |
| NR-15 | Privacy page, "delete everything", retention | `site/tales/js/screens/privacy.js`, `functions/api/tales/delete-all.js`, `docs/what-leaves-your-phone.md` | "Delete everything" on a preview empties R2 for that family (checked); the page says plainly what leaves the phone | Sonnet, medium; Opus review | NR-9 | G-VOICE | stacked, tales line |
| NR-16 | Family test kit for 10 to 20 test families | `docs/tales-family-test.md`, `site/tales/js/screens/feedback.js` | First 5 test families using it; the feedback form stores no child data (review) | Sonnet, medium | NR-11, NR-12, NR-15 | G-CHILD, G-VOICE, G-BOOKS, G-CONSENT | stacked, tales line |
| NR-17 | Move to its own domain | new repo; `site/tales/` forwarder and move screen; `site/_redirects`; PLAN section 14 | An installed copy from the old address and an old play link both land on the new address with every recording | Opus, high (check), then Sonnet | domain bought (N2), owner go | none | stacked, tales and Zimpost lines; last |

**Can start now, in parallel:** NR-2, NR-5 (code and unit tests now; the preview check needs the `TALES`
binding) and NR-6. They touch disjoint files: NR-2 is `site/` plus `scripts/check.py`, NR-5 is `functions/`
plus one test file, NR-6 is one doc. NR-2 stacks with any in-flight Zimpost slice that changes shipped files.

**Then, stacked on the section's version line:** NR-3, NR-4, then the gated slices in order once their gate
is recorded: NR-7, NR-8, NR-9, NR-10, NR-11 (also stacks on the Zimpost line), NR-12, NR-13, NR-14, NR-15,
NR-16. NR-17 last.

## 9. Ideas carried over (all in `docs/IDEAS.md`, "Nightaroo")

NR-I1 to NR-I8 are the standalone ideas I1 to I8, with their gates; NR-I9 is new from this design.
