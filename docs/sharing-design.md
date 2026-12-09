# Sharing design (D0, widens PLAN slice 16)

Status: DESIGN ONLY, no code. Written 2026-12-04, revised the same day after an Opus crypto and
protocol review (findings are cited below as H1 to H6, M1 to M10, L1 to L8; section 16 lists what
is closed and what is open). Extends PLAN section 9 (data model, roles, sync, encryption), which
stays the base. Anything here that contradicts section 9 wins for sharing by QR or link; the rest
of section 9 is unchanged. Not legal advice: every legal point is marked `LEGAL` and goes to Omer
Hanegbi or Omri Siri. Facts about outside systems carry no claim of three sources yet: they are
labelled ESTIMATED and listed in section 12 for proof before the slice that needs them.

Revised again 2026-12-09 (ZP-D0-FIX) after a second review that said "not safe to start D1"
(findings F1 to F15, cited below as F1 and so on; section 17 maps each one to the section that
answers it). Second review file: side-session notes `d1-review-2.md`; first review:
`d0-crypto-review.md` (L1 to L8 restated in appendix A).

ESTIMATED means not measured. Every cap, rate limit, size and time chosen in this document is a
design target and is ESTIMATED until the slice that builds it measures it; section 12 lists the
proofs. Where a fact about the repository is stated, it was checked in the code on 2026-12-09.

Naming: "D1" in this document is OUR slice (copy by QR). Cloudflare also sells a database called
D1; this document writes it as "Cloudflare SQL" to avoid the clash.

Owner wishes this answers (owner brief 2026-12-04, section 3): QR or link share, one or several
calendars bundled under a new name, look-only by default, copy or live, full detail or busy-only,
a joint calendar both sides edit, "Make it mine", leave cleanly, a one-time link with a second
check, a friend who scans lands on the shared calendar at once, reminders, no accounts. One
wish is met only in part: after the second review a friend who scans with the phone camera lands
on a page that says "Open Zimpost, tap Receive and scan again" (section 4.3, F1); a friend who
scans from inside Zimpost lands on the shared calendar at once.

## 1. Principles
1. No accounts. Identity is a key pair on the device (PLAN decision 27, owner confirmed as the
   starting point). An optional sign-in later is a separate decision (`LEGAL` item 2).
2. The server stores no plaintext content and never learns names, titles, event text or calendar
   links. This is a statement about what the server stores, not about the code it serves (T17).
3. A share is explicit, per bundle, per person, and shows what it contains before it is made.
4. Private layers (PIN vault) are never in a share unless the sharer ticks them one by one.
5. A calendar link (Google or ICS URL) is a secret and is never shared. Events are shared, the
   link is not (CLAUDE.md, PLAN section 3).
6. Nothing a person typed is silently dropped: conflicts keep a copy (PLAN 9.4).
7. Leaving and revoking are one tap each and say plainly what the other side already saw.
8. Everything that arrives in a share is hostile input until validated (section 5.1, T16).

## 2. Vocabulary (adds to PLAN 9.1)
- **Bundle**: a named set of calendars (or other pieces) chosen by the sharer, with its own name
  and colour. A bundle has a **detail level** (`full` or `busy`) and a **mode** (`copy` or `live`).
- **Share**: a bundle sent to one recipient. A share has an id (`shid`), a direction, and a state:
  `offered`, `active`, `left`, `revoked`, `expired`.
- **Joint calendar**: a calendar piece owned by two or more members, all `edit`. It is a normal
  `doc`/`log` piece in a custom space, not a share.
- **Envelope**: the small encrypted object a QR code or link points to. For a live share it holds
  the projection key. For a copy share it IS the snapshot: the whole bundle encrypted under the
  envelope key and stored on the server until claimed (section 4.4). Its exact format is in
  section 8.3 ("D1 envelope").

## 3. Identity without accounts
- Each device makes two key pairs on first need (not at install: nothing is created for a person
  who never shares): ECDH P-256 for key wrapping and ECDSA P-256 for signing (Web Crypto keeps
  them separate). Both are non-extractable where the browser allows. Both public keys are the
  member's identity inside a space and are pinned together (section 8.2).
- A member also picks a **display name** (length capped, section 5.1) shown only to people they
  share with, always beside the fingerprint. It is encrypted inside the share, never sent in clear.
- A server token is a random 256-bit value made on the device. The server stores only a hash of
  it. It proves "same device as before"; it is not a person's identity. It has a lifetime cap
  (90 days, ESTIMATED) and is rotated at every key rotation (L4). The token is a D2 item: D1 has
  no device token (section 4.4 says which credential each D1 route uses).
- **Recovery (resolves M3; D2 blocker items from F12).** A non-extractable key cannot be rebuilt
  from any code, so recovery does not try. The owner holds a recovery secret R (128 bits from
  `getRandomValues`, written down, never stored by us). R is high-entropy, so it is used directly
  as HKDF input with no password KDF; the recovery wrapping key is
  `HKDF(R, salt = empty, info = "zimpost/v1/recovery")`. Each owner piece key is also stored
  wrapped under that key, on the server next to the piece's other wraps (so a new device can fetch
  them), as AES-GCM with AAD = canonical encoding (section 8.3) of (`"zimpost/v1/recovery"`,
  `pid`, `epoch`). R is shown once as 26 base32 characters in groups of four, and the owner must
  type it back in full before it is accepted (a mistake found only at recovery time cannot be
  fixed). On a new device the identity key pairs are simply regenerated and the owner re-wraps
  their pieces from R. Projection keys for live shares are the only keys made extractable (the
  sharer must wrap them); this is stated under T9.
- **A changed key is a security event (F11, D2 blocker).** There is no server key list. When a
  member's device is lost, the sharer re-offers the share by a new QR (a new pairing, section 8.2).
  Any other member sees "Their key changed" with the old and new fingerprints side by side and
  must accept it; a key change is never accepted silently (a server could otherwise claim "I lost
  my phone").
- Plain words for the owner: "Your phone holds your key. Nobody has a password. If you lose the
  phone and the recovery code, shared items are re-sent by the person who shared them."

## 4. Ways to receive a share
All three produce the same envelope. They differ only in how the envelope key reaches the other
phone.

### 4.1 Round QR, in person (the default)
- The sharer taps Share, picks the bundle, detail, mode, then a code appears. It is a round QR
  (`qr-code-styling`, MIT, to verify, section 12).
- The link is `https://zimpost.com/s/#1q.<token>.<key>`. Token and key are BOTH in the fragment,
  never in the path (M5): a path appears in edge logs, analytics and link-preview fetches, and a
  prefetching bot could burn the share first. A fragment is not sent to the server by a browser.
  The path ends in `/` so the static page is served without a redirect (a redirect that drops the
  fragment is ESTIMATED not to happen, but is avoided rather than relied on).
- **Link format (F4).** The fragment is `<version><flow>.<token>.<secret>[.<salt>]`, fields in
  base64url without padding:
  - `1` is the format version. A client refuses an unknown version, and refuses a version lower
    than the highest it has accepted before (no downgrade).
  - `q` is the flow "copy by in-person QR" (this section). `c` is "link plus second code"
    (section 4.2, D1b, carries the extra `salt` field). A client refuses an unknown flow letter
    and refuses a server reply whose authenticated flow differs from the letter (section 8.3).
  - `token`: 128 bits from `getRandomValues`, independent of the key (never derived from it). The
    server sees only `SHA-256(token)`, which is the lookup key (section 4.4).
  - `secret`: for `q`, the 256-bit AES-GCM envelope key itself.
  - Length for `q`: about 70 characters of fragment; a QR holds far more (ESTIMATED, about 2.9 KB
    binary at the largest size).
- Nothing is claimed on page load. The claim is a POST with the token in the body, sent only
  after an explicit tap, and only by the installed app's Receive screen (section 4.3); the `/s/`
  page sends no request at all (F1).
- The `/s/` page removes the fragment from the address bar with `history.replaceState` straight
  after reading it. This **reduces** exposure in history and tab sync; it does not remove it: the
  browser records the address, fragment included, before page script runs, and session restore,
  iCloud tabs and the camera's own history may keep it (F8, M8). The 15 minute expiry and single
  use are the real bound.
- The sharer's in-person screen has no "copy link" or "share link" action in D1 (F8): the
  one-factor 15 minute secret must not travel through chat services, which would defeat the
  "possession of the screen" argument below. Sending from afar is section 4.2 only.
- Expiry: 15 minutes for the in-person code, single use.
- Why reasonably safe: the code is on the sharer's screen, so possession is the proof. The risk is
  a photograph of the screen. The 15 minute limit and single use bound it. The sharer's screen
  shows "Used by N phones", which is reported BY THE SERVER and may lag (section 4.4).

### 4.2 Link plus a second code, from afar
This flow must not be built until the strongly consistent counter of section 4.4 exists (H1, H6).
- The link carries a random token and a random **link secret** in the fragment. The sharer also
  gets a **second code**, sent by a different app or a call (the UI says so, L2: the chat that
  carried the link is not a second channel).
- **The code has at least 60 bits of entropy**: six random words from a vendored 1024-word list,
  or 12 Crockford base32 characters. The six-digit option is removed. Codes are generated with
  rejection sampling, never modulo (M10).
- Link format: `#1c.<token>.<secret>.<salt>` (section 4.1). The link secret is 256 bits and the
  salt 128 bits, both from `getRandomValues` on the sharer's device, new for every share. The salt
  is not secret; it travels in the fragment so that the server cannot influence derivation (F10).
- Derivation on the device (F10, D1b blocker):
  1. `K_code = PBKDF2-SHA-256(code, salt, iterations)`. The iteration count is **fixed by the
     format version**, never sent by the server: version `1` means 600,000 iterations, or the
     measured value written into version 1 before D1b ships (section 12). A server cannot lower it
     (downgrade) or raise it (freeze the phone). A different count needs a new version number.
  2. `proof = HKDF(K_code, salt = empty, "zimpost/v1/proof")` is sent to the server.
     `K_key = HKDF(K_code, salt = empty, "zimpost/v1/envelope-key-material")` never leaves the
     device. An empty HKDF salt is acceptable here because the input is already a KDF output.
  3. The envelope key is `HKDF(IKM = canonical(link secret, K_key), salt = empty,
     "zimpost/v1/envelope")`, with the canonical length-prefixed encoding of section 8.3.
- The server stores only SHA-256(proof) and the envelope ciphertext, never `K_code` or `K_key`. It
  releases the ciphertext only to a request carrying a proof that matches, counts failures per
  token in the strongly consistent record (section 4.4) and burns the token after 5. The proof
  travels only in a POST body over TLS and is never logged: anyone who sees it can replay it.
- Honest residual (H1, replaces the earlier "no offline guessing" claim): the gating protects only
  while the server is honest and the ciphertext does not leak. Someone who can read the server
  store can recover the code offline from the stored SHA-256(proof) **without the link**; holding
  the link then completes the compromise (T2, T3). The cost: at 60 bits and 600,000 iterations,
  with an ESTIMATED rate of about 10,000 guesses per second per current GPU, searching the whole
  space takes millions of GPU-years. The earlier text ("days for a well funded attacker") was too
  pessimistic; section 12 recomputes the figure from a measured rate before D1b. A PAKE (SPAKE2 or
  OPAQUE, vendored) would remove the offline oracle; it is a later upgrade, not required at
  60 bits (open decision D-S2). A memory-hard KDF by WebAssembly is not used: it needs
  `wasm-unsafe-eval` in the CSP.
- Denial of service is accepted: anyone holding the link can burn the share with 5 bad tries. The
  sharer re-issues. The UI says so.
- Expiry: 24 hours, single use.

### 4.3 What the person who scans sees
- **The installed app is where a share lands (H3).** On iOS the camera opens a link in Safari, not
  in the Home Screen app, and the two have separate storage (ESTIMATED, to prove on an iPhone,
  section 12). A Join made in Safari would create keys the installed app cannot see, and Safari
  storage can be evicted. So the Safari page never joins.
- **The `/s/` page never claims and never decrypts (F1, F6; Option A of the second review).** It
  makes no network request at all (its CSP has `connect-src 'none'`, section 4.5), so opening it,
  reloading it or a link-preview robot fetching it can never use up the share. It checks only
  that the fragment has the right shape, then says "Open Zimpost on your Home Screen, tap Receive
  and scan the code again", plus "Install Zimpost" for a person who has no app yet. It shows no
  event, no bundle name and no sender name, because it has none.
- The `/s/` page is a separate static page (`site/s/index.html` and one small script of its own).
  It loads no app module, opens no IndexedDB store and touches no key, so untrusted content never
  runs in a page that shares storage with keys (F6). The service worker never answers `/s/`
  (section 4.5), so a stale or broken release cannot serve an old `/s/` script.
- **Receive in the app (primary path): scan again.** D1 includes an in-app Receive screen that
  scans the sharer's screen through the camera. The sharer's code is still on screen for up to
  15 minutes, so the handoff is a second scan, and the key never touches the clipboard.
  - Decoder: `BarcodeDetector` where the browser has it, otherwise a vendored **pure JavaScript**
    decoder (F9). A WebAssembly decoder is not allowed: it would need `wasm-unsafe-eval`, which the
    CSP does not have and must not gain.
  - The camera needs `Permissions-Policy: camera=(self)`; today `site/_headers` sends
    `camera=()` for every page, which blocks it (section 4.5).
  - The camera starts only after a tap, and the video stream is stopped (`track.stop()`) after the
    first successful decode, on Cancel, and when the page is hidden.
  - If camera permission is refused, Receive still works by paste (below).
- **Fallback: paste.** The `/s/` page offers "Copy link instead" as a second, smaller button, and
  Receive accepts a pasted link. The copied link is a bearer secret on the system clipboard, which
  other devices (universal clipboard) and other apps (after a paste prompt) can read: this is a
  stated residual (T1, T24). The Receive field is cleared at once after the link is read, success
  or failure, and the app never writes the link back to the clipboard.
- Nothing is stored and nothing is claimed until the person taps Receive inside the installed app.
  The earlier "read-only preview decrypted in memory" is removed: a person with no Zimpost sees
  only the install prompt.
- `LEGAL` item 1: strangers using the page, terms, privacy notice, age limits.

### 4.4 Claim protocol and the D1 object (resolves H6, M8, F2, F3)
- **The D1 object.** A copy share is one ciphertext: the bundle snapshot encrypted under the
  envelope key (format in section 8.3), stored until claimed and then deleted, not just marked.
  Routes serving it send `Cache-Control: no-store` (PLAN edge-caches public feeds; these routes
  are exempt, L7; section 4.5 names the files).
- **Where the state lives: one rule (F2).** Claim state, the attempt counter and the ciphertext
  live only in a strongly consistent store, in one of two forms:
  - a Durable Object per share, named from `SHA-256(token)`: one writer per share, so a double
    claim is impossible by construction; or
  - a Cloudflare SQL row changed by ONE atomic statement on the primary, for example
    `UPDATE shares SET state='claimed', nonce_h=?, claimed_at=? WHERE th=? AND state='offered'
    AND exp > ? RETURNING iv, ct, flow, exp`. Any read that decides a state change goes to the
    primary, never to a read replica.

  KV is never used for D1 claim state, the counter or the ciphertext. Whether either form is
  available on the owner's plan is ESTIMATED until the section 12 proof. If neither is available,
  D1 does not start. Shipping D1 on KV only, with a stated double-claim window, would be an owner
  decision, written as open decision D-S10 (section 14) with no default; an implementer may not
  choose it. Sections 12, 15 and T14 say the same.
- **Who may do what (F3).**
  - Create, status and cancel are sharer actions. They need the `x-app-key` header checked by
    `functions/_lib/guard.js` (the owner's existing key, typed on the owner's phones, held only as
    a Cloudflare Pages secret, never in a file). Status and cancel also need the per-share
    **sharer secret** `sc` (128 bits, made at create, kept on the sharer's device; the server
    stores only `SHA-256(sc)`), so one share's controls do not open another's.
  - Claim and confirm are receiver actions. The receiver is a friend whose own Zimpost install has
    no app key, so these two routes do NOT use the app key; they are gated by the token hash and
    the claim nonce, the body caps and the rate limits below.
  - The app key is one shared secret. If it leaks, anyone can create shares, so the global caps
    below bound storage whatever happens to the key.
- **Endpoints.** One function file, `functions/api/share.js`, five routes, all `POST`, all
  `Content-Type: application/json` only (anything else gets 415, and a cross-site POST of that
  type needs a CORS preflight, which the function never approves). Secrets travel only in the
  body, never in a URL or a header other than `x-app-key`. Bodies are never logged.

  | Route | Body | Answer | Credential |
  |---|---|---|---|
  | `/api/share/create` | `{th, sch, flow, exp, iv, ct, ph?}` (`th` = SHA-256(token), `sch` = SHA-256(sc), `ph` = SHA-256(proof), D1b only) | `{ok}` | app key |
  | `/api/share/claim` | `{token, nonce, proof?}` | `{v, flow, exp, iv, ct}` or `{error: "unavailable"}` | token and nonce |
  | `/api/share/confirm` | `{token, nonce}` | `{ok}` | token and the winning nonce |
  | `/api/share/status` | `{th, sc}` | `{state, claims}` ("Used by N phones") | app key and `sc` |
  | `/api/share/cancel` | `{th, sc}` | `{ok}` | app key and `sc` |

  Expiry is chosen by the sharer's app (15 minutes for `q`, 24 hours for `c`) and the server
  refuses any `exp` more than 15 minutes (`q`) or 24 hours (`c`) ahead of its own clock.
- **States and transitions.**

  | State | Ciphertext held | Claim with a new nonce | Claim with the winning nonce | Confirm | Cancel |
  |---|---|---|---|---|---|
  | `offered` | yes | becomes `claimed`, returns it | (not possible) | unavailable | becomes `cancelled` |
  | `claimed` | yes, for 10 min after the claim | unavailable | returns it again (a reload or crash) | becomes `received` | becomes `cancelled` |
  | `received` | deleted at once | unavailable | unavailable | `{ok}` again (idempotent) | `{ok}`, no change |
  | `lapsed` (claimed, no confirm within 10 min) | deleted | unavailable | unavailable | unavailable | `{ok}`, no change |
  | `expired` (`offered` past `exp`) | deleted | unavailable | unavailable | unavailable | `{ok}`, no change |
  | `cancelled` | deleted at once | unavailable | unavailable | unavailable | `{ok}` |

  The state record without ciphertext (state, counts, times) is kept for 24 hours after it ends so
  the sharer sees "Used by 1 phone" or "Not opened", then deleted (LEGAL, section 13).
- **The claim nonce.** 128 bits from `getRandomValues`, made by the receiver and written to
  IndexedDB BEFORE the claim is sent, so a reload or a crash can resume with the same nonce. The
  server stores only `SHA-256(nonce)`.
- **When confirm is sent.** Only after the snapshot is stored on the device: the IndexedDB
  transaction has completed and a read-back matches. If the app dies between fetch and store,
  the same nonce fetches again within 10 minutes. After that the share has lapsed; the sharer's
  status shows "Opened, not saved" and the sharer re-offers. The UI says so on both sides.
- **Sharer cancel.** Cancel on the sharer's screen deletes the ciphertext at once in any state
  that still holds it (F15).
- **Unknown versus used.** An unknown token, a used, lapsed, expired or cancelled share, and a
  wrong nonce all get the same answer: HTTP 404 with `{error: "unavailable"}`. The server always
  hashes the token and does one store read, so the work done does not depend on whether the token
  exists (no existence oracle; equal timing is ESTIMATED, tested in section 12).
- **Size limits (ESTIMATED design targets, checked by unit tests).** Ciphertext at most 256 KB.
  The create body at most 300 KB (guard.js gains a per-route `maxBody`; every other share route
  keeps 1 KB). The receiver checks the ciphertext length BEFORE decrypting and the plaintext length
  (at most 256 KB) BEFORE parsing. D1 uses no compression (so there is no decompression bomb).
  Content caps are in section 5.1.
- **Storage caps, whatever the credential (ESTIMATED design targets).** At most 50 live shares
  (state record or ciphertext) and 10 MB of ciphertext in total; at most 30 creates per day.
  Above a cap, create answers 429 "Too many open shares" and stores nothing.
- **Rate limits (ESTIMATED design targets).** Claim: 30 per 10 minutes per network address,
  enforced by a Cloudflare rate-limiting rule on `/api/share/claim` (the free plan's allowance is
  ESTIMATED, section 12), plus 20 claim calls per token in its lifetime, counted in the strongly
  consistent record, after which the share is burnt. Status: 60 per hour per share. Create: the
  daily cap above.
- **Expiry is enforced, not just ignored.** Every request checks `exp` and the claim window on the
  server clock and treats a passed one as ended. Deletion of the ciphertext at its deadline is
  done by a Durable Object alarm (first form) or, for Cloudflare SQL, by a sweep on every share
  request plus a scheduled cleanup; Pages Functions have no schedule of their own (ESTIMATED), so
  the SQL form needs a small scheduled Worker. Target: no ciphertext survives more than one hour
  past its deadline (ESTIMATED; section 12 proves it). This is the answer owed to the legal
  question on how long an unopened envelope may be kept (section 13).
- "Used by N phones" is what the server reports; the UI does not call it proof.

### 4.5 Headers, caching and the service worker for share routes (F7)
Checked in the code on 2026-12-09:
- `site/_headers` sends one site-wide `/*` policy: `default-src 'self'; script-src 'self';
  style-src 'self'; connect-src 'self'; frame-ancestors 'none'` and more, with no
  `wasm-unsafe-eval`. So the app root DOES have a strict CSP now (the second review predates it).
- The same `/*` block sends `Permissions-Policy: camera=()`, which blocks the camera for every
  page, including the planned Receive screen (finding N1, section 17).
- `Referrer-Policy: no-referrer` exists only for `/oauth/*`, `/checkup/*` and `/tales/*`.
  `Cache-Control: no-store` exists only for `/oauth/*` and the asset manifests. No `/s/` rule
  exists.
- Cloudflare's Pages documentation says `_headers` rules are not applied to responses produced by
  Pages Functions; headers for those must be set in the function's own response. ESTIMATED: one
  source, re-checked on a preview deploy before D1 (section 12, finding N2). `guard.js` already sends `no-store` and `nosniff` on its answers.

Required before D1 ships:
1. A `_headers` block for the static page (a browser enforces this policy and the `/*` policy
   together, so the stricter rule wins):

   ```text
   /s/*
     Cache-Control: no-store
     Referrer-Policy: no-referrer
     X-Content-Type-Options: nosniff
     Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'
   ```
2. Every `/api/share/*` answer sets `Cache-Control: no-store`, `Referrer-Policy: no-referrer`,
   `X-Content-Type-Options: nosniff` and `Content-Type: application/json` in the function code,
   through one helper in `guard.js` (the existing `json()` gains `Referrer-Policy`).
3. The app's `/*` block changes `camera=()` to `camera=(self)` so that the Receive screen can scan.
   The `/s/` page never asks for the camera.
4. `site/sw.js` returns early for `/s/` (as it does for `/oauth/` today), so the worker never
   answers or caches that page. The worker already ignores every non-GET request, so no
   `/api/share/*` answer is ever cached; this stays a rule and a test.
5. The receiver never stores the claim answer anywhere but the decrypted, validated snapshot.
6. A new guard in `scripts/check.py` fails if the `/s/*` block or any of its four headers is
   missing, if `/*` still says `camera=()` once the Receive screen exists, or if
   `functions/api/share.js` answers without the shared helper.
7. Outbound links in received content are the reason `no-referrer` matters; the fragment itself is
   never sent in a `Referer` header by a browser.

## 5. What a bundle contains and how the receiver sees it
- The sharer ticks one, some or all calendars and names the bundle ("Family week", "Trip to
  Hanoi"). Each calendar keeps its colour unless the sharer overrides it.
- **Look-only** is the default. The receiver may rename the bundle, recolour it, hide it, and
  turn each calendar on or off with its tick box in their Layers panel. They may not edit the
  sender's events. **Look-only is enforced by the server access list, and by writer signatures
  only if they ship (D-S7, section 8.4).** It is not enforced by key use: a symmetric key holder
  can always make valid ciphertext (M4).
- On the receiver's screen the bundle merges into their own calendar as a layer with its own
  tick box (B3 Layers), marked with a small share badge so it is never mistaken for their own.
- **Make it mine**: copies the events into a new calendar the receiver owns, detaches it from the
  share and stops updates. It does not change what the sharer sees. The sharer is not notified
  that a copy was made (a copy cannot be undone; stated in the share sheet beforehand).
- **Leave**: one tap on the receiver's side removes the layer. In D1 (copy shares) this deletes
  the layer and every event stored under that share's `shid` namespace (section 5.1); no envelope
  is kept after a claim, so there is nothing else to delete, and the sharer is NOT told: a copy
  share has no connection back to the sharer after the claim (F15). In D2 (live shares) Leave also
  deletes the local projection key, and the server marks the grant `left`, which the sharer sees.
  Anything already seen stays seen.

### 5.1 Hostile content rules (resolves H4, F5)
A sender controls every byte of the bundle: event titles, places, notes, colours, ids, dates, the
bundle name and the display name. They render in the origin that holds the keys. Rules, applied
in this order before any render or store, and again on every sync pull in D2:

1. **Order of checks.** Ciphertext length (section 4.4), decrypt, plaintext length, `JSON.parse`,
   schema validation, then store. A failure at any step stores nothing and shows "This share
   could not be opened". Reject, never truncate silently.
2. **Schema by allowlist (prototype pollution).** The validator builds NEW plain objects and copies
   only the known fields below, each checked for type. An unknown key, or any key named
   `__proto__`, `constructor` or `prototype` at any depth, rejects the whole bundle. Nesting depth
   at most 4. The parsed object is never spread, merged or passed to `Object.assign` into app data.
3. **Ids belong to the receiver (id collision).** Everything received is stored under ids the
   receiver's device generates, inside a namespace keyed by the share id `shid`. Sender-supplied
   `pid`, `sid` and `level` are rejected if present (they are not in the schema). Sender event and
   calendar ids are opaque strings of at most 64 characters from `[A-Za-z0-9_-]`, used only to link
   items inside the same bundle, and never compared with or written over the receiver's own ids.
   Received records carry the fixed `sid`, `level` and a `from: shid` marker set by the receiver,
   so they can never pass as an own private piece.
4. **Rendering (the existing `innerHTML` paths).** Received data reaches the page only through
   `textContent`, `createElement` and attribute setters with fixed names. The calendar views today
   build HTML strings for `innerHTML` (checked 2026-12-09: 77 `innerHTML` sites under `site/js`,
   among them `site/js/widgets/calendar.js` lines 74 and 372, `site/js/widgets/mycal.js` lines 39
   and 135, `site/js/lib/cal-form.js` line 29), protected by `esc()` in `site/js/lib/dom.js`. They
   were written for the owner's own data. Before D1 merges any received layer into these views,
   every path that a received field can reach (title, place, notes, bundle name, sender display
   name, colour, share badge) is converted to `createElement` and `textContent`, and a DOM test
   renders the hostile fixtures (section 12) through the real calendar views and asserts that no
   element, attribute or script was created from them. Until that test passes, received bundles
   show only in a separate list view built with `textContent`, not merged into the calendar.
   Trusted Types (`require-trusted-types-for 'script'` in the CSP) is the later backstop, once all
   77 sites are converted; adding it today would break them.
5. **Colour.** Accepted only as `^#[0-9a-fA-F]{6}$` or a palette index 0 to 15; anything else
   falls back to the receiver's default colour. It is applied through a class or through `applyCss`
   (`data-css` and the CSSOM, `site/js/lib/dom.js`), never through a `style` attribute or a string
   template. `style-src` is never relaxed for it.
6. **Dates and recurrence.** D1 carries no recurrence rule at all: the sharer's device expands
   repeating events into plain instances from 7 days back to 365 days ahead, at most 2,000
   instances, before encryption (the same rule for `full` and `busy`). Dates are ISO 8601 strings
   parsed strictly, years 2000 to 2100, end not before start, all-day events as dates only.
7. **No alarms cross.** Alarms and reminders are not in the schema. A receiver may turn reminders
   on per received layer; they are off by default, their text is the receiver's own fixed wording
   plus the event title after the rules in item 8, and they show the share badge (T23).
8. **Text.** NFC normalisation, then strip Unicode Cc (except line feed in notes), Cf (including
   the bidirectional controls U+202A to U+202E and U+2066 to U+2069, zero-width characters and
   U+FEFF), and tag characters U+E0000 to U+E007F; at most 3 combining marks in a row. The display
   name and bundle name additionally must not mix scripts (for example Latin with Cyrillic or
   Greek) and are always shown next to the fingerprint (T12).
9. **Links.** Strip as in item 8, then parse with `new URL()`; only `http:` and `https:` protocols
   pass. Shown as plain text first; a tap opens it with `target="_blank"` and
   `rel="noopener noreferrer"` set by code, never from the bundle.
10. **Caps (ESTIMATED design values, asserted by the unit test).**

    | Field | Cap |
    |---|---|
    | Event title | 200 characters |
    | Place | 200 characters |
    | Notes | 2,000 characters |
    | Bundle name | 60 characters |
    | Sender display name | 40 characters |
    | Events per bundle | 2,000 |
    | Calendars per bundle | 20 |
    | Attendees per event (`full` only, see section 13) | 50 |
    | Nesting depth | 4 |
    | Ciphertext and plaintext | 256 KB each (section 4.4) |

11. The pre-accept screen shows sender text only in a visibly quoted box, never next to trust
    cues.

## 6. Detail level
- `full`: title, time, place, notes, attendees.
- `busy` (resolves M6) is built as a NEW object from an allowlist, never by deleting fields from
  the source (a blacklist leaks any field a later schema adds): start and end (UTC instants or
  all-day dates), the word "Busy", and an opaque id (below). Nothing else crosses: no UID
  (imported UIDs can carry the owner's email or domain), no timezone id (reveals location), no
  recurrence rule (instances are expanded as plain events, 7 days back to 365 days ahead, at most
  2,000, section 5.1), no attendee, organiser, conference link, alarm, colour or `updated` time.
  Events the owner marked "free" (transparent) are skipped, not shown as Busy.
- **Opaque ids (F12).** A D1 copy uses a fresh random id per event (nothing links two copies). A
  D2 live share needs stable ids across updates, so it uses
  `HMAC-SHA-256(K_busy, source id)` with `K_busy = HKDF(projection key, salt = empty,
  info = "zimpost/v1/busy-id")`: the AES-GCM projection key is never used directly as an HMAC key.
- **Padding (F12).** Before encryption the plaintext is a 4-byte big-endian length, then the JSON,
  then zero bytes up to the next power of two, at least 1 KB. The padding is inside the
  authenticated plaintext and the receiver checks the length field. So ciphertext size reveals
  only the power-of-two bucket.
- The allowlist is built on the sharer's device BEFORE encryption, so the server and receiver never
  hold the omitted fields. A unit test feeds every known field and asserts the exact output keys.
- Switching a live share from `full` to `busy` makes a new projection piece with a new key
  (section 8.1) and ends the old one. The old copy is **stopped, not recalled**: whoever already
  fetched it keeps it, and deletes on the server may propagate slowly (ESTIMATED), so these routes
  also send `no-store`.
- Private calendars and PIN-vault layers are excluded by default. The sharer ticks one by one;
  the sheet says "This calendar is private" beside each. A calendar with `private` events inside
  a ticked calendar still shows those events as `busy` only, whatever the level.
- Birthdays and holidays pulled from public sources are not shared (the receiver has them).

## 7. Copy versus live
| | One-time copy | Live share |
|---|---|---|
| What moves | A snapshot, once | The bundle, kept current |
| Server holds | The snapshot ciphertext until the claim is confirmed, then it is deleted (4.4) | One encrypted blob per projection until the share ends |
| Receiver gets | A normal layer, detached from the start | A layer that updates on return to the app |
| Needs sync engine | No (D1) | Yes (D2, PLAN slices 17 to 19) |
| Sharer can revoke | Not after delivery | Yes (rotates keys, section 8) |
| Default | Offered first | Chosen explicitly |

The sharer picks each time. D1 ships copy only, so it needs no sync engine, but it is NOT free of
server state: the snapshot must be stored until claimed, the token spent and the attempt counter
kept (section 4.4). D1 therefore needs the owner's storage binding (section 15); PLAN section 13
places that step at D1.

## 8. Keys and revocation (extends PLAN 9.5)
### 8.1 Projection pieces
The owner's own calendar piece and its key are never wrapped for anyone else. A bundle at a
given detail level is its own **projection piece** with its own AES-GCM key, built on the
sharer's device from the source calendars (allowlisted to `busy` before encryption when chosen,
section 6). The projection key is what a recipient receives. A busy-only recipient cannot read
the full calendar, and revoking a recipient rotates only that projection's key, never the owner's
sync key. Open decision D-S8 (M7): one projection per (bundle, level) shared by its recipients
(fewer KV writes; revoking one rotates for the rest) versus one per recipient (more writes, no
rotation side effects). The write budget is computed in D2 planning before choosing; free-tier
write limits are ESTIMATED (about 1,000 writes a day, one per second per key).

### 8.2 Pairing: binding the recipient's keys to the envelope (resolves H2)
A server that lists public keys can substitute its own and receive every future projection key.
So the recipient key is bound to the envelope, not looked up:
- The gated envelope contains a random pairing secret P and the sharer's two public keys. The
  server never holds P.
- At Receive, the recipient sends its two public keys plus
  `HMAC-SHA-256(P, canonical("zimpost/v1/pair", shid, ECDH public key, ECDSA public key))`, with
  the canonical encoding of section 8.3 (length-prefixed, so no two inputs encode alike). The
  sharer's device verifies the HMAC before wrapping anything for those keys.
- **The sharer approves the recipient (F11).** A valid HMAC proves only that the claimer held the
  envelope, and a photographed QR (T1) gives that too. So for live shares and joint calendars the
  sharer's device never wraps automatically: it shows "Mia wants to join Family week" with the
  recipient's 64-bit word-group fingerprint, and wraps only after the sharer taps Accept. An
  unanswered request expires with the share. Copy shares (D1) wrap nothing, so this is a D2 rule.
- The recipient pins the sharer's public keys from the envelope (trust on first use) and uses them
  for every later unwrap and signature check. A changed key is handled as section 3 says: a
  visible security event, never a silent accept.
- The fingerprint shown for T12 is at least 64 bits as word groups, never "short". It is
  non-skippable for live shares and joint calendars; for a copy share it is shown but skippable.

### 8.3 Delivery, wraps and blobs
- **Canonical encoding (F4, F11).** Every AAD, HMAC input and HKDF `info` built from more than one
  field uses one encoding: for each field in a fixed order, a 4-byte big-endian length, then its
  bytes (UTF-8 for text, raw bytes for hashes and keys, the decimal string for numbers). The first
  field is always the purpose label. One shared function builds it and has its own test vectors.
- **D1 envelope (F4).** Stored on the server as `{v, iv, ct}` with:
  - `v` = 1. The receiver rejects any other value.
  - `iv`: 96 bits, fresh from `getRandomValues` for this envelope.
  - `ct` = AES-GCM-256 with a 128-bit tag, under the envelope key (section 4.1 for `q`, 4.2 for
    `c`), of the padded plaintext (section 6). The plaintext JSON holds `flow`, `mode` (copy),
    `detail` (`full` or `busy`), `exp`, `created`, the sender display name and the snapshot. For
    D2 it also holds the pairing secret P and the sharer's public keys (8.2).
  - AAD = `canonical("zimpost/v1/envelope-aad", v, flow, SHA-256(token), exp)`.
  - The receiver takes `v` and `flow` from the link, not from the server; decrypt fails if the
    server returns an envelope made for another version, flow, token or expiry, and the receiver
    also checks that the decrypted `flow` and `exp` equal the link's and the server's. So neither a
    server nor a swapped envelope can downgrade the format or move a QR envelope into the link flow.
- **IV limit (F12).** Random 96-bit IVs are safe up to 2^32 encryptions per key (NIST SP 800-38D).
  Every key is rotated well before that: an envelope key encrypts once; a projection or joint
  calendar key is rotated at 2^30 encryptions or on any revoke, whichever is first.
- **First delivery**: the envelope carries the projection key directly, so a new friend needs no
  prior key pair and the sharer's phone need not come back online. The recipient's public keys
  (paired as above) are used only for later rotations.
- **Rotation wraps** (M10): ECDH between the two devices, then HKDF whose salt and info include
  both public keys, `pid`, `epoch` and the label `zimpost/v1/wrap`, then AES-GCM wrapping with
  AAD (preferred to AES-KW, which has no AAD and a fixed IV; AES-KW is acceptable only if the info
  binds the context). Static to static ECDH has no forward secrecy; this is stated, not hidden.
- **Blobs** (M1): the wire form `{v, rev, iv, ct, by, at}` gains `epoch` (key generation). Every
  encryption uses a fresh random 96-bit IV from `getRandomValues`, never derived or counter based
  across devices. AAD is a canonical encoding of (v, `hid` or `shid`, `pid`, projection id,
  `epoch`, `rev`, `by`), so blobs cannot be swapped between pieces and `by`, `rev` and the epoch
  are authenticated. Readers reject a lower epoch. Rollback by an active server stays residual
  (T20); a signed head (rev plus hash) mitigates it if signatures ship.
- **Label table** (every derivation, MAC and AAD, so nothing is reused across purposes). Each is
  written in full with the prefix `zimpost/v1/` and no other version suffix (F12):

  | Label | Used for | Section |
  |---|---|---|
  | `zimpost/v1/proof` | second-code proof | 4.2 |
  | `zimpost/v1/envelope-key-material` | `K_key` from the second code | 4.2 |
  | `zimpost/v1/envelope` | envelope key for the `c` flow (in `q` the link secret is the key) | 4.2 |
  | `zimpost/v1/envelope-aad` | D1 envelope AAD | 8.3 |
  | `zimpost/v1/wrap` | rotation wraps | 8.3 |
  | `zimpost/v1/pair` | pairing HMAC | 8.2 |
  | `zimpost/v1/recovery` | recovery wrapping key and its AAD | 3 |
  | `zimpost/v1/busy-id` | `K_busy` for opaque ids | 6 |

  HKDF uses an empty salt wherever its input is already a uniformly random secret of at least
  128 bits (the link secret, `K_code`, R, the projection key); this is stated, not an accident.

### 8.4 Look-only and writer signatures (resolves M2, M4)
- AES-GCM is symmetric, so holding a key lets anyone forge ciphertext, including `by`. This departs
  from PLAN 9.3, which wants server and crypto layers both. Look-only is therefore a SERVER rule
  until signatures ship.
- Open decision D-S7: ship per-writer ECDSA signatures in D2 (recommended), or accept server-only
  enforcement. D1 copy shares need no signature: the receiver gets a detached snapshot and has no
  write path.
- If signatures ship, they are only meaningful when the writer list is owner-signed: a server
  could otherwise add its own key to the list. The owner signs a versioned **grant manifest**
  (epoch, members, levels, signing keys). Readers verify it with the pinned owner key and reject a
  lower manifest version. Blob signatures cover (`pid`, `epoch`, `rev`, `iv`, `ct`, `by`, `at`).
- Honest limit: a read key holder can always read and copy what they received.

### 8.5 Revoke, downgrade, joint calendar, metadata
- **Revoke**: remove the grant, rotate the projection key, re-encrypt, re-wrap for the remaining
  members, delete the member's token. The UI says: "They keep what they already saw." The
  server access list change is what stops a revoked member's writes; the rotation is what stops
  their reads. Between the two there is a window (F15): a revoked device that has not yet seen the
  new epoch may still upload at the old epoch until the server ACL change is live. Readers reject
  any blob below the current epoch, so such a write is never shown; the window is stated, not
  hidden.
- **Level downgrade** (`full` to `busy`): new projection piece, new key, old one stopped.
- **Joint calendar** (resolves M9 in the document; the rule itself is open decision D-S9): a
  custom space with the members at `edit`. The calendar is a `log` piece (append-only events with
  ids and tombstones, PLAN 9.4) so two phones adding events at once merge without conflict. Edits
  to the same event are last-write-wins by `rev` with a visible conflict copy. Recommended
  membership rule: adding a member needs a signature from every current member; any member may
  leave alone at any time; removing another member needs all remaining members. Every membership
  change appears in the calendar as a visible event. The calendar stays with whoever remains, who
  keeps a full copy; the leaver keeps a copy too. Neither can delete the other's copy. Without
  signatures (D-S7) a member can forge `by` and `at`; the design says so.
- **Server-visible metadata**, accepted and stated to the owner: ids, ciphertext sizes (so roughly
  the event count unless padded), timestamps and change times of shared calendars, grant lists
  (the social graph of who shares with whom), counts of failed code attempts, the sender and
  recipient network addresses and timing at create and claim, and a persistent device token id
  that links all of one device's shares. Not visible: names, titles, times, places, notes,
  display names, calendar links.

## 9. Reminders and notifications (D4)
- Default: in-app only, computed on the device from data it already holds. No server involved.
- Offers (`offered` state) are pull-only: the app asks the server on return to the app. No offer
  is ever pushed, and sender text is never shown before an explicit open (L6).
- Optional push (D4), opt-in per person and per topic, editable in Settings. Push needs the
  device to give the push service an address; the notification text then passes through Apple's
  or Google's service. Design rule: the push payload carries NO event text, only a generic line
  ("A shared calendar changed") and the app fetches and decrypts the content after it opens.
  `LEGAL` item 3 still applies to the generic payload and the address.
- Web Push on an installed iPhone web app is unproven here (section 12). Until proved, push stays
  off and the in-app reminder is the only path.
- A reminder on a shared event fires on each member's own device from their own copy; there is
  no central scheduler, so a revoked member's reminders stop at the next sync. No alarm crosses in
  a share: reminders on a received layer are off until the receiver turns them on, and then use
  the receiver's own wording and the share badge (5.1 item 7, T23).

## 10. Control centers (D3), design hooks only
Family, Roommates, Trip, Care circle and Club are preset **spaces**: a name, an icon, a default
role map and a default list of piece types. They add no new crypto. `LEGAL` items 5 (Care circle:
health and child data) and 8 (photos of other people on a shared fridge door) block those two
features only. Split the bill keeps score and moves no money (`LEGAL` item 7 to confirm).
Child accounts stay blocked until the legal contacts answer (PLAN 9.5, CLAUDE.md).

## 11. Threat model
| # | Threat | Who | What they get | Mitigation | Residual |
|---|---|---|---|---|---|
| T1 | QR photographed over a shoulder, or the link copied to the clipboard | Stranger; another app or device that reads the clipboard | Entry to that one share | 15 min, single use, sharer can cancel (4.4), "Used by N phones" (server reported, may lag), in-app scan as the primary path, no copy or share action on the sharer's screen, Receive clears its field after use and never writes the link back to the clipboard (4.3) | Window of minutes; a copy share cannot be revoked after delivery; a link copied from the `/s/` fallback sits on the system clipboard, which universal clipboard and other apps (after a paste prompt) can read |
| T2 | Link forwarded or intercepted | Anyone with the link | Nothing alone: the key needs the second code | Link secret plus 60-bit second code through PBKDF2 and HKDF, server-gated release, 5-try burn | A reader of the server store can recover the code offline from SHA-256(proof) without the link (millions of GPU-years, ESTIMATED, 4.2); with the link too, the share is open (H1, F10) |
| T3 | Second code guessed | Online guesser | The share | 60-bit code, server-gated release, counter in the strongly consistent record, burn after 5, KDF parameters fixed by version (4.2) | Offline attack by a store reader (T2); the share can be burnt by anyone with the link (T18) |
| T4 | Server or KV compromised | Operator or attacker | Passive: ciphertext and metadata. Active: denial of service, rollback, and key substitution unless pairing and pinning (8.2) are built | End-to-end AES-GCM with AAD and epoch, no key stored, pairing HMAC, pinned keys | Metadata leak accepted (section 8.5); rollback (T20) |
| T5 | Receiver copies what they saw | Recipient | Everything they were sent | None technical; busy allowlist reduces what is sent | Stated in the share sheet |
| T6 | Receiver edits a look-only share | Recipient | Nothing: grant is `view` | Server access list; writer signatures if D-S7 ships | Server-only until signatures ship; needs the slice 17 ACL tests |
| T7 | Revoked member keeps old data | Ex-member | Old snapshots | Key rotation stops new data; UI states it | Cannot be unseen |
| T8 | Lost or stolen phone | Thief | Open app data, own shares | Device lock, PIN vault for private layers, revoke from the other phone, token rotation | PIN review still open (HANDOFF) |
| T9 | Malicious XSS | Attacker | Keys in memory; and the ability to USE non-extractable keys while the page runs | Strict CSP, no inline script, no third-party script, hostile-content rules (5.1); identity keys non-extractable | Projection keys are extractable (they must be wrapped); browsers vary |
| T10 | Push text leaks titles | Push service | Event text | Generic payload only, no content | Existence of a notification |
| T11 | Joint calendar griefing | A member | Deletes or floods the shared calendar | Tombstones keep deleted events, visible member-change events | Needs a visible "Restore" action in D2 |
| T12 | Impersonation by display name | Another member | Trust of the recipient | Display name shown with a 64-bit word-group fingerprint; non-skippable for live shares | Users may not compare; copy shares skippable |
| T13 | A child's data collected | Any | Child data | No child account before `LEGAL`; guests view only | Blocked on Omer Hanegbi or Omri Siri |
| T14 | Double claim or replay of an envelope | Network | A burnt share used twice | Claim state only in a strongly consistent store (Durable Object or one atomic SQL statement on the primary, 4.4); claim nonce; AAD binds the envelope to the token hash and expiry (8.3) | None by design while the rule holds. D1 does not start on KV; a KV-only D1 with a stated race would be the owner's open decision D-S10, not a default |
| T15 | Data in URL logs | Operator | Tokens in logs | Token and key only in the fragment, claim by POST body on explicit tap, token hashed, bodies never logged (CI grep), `no-store` and `Referrer-Policy: no-referrer` on `/s/` and every share route (4.5), browser-level test that no URL, header or log line holds the token or key (12) | A fragment can stay in browser history, session restore or tab sync (`replaceState` only reduces it, 4.1); bounded by the 15-minute or 24-hour expiry |
| T16 | Hostile share content | Malicious sharer | Script in the key-holding origin, phishing, bidi tricks, memory exhaustion | Section 5.1: textContent only, caps, bidi strip, link rules, validation before store, repeated on sync pull | Validation bugs; strict CSP is the backstop |
| T17 | Malicious code delivery | Anyone who can change what zimpost.com serves | Keys and content in the page | Branch protection and required review on `main`, no third-party scripts, strict CSP, service worker serves a pinned release | Accepted, true of any web end-to-end encryption; stated to the owner in one sentence |
| T18 | Share burnt by guessing | Anyone with the link | Denial of service on one share | Sharer re-issues | Accepted, stated in the UI |
| T19 | Public key substitution | Active server | Future projection keys | Pairing secret HMAC, pinned sharer keys, fingerprint | Needs section 8.2 built before D2 |
| T20 | Rollback or replay of old blobs | Active server or a member | Stale data shown as current | Epoch in AAD, readers reject lower epochs | Same-epoch rollback stays residual unless a signed head ships |
| T21 | Storage or quota exhaustion by creating shares | Anyone who learns the app key; a bug in the owner's app | Server storage, write budget, cost | Create needs the app key; global caps (50 live shares, 10 MB, 30 creates a day) and the 300 KB body cap, all checked before storing (4.4); expiry deletion (4.4) | Caps are ESTIMATED; a leaked app key lets someone fill the caps and block new shares until it is rotated |
| T22 | Received data overwrites or poses as own data | Malicious sharer | Changed or deleted own events; a fake "own private" piece | Receiver-generated ids in a `shid` namespace, sender `pid`, `sid` and `level` rejected, allowlist schema with `__proto__` and unknown keys rejected (5.1) | Validator bugs; the DOM and fixture tests (12) are the check |
| T23 | Hostile reminders | Malicious sharer | Notification text on the receiver's phone at a time the sender picks | No alarm crosses in the schema; receiver reminders off by default, own wording plus a cleaned title and the share badge (5.1) | A receiver who turns reminders on still sees the sender's title at event time |
| T24 | Link on the clipboard | Other apps, universal clipboard, a shared computer | The one-factor `q` link within its 15 minutes, or half of a `c` share | In-app scan first; paste is a fallback; Receive clears its field; the app never copies a link (4.3) | The `/s/` "Copy link instead" puts it on the clipboard by the user's own tap; stated in the UI |
| T25 | Stale or poisoned service worker serves an old or changed `/s/` or Receive script | A past release still cached; anyone who changed what zimpost.com served once | Old or hostile code that sees the fragment | `sw.js` never answers `/s/` (4.5), so that page is always fetched from the network; the app's worker updates on return to the app and only a clean page activates a new one (CLAUDE.md, Update delivery); Receive ships in the pinned release | A poisoned release stays until the next good release reaches the device (T17) |

## 12. To prove before building, and where
Every item is ESTIMATED until its proof is recorded in a file under `docs/` with the date, the
device or plan, and the measured value.

**Before D1 starts (platform and device):**
- Cloudflare: whether the owner's plan allows a Durable Object binding from Pages Functions, or
  Cloudflare SQL with an atomic `UPDATE ... RETURNING` on the primary; their consistency, write and
  storage limits; whether a Cloudflare rate-limiting rule is available for `/api/share/claim`; how
  a scheduled cleanup runs (Durable Object alarm, or a small scheduled Worker). If neither strongly
  consistent form exists, D1 stops and D-S10 goes to the owner (4.4).
- Cloudflare `_headers`: confirm on a preview deploy that `_headers` rules do not reach Pages
  Function answers (one source today, finding N2), and that `/s/` gets both the `/*` and the `/s/*`
  headers.
- Whether a request for `/s` (no slash) redirects to `/s/` and keeps the fragment, on iPhone Safari
  and desktop Chrome. The QR always uses `/s/`, so this only matters for hand-typed links.
- iPhone: the camera opens a QR link in Safari and not in the Home Screen app; the two have
  separate storage; Safari storage eviction (H3).
- QR, read side: the round QR from `qr-code-styling` decodes in the iPhone camera, an Android
  camera, `BarcodeDetector` where present, and the vendored pure-JavaScript decoder (no
  WebAssembly, so no `wasm-unsafe-eval`; F9). QR, draw side: the generator's output passes
  `style-src 'self'` with no `style` attribute and no inline style element (finding N3: many QR
  libraries set inline styles; if this one does, draw to a canvas or pick another library).
- Camera: `Permissions-Policy: camera=(self)` on the app lets the Receive screen open the camera
  and `/s/` cannot; the stream stops (`track.stop()`) after the first decode, on Cancel and when
  the page is hidden; a refused permission leads to the paste path and Receive still works.

**Tests that ship with D1 (unit, DOM and browser level, in `scripts/`):**
- No secret leaves the fragment: a headless Chrome test (CDP network log) opens a `/s/#1q...`
  link and runs a full Receive, then asserts that no request URL, request header, `Referer` or
  console line contains the token or the key, and that the `/s/` page made no request after load.
- No claim before the tap: loading `/s/` and opening Receive make no `/api/share/claim` request
  until the explicit tap.
- Headers: the `/s/` answer carries the four headers of 4.5 and the `/api/share/*` answers carry
  `no-store`, `no-referrer` and `nosniff` (on a preview deploy, since Functions do not run
  locally); `sw.js` does not answer `/s/`.
- No body logging: a CI grep fails on `console.` calls in `functions/` that print a request body,
  token, nonce, proof or `sc`.
- Claim protocol: 50 parallel claims with different nonces against the real binding on a preview
  deploy yield exactly one winner; a repeat with the winning nonce returns the same envelope;
  confirm deletes the ciphertext; cancel deletes it in every state; a lapsed and an expired share
  answer "unavailable"; unknown and used tokens get identical answers (and similar timing,
  measured); the caps and rate limits of 4.4 answer 413 or 429 and store nothing.
- Expiry deletion: a share left unclaimed is gone from the store within one hour after `exp`.
- Envelope: tampered AAD fields (version, flow, token hash, expiry) each fail to decrypt; an
  envelope for flow `q` offered to a `c` link fails; an unknown version is refused.
- Hostile fixtures, run through the validator AND through the real calendar views (5.1 item 4):
  `__proto__`, `constructor` and `prototype` keys at several depths; an unknown key; an event or
  calendar id equal to an existing own piece id; sender `pid`, `sid: "me"` and
  `level: "private"`; ciphertext and plaintext 1 byte over the cap; nesting depth 5; 2,001 events;
  a recurrence rule; a date in year 1900 and an end before start; a colour with a quote, a
  semicolon and `url(`; `<img onerror>` and `<script>` in title, place, notes, bundle name and
  display name; bidi, zero-width and tag characters; a display name mixing Latin and Cyrillic;
  30 combining marks in a row; links `javascript:alert(1)`, `data:`, and `https:` preceded by a
  control character.
- Busy allowlist: every known field in, exactly the allowed keys out; `K_busy` ids stable across
  updates of a live share and different between shares.
- Canonical encoding test vectors, including two field lists that would collide without length
  prefixes.

**Before D1b:** measure PBKDF2 at 600,000 iterations on an older iPhone (target under one second)
and a GPU guess rate from a published benchmark for the same parameters; recompute the 4.2
offline-attack figure from both and record it (F10).

**Before D2:** test vectors for wrap and unwrap of a piece key between two simulated devices,
revoke-and-rotate, the pairing HMAC rejecting a substituted public key, the sharer approval step
(8.2), a replayed lower epoch rejected; KV delete propagation time; the per-recipient versus
shared projection write budget (D-S8).

**Before D4:** Web Push on an installed iPhone web app, and what the push service sees.

No key, token, code, nonce or `sc` is written into any file, log or test fixture; tests generate
them at run time.

## 13. Legal questions (for Omer Hanegbi or Omri Siri, not answered here)
These are the eight in `docs/owner-brief-2026-12-04.md` section 7. Each blocks only the feature
it names.
1. Friends outside the household and a later public launch: terms, privacy notice, age limits.
   Blocks: scanning by a stranger (4.3) and any public launch.
2. An optional sign-in: what account data may be held and where. Blocks: sign-in only.
3. Notification text and addresses through Apple and Google push. Blocks: D4 push.
4. Sports score terms. Not a sharing item.
5. Care circle: health and child data. Blocks: that control center.
6. Links and files: papers on the phone and sharing them. Blocks: files in a share.
7. Split the bill: confirm keeping score with no money moved needs nothing more.
8. Photos of other people on a shared fridge door and a world photo of the day. Blocks: fridge door.
Added by this design, same recipients: how long the server may keep an unopened envelope, whether
a "left" or "revoked" record may be kept for the sharer's history, and what the server may keep
about network addresses and timing at create and claim (section 8.5).
Added by the second review (F13), same recipients, no view given here: the `full` detail level
can carry attendee and organiser data of third parties (calendars imported from elsewhere hold
other people's names and email addresses). May those cross in a share, and on what terms? Until
answered, D1 `full` carries only title, time, place and notes; attendees and organisers are not in
the D1 schema. This is a build gate, not a legal view. The question is also on the OWNER DESK
(`reports/owner-desk-2026-12-08.md`).

## 14. Open owner decisions (defaults apply if unanswered, except D-S10, which has none)
- D-S1: Admin sees a child's space (PLAN section 12 item 3). Default: yes, shown plainly. LEGAL.
- D-S2: Second code is six words or 12 base32 characters (at least 60 bits; the six-digit option
  is removed). Open: add a PAKE later. Default: words, no PAKE yet.
- D-S3: "Make it mine" silently or with a notice to the sharer. Default: silently, stated up front.
- D-S4: First sharing release is copy only (D1), live later (D2). Default: yes.
- D-S5: Fingerprint on first accept: 64-bit word groups, non-skippable for live shares and joint
  calendars, skippable for copy shares. Default: yes.
- D-S6: Optional sign-in later or never (HANDOFF item 6). Default: never until `LEGAL` item 2.
- D-S7: Writer signatures (ECDSA, owner-signed grant manifest) in D2, or server-only look-only
  enforcement (8.4). Default: signatures in D2.
- D-S8: One projection per (bundle, level) or per recipient (8.1). Default: decide in D2 planning
  from the measured write budget.
- D-S9: Joint calendar membership rule (8.5). Default: the recommended all-members rule.
- D-S10 (open, NO default; F2): if the owner's Cloudflare plan offers neither a Durable Object
  nor Cloudflare SQL for D1, either (a) D1 waits until a strongly consistent store is available,
  or (b) D1 ships the in-person copy on KV only, with a stated window in which two phones that
  scan within the same propagation delay (ESTIMATED, seconds to a minute) can both receive the
  copy. Only the owner decides; an implementer may not pick (b), and nothing is built until the
  answer is written here. Asked on the OWNER DESK. This decision exists only if the section 12
  platform check fails.

## 15. Build map
| Slice | Builds from this design | Needs first |
|---|---|---|
| D1 | One-time copy by round QR; `/s/` static page; envelope (8.3) and claim protocol (4.4); `functions/api/share.js`; headers, worker bypass and guard (4.5); in-app Receive screen with camera scan and paste; hostile-content validation and the calendar renderer conversion (5.1); Make it mine; Leave | A third security review passes this revision; the section 12 platform and iPhone proofs; a strongly consistent store (Durable Object or Cloudflare SQL) bound by the owner, moved from slice 17, or the owner's written answer to D-S10; `camera=(self)` |
| D1b | Link plus second code (4.2) | D1; the strongly consistent attempt counter proved; PBKDF2 cost measured and written into version 1; the 4.2 offline figure recomputed (F10) |
| D2 | Live shares and the joint calendar; pairing with sharer approval (8.2, F11); key-change security event (3, F11); `K_busy` ids (6, F12); epoch and AAD; revoke and rotate; ACL; signatures if D-S7 | PLAN slices 17 to 19, KV setup by the owner, Opus review of the crypto |
| D3 | Control centers | D2, `LEGAL` items 5, 7, 8 |
| D4 | Notifications | D2, push proof, `LEGAL` item 3 |

Review needed before D1 starts: a third security review of sections 4, 5.1, 6, 8 and 17 (this
revision answers the second), and the owner signs the plain-words lines in sections 3, 5 and 8.

## 16. Review labels: what holds, and what is open
"Written" means the document now specifies it; the build must still meet it and the section 12
proofs must still pass. Nothing here is closed by a test yet.

| Label | Status after this revision | Where |
|---|---|---|
| H1 | Written: KDF parameters fixed by version, salt and secret lengths stated, offline residual stated; the cost figure waits for a measurement (section 12) | 4.2, T2, T3 |
| H2 | Written for D2: pairing with canonical HMAC and sharer approval | 8.2 |
| H3 | Written: the `/s/` page never claims; in-app scan is the primary path. Open: the iPhone proof | 4.3, 12 |
| H4 | Written: allowlist schema, receiver ids, renderer conversion, colour, dates, alarms, caps | 5.1, T16, T22, T23 |
| H5 | Holds (unchanged) | Principle 2, T17 |
| H6 | Written: one consistency rule and the full state machine. Open: the platform proof, or D-S10 | 4.4, 12, 14 |
| M1 | Written: canonical encoding, D1 envelope AAD, IV limit | 8.3 |
| M2 | Holds, conditional on D-S7 (D2) | 8.4 |
| M3 | Written: storage place, AAD, display and confirmation of R, key-change event | 3 |
| M4 | Holds (unchanged) | 5, T6 |
| M5 | Written: fragment only; `replaceState` reduces, does not remove; no copy action | 4.1, T15 |
| M6 | Written: allowlist, `K_busy`, padding scheme, expansion horizon | 6 |
| M7 | Open: write budget (D-S8), D2 planning | 8.1 |
| M8 | Written: claim only on the tap in Receive; `/s/` sends nothing | 4.1, 4.3, 4.4 |
| M9 | Open: membership rule (D-S9), recommended text given | 8.5 |
| M10 | Written: label table complete with one prefix; rejection sampling; wraps | 4.2, 8.3 |
| L1 to L8 | Listed one by one in appendix A with where each is answered | Appendix A |
| D-S7, D-S8, D-S9, PAKE (D-S2) | Open, not needed for D1 | 14 |
| D-S10 | Open owner decision, no default, only if the platform check fails | 14 |
| `LEGAL` items | Open, for Omer Hanegbi or Omri Siri | 13 |

## 17. Second review findings (F1 to F15) and how this revision answers them
Source: `d1-review-2.md` (second review, 2026-12-09, outside the repo). "New" rows were found
while checking the code for this revision.

| Finding | Section changed | How resolved |
|---|---|---|
| F1 (HIGH) preview consumes the claim | 4.1, 4.3, 4.4 | Option A: the `/s/` page never claims or decrypts and has `connect-src 'none'`; only the installed app's Receive claims, after a tap |
| F2 (HIGH) consistency stated three ways | 4.4, 12, 14, 15, T14 | One rule: Durable Object or one atomic SQL statement on the primary, never KV. KV-only D1 is open owner decision D-S10 with no default |
| F3 (HIGH) claim protocol underspecified | 4.4 | State table, five POST routes, credentials (app key for create, status, cancel; `sc` per share; none for claim), nonce rules, confirm after the IndexedDB commit, uniform "unavailable", size caps, storage caps, rate limits, expiry deletion; figures ESTIMATED |
| F4 (HIGH) envelope AEAD and downgrade | 4.1, 8.3 | Link carries version and flow; D1 envelope `{v, iv, ct}` with AAD over version, flow, token hash and expiry; canonical encoding defined |
| F5 (HIGH) hostile content and `innerHTML` | 5.1, 6, 12, T22, T23 | Allowlist schema, receiver-owned ids in a `shid` namespace, renderer conversion before merge (77 sites counted, calendar line 372), colour, no recurrence, no alarms, text and link rules, numeric caps, fixture list |
| F6 (MEDIUM) preview shares the origin | 4.3 | No decrypt on `/s/`; separate static page with its own script and CSP, no app modules, no IndexedDB, worker bypass |
| F7 (MEDIUM) headers missing | 4.5, 12, T15 | Checked the code: root CSP exists (review predates it). Added the `/s/*` block, function-set headers, worker bypass, a `check.py` guard; T15 residual corrected |
| F8 (MEDIUM) fragment and clipboard overstated | 4.1, 4.3, T1, T24 | "Reduces", expiry is the bound; no copy or share action on the sharer's screen; Receive clears its field; clipboard residual stated |
| F9 (MEDIUM) QR decoder and generator vs CSP | 4.3, 12 | `BarcodeDetector` or a vendored pure-JS decoder, never WebAssembly; generator checked for inline styles; camera denial path and `track.stop()` |
| F10 (MEDIUM, D1b) PBKDF2 parameters | 4.2, 12, T2, T3 | Iterations fixed by version; salt 128 bits and secret 256 bits from the sharer, in the fragment; empty HKDF salt stated; store-reader residual stated; cost corrected to millions of GPU-years (ESTIMATED) and to be recomputed |
| F11 (MEDIUM, D2) pairing | 3, 8.2, 8.3 | Sharer approves the recipient by name and fingerprint before the first wrap; `zimpost/v1/pair` with canonical encoding; no server key list, a key change is a visible security event |
| F12 (LOW to MEDIUM) key and label rules | 3, 6, 8.3 | `K_busy` by HKDF; one label prefix and a full label table; recovery wrap stored on the server with AAD, R shown and typed back; IV limit 2^32 with rotation at 2^30; padding to the next power of two; expansion horizon |
| F13 (LOW to MEDIUM) threat and proof gaps | 11, 12, 13 | T15 fixed; T21 to T25 added; section 12 test list rewritten; third-party attendee data routed to the legal contacts and kept out of D1 |
| F14 (LOW) L1 to L8 not listed | 16, appendix A | Appendix A lists each with where it is answered |
| F15 (LOW) smaller points | 4.4, 5, 8.5 | Sharer cancel deletes at once; Leave defined for D1 (sharer is not told); revoke epoch window stated |
| N1 (new) `camera=()` blocks the Receive scan | 4.3, 4.5 | Change to `camera=(self)` in D1; `/s/` never asks |
| N2 (new) `_headers` does not reach Pages Functions | 4.5, 12 | Share route headers set in function code by a `guard.js` helper; one source, re-checked on a preview deploy |
| N3 (new) QR generator may set inline styles | 12 | Proof before D1; canvas or another library if it does |
| N4 (new) `/s` without a slash may redirect | 4.1, 12 | The QR always uses `/s/`; the redirect's handling of the fragment is checked, not relied on |

## Appendix A. First review findings L1 to L8
Restated from `d0-crypto-review.md` (first Opus review, kept outside the repo) so that later
reviews can check them here (F14).

| Label | First review asked | Where answered | Holds? |
|---|---|---|---|
| L1 | T1 must not list "revoke" as a mitigation: a copy share cannot be revoked after delivery | T1 lists cancel, not revoke: cancel deletes the server ciphertext before or during a claim (4.4); the residual says a delivered copy cannot be revoked | Holds |
| L2 | Warn that the second code must go by a different app or a call | 4.2, first bullet | Holds |
| L3 | List the metadata the server sees (addresses and timing, social graph, device token id, change times, sizes) | 8.5, "Server-visible metadata"; 13 for retention | Holds |
| L4 | Token expiry and rotation | Section 3: lifetime cap 90 days (ESTIMATED), rotated at every key rotation, D2 only (D1 has no device token) | Partly: the figure is ESTIMATED and the rotation is built in D2 |
| L5 | A "short" fingerprint can be ground | 8.2 and T12: at least 64 bits as word groups | Holds |
| L6 | Offers are pull-only; no sender text before an explicit open | Section 9, second bullet; 5.1 item 11 | Holds |
| L7 | `no-store` on share and sync routes | 4.4 and 4.5 (in function code, since `_headers` does not reach Functions) | Written; proved by the section 12 header test |
| L8 | Test vectors: tampered AAD, replayed epoch, substituted key, 50 parallel claims, hostile fixtures | Section 12 (D1 and D2 lists) | Written; the tests are built in D1 and D2 |
