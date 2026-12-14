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

Revised a third time 2026-12-09 (ZP-D0-FIX) after a third review that failed on one blocker
(findings NEW-1 to NEW-25, cited below as NEW-1 and so on; section 18 maps each one). Third
review file: `reports/zp-d0-review3-2026-12-09.md` in the workspace, outside the repo.

Revised a fourth time 2026-12-10 (ZP-D0-FIX) after a fourth review that failed on one blocker
(findings R4-1 to R4-16; section 19 maps each one). Fourth review file:
`reports/zp-d0-review4-2026-12-10.md` in the workspace, outside the repo.

Revised a fifth time 2026-12-10 (ZP-D0-FIX) after a fifth review that failed on R4-1 being only
partly fixed (findings R5-1 to R5-11; section 20 maps each one). Fifth review file:
`reports/zp-d0-review5-2026-12-10.md` in the workspace, outside the repo.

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
- **Share**: a bundle sent to one recipient. A share has an id (`shid`), a direction, and a state.
  For a D2 live share (a grant) the states are `offered`, `active`, `left`, `revoked`, `expired`.
  A D1 one-time copy uses the server states of the 4.4 table instead (`offered`, `claimed`,
  `received`, `lapsed`, `expired`, `cancelled`, `burnt`) (R4-11).
- **Joint calendar**: a calendar piece owned by two or more members, all `edit`. It is a normal
  `doc`/`log` piece in a custom space, not a share.
- **Envelope**: the small encrypted object a QR code or link points to. For a live share it holds
  the pairing secret and the sharer's public keys, never the projection key (that is wrapped to
  the recipient only after the sharer accepts, section 8.2, NEW-2). For a copy share it IS the
  snapshot: the whole bundle encrypted under the
  envelope key and stored on the server until claimed (section 4.4). Its exact format is in
  section 8.3 ("D1 envelope").

## 3. Identity without accounts
- Each device makes two key pairs on first need (not at install: nothing is created for a person
  who never shares): ECDH P-256 for key wrapping and ECDSA P-256 for signing (Web Crypto keeps
  them separate). Both are non-extractable where the browser allows. Both public keys are the
  member's identity inside a space and are pinned together (section 8.2).
- **Keep the keys (NEW-21, D2).** When the first key pair is made, the app calls
  `navigator.storage.persist()`. If the browser refuses, Settings shows "This phone may clear
  your sharing keys when space runs low; keep your recovery code" and the share sheet repeats it.
- A member also picks a **display name** (length capped, section 5.1) shown only to people they
  share with. From D2 it is always shown beside the fingerprint. D1 has no fingerprint, so there
  the name is labelled "Name typed by the sender" (section 8.2, NEW-10). It is encrypted inside
  the share, never sent in clear.
- A server token is a random 256-bit value made on the device. The server stores only a hash of
  it. It proves "same device as before"; it is not a person's identity. It has a lifetime cap
  (90 days, ESTIMATED) and is rotated at every key rotation (L4). The token is a D2 item: D1 has
  no device token (section 4.4 says which credential each D1 route uses).
- **Recovery (resolves M3; D2 blocker items from F12).** A non-extractable key cannot be rebuilt
  from any code, so recovery does not try. The owner holds a recovery secret R (128 bits from
  `getRandomValues`, written down, never stored by us). R is high-entropy, so it is used directly
  as HKDF input with no password KDF; the recovery wrapping key is
  `HKDF(R, salt = empty, info = "zimpost/v1/recovery-key")`. Each owner piece key is also stored
  wrapped under that key, on the server next to the piece's other wraps (so a new device can fetch
  them), as AES-GCM with AAD = canonical encoding (section 8.3) of (`"zimpost/v1/recovery-aad"`,
  `pid`, `epoch`) (two labels, NEW-23). R is shown once as 26 base32 characters in groups of four,
  and the owner must type it back in full before it is accepted (a mistake found only at recovery
  time cannot be fixed).
- **Which keys are extractable (NEW-4, D2).** Web Crypto can wrap only a key created with
  `extractable: true`. Every key that is ever wrapped for someone (piece keys, projection keys,
  joint calendar keys) is therefore extractable; only the two identity key pairs and the recovery
  wrapping key are non-extractable. So a script running in the page (T9) can read every piece
  key, not only projection keys; the strict CSP and the hostile-content rules (5.1) are the
  defence, and T9 says so.
- **Where the recovery wrapping key lives (NEW-4, D2).** It is derived from R once, when R is
  confirmed, and kept on the device as a non-extractable `CryptoKey` in IndexedDB, so a rotation
  (revoke, the 2^30 limit of 8.3) or a new piece is wrapped for recovery without asking for R
  again. R itself is never stored. A new device derives it again from the typed R.
- **Recovery makes new identity keys (NEW-4, D2).** On a new device the identity key pairs are
  regenerated and the owner re-wraps their pieces from R. Every person who pinned the old keys
  (8.2) then has a key that no longer matches, so each live share and joint calendar is re-paired
  in person by a new QR; until then those people receive nothing new.
- **A changed key is a security event (F11, NEW-3, D2 blocker).** There is no server key list. A
  member's key change, and any membership change, is valid only inside an owner-signed grant
  manifest (8.4), or for a joint calendar one signed by every remaining member (D-S9). A key change
  without a valid signature is refused, never offered for Accept, because a member cannot check
  an unsigned one and a server could otherwise claim "I lost my phone". A valid one is shown as
  "Their key changed" with the old and new fingerprints side by side. When a member's device is
  lost, the sharer re-offers the share by a new QR (a new pairing, section 8.2).
- Plain words for the owner: "Your phone holds your key. Nobody has a password. If you lose the
  phone and the recovery code, shared items are re-sent by the person who shared them. After a
  recovery, people you share with must scan your new code."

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
  - `1` is the format version. A client refuses an unknown version and any version below the
    minimum accepted version shipped in its own release (NEW-16). The version is chosen by the
    sharer, not negotiated, so an attacker cannot downgrade an honest link; a per-receiver
    "highest seen" rule is not used, because it would refuse honest links from a sharer who has
    not updated yet.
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
- Honest residual (H1, NEW-13, replaces both earlier claims): the gating protects only while the
  server is honest and the ciphertext does not leak. The salt travels only in the fragment and the
  claim body is `{token, nonce, proof}`, so the server never holds the salt, and a store reader
  ALONE cannot test guesses against the stored SHA-256(proof). An offline attack needs the store
  AND the link (T2, T3). A section 12 test asserts that no request ever carries the salt or the
  link secret. The cost for someone holding both: at 60 bits and 600,000 iterations,
  with an ESTIMATED rate of about 10,000 guesses per second per current GPU, searching the whole
  space takes millions of GPU-years. The earlier text ("days for a well funded attacker") was too
  pessimistic; section 12 recomputes the figure from a measured rate before D1b. A PAKE (SPAKE2 or
  OPAQUE, vendored) would remove the offline oracle; it is a later upgrade, not required at
  60 bits (open decision D-S2). A memory-hard KDF by WebAssembly is not used: it needs
  `wasm-unsafe-eval` in the CSP.
- Denial of service is accepted: anyone holding the link can burn the share with 5 bad tries. The
  sharer re-issues. The UI says so.
- **Paste is the D1b path (NEW-11).** A D1b link arrives from afar, so there is no sharer screen
  to scan. On iOS a tapped link opens in Safari or the chat app's own browser (H3), so the receiver
  taps "Copy link instead" on `/s/` and pastes it into Receive. That page then says "Your link is on
  the clipboard. It is useless without the second code. Paste it in Zimpost now." After a
  successful paste, Receive offers "Clear clipboard", which writes an empty string (a user tap,
  never automatic). The clipboard residual for `c` is half of the secret: the second code is still
  needed (T24).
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
  and scan the code again". For a person who has no app yet it shows "Install Zimpost", a plain
  link to `/` (the app root, which has the manifest and the install steps), and says "Install from
  the home page, then scan again" (NEW-7). The `/s/` page has no manifest link and its CSP has no
  `manifest-src`, so adding `/s/` itself to the Home Screen is not offered. It shows no event, no
  bundle name and no sender name, because it has none.
- The `/s/` page is a separate static page (`site/s/index.html` and one small script of its own).
  It is on the same origin as the app, so it COULD reach the app's IndexedDB and storage (NEW-14,
  correcting F6). The protection is what its script does: it loads no app module, renders nothing
  taken from the link, makes no request and never touches IndexedDB, storage or a key. A guard
  (4.5 item 6) fails if the `/s/` script contains `innerHTML`, `indexedDB`, `localStorage`,
  `sessionStorage`, `fetch`, `XMLHttpRequest`, `import`, `eval`, `mediaDevices` or `getUserMedia`
  (R5-11). The service worker never
  answers `/s/` (section 4.5), so a stale or broken release cannot serve an old `/s/` script.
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
  - **Only Zimpost codes (NEW-19).** Receive accepts a scanned or pasted text only if it starts
    with the app's own origin followed by `/s/#` (`https://zimpost.com/s/#` in production). It
    takes only the fragment, never navigates to, opens or fetches any address found in a code, and
    shows "Not a Zimpost code" otherwise. So the key-holding app is never a QR launcher.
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
  "Deleted" in this document means deleted from the live store; the platform's recovery history
  still holds it for a time (see "Expiry is enforced" below, R5-3).
  Routes serving it send `Cache-Control: no-store` (PLAN edge-caches public feeds; these routes
  are exempt, L7; section 4.5 names the files).
- **Where the state lives: one rule (F2).** Claim state, the attempt counter and the ciphertext
  live only in a strongly consistent store, in one of two forms:
  - a Durable Object per share, named from `SHA-256(token)`: one writer per share, so a double
    claim is impossible by construction; or
  - a Cloudflare SQL row changed by ONE atomic statement on the primary, for example
    `UPDATE shares SET state='claimed', nonce_h=?, claimed_at=? WHERE th=? AND state='offered'
    AND exp > ? AND (ph IS NULL OR ph = ?) RETURNING iv, ct, flow, exp` (the D1b proof is checked
    in the same atomic statement, R4-10; a wrong proof then runs the counter statement below).
    That `exp` test applies only to this first claim,
    from `offered` to `claimed`. A resume with the winning nonce is a separate read, `SELECT iv,
    ct, flow, exp FROM shares WHERE th=? AND state='claimed' AND nonce_h=? AND claimed_at > ?`
    (now minus 10 minutes), with no `exp` test (NEW-17). Every counter is also changed by one atomic
    statement (NEW-17), for example `UPDATE shares SET fails = fails + 1, state = CASE WHEN
    fails + 1 >= 5 THEN 'burnt' ELSE state END WHERE th = ? AND state IN ('offered','claimed')
    RETURNING fails, state`, and the same shape for the 20 claim calls per token. Any read that
    decides a state change goes to the primary, never to a read replica.

  KV is never used for D1 claim state, the counter or the ciphertext. Whether either form is
  available on the owner's plan is ESTIMATED until the section 12 proof. If neither is available,
  D1 does not start. Shipping D1 on KV only, with a stated double-claim window, would be an owner
  decision, written as open decision D-S10 (section 14) with no default; an implementer may not
  choose it. Sections 12, 15 and T14 say the same.
- **Who may do what (F3).**
  - Create, status and cancel are sharer actions. They need the `x-app-key` header checked by
    `functions/_lib/guard.js` (the owner's existing key, typed on the owner's phones, held only as
    a Cloudflare Pages secret, never in a file). Status and cancel also need the per-share
    **sharer secret** `sc` (128 bits, made at create; the server stores only `SHA-256(sc)`), so
    one share's controls do not open another's. The sharer's device keeps `sc` with `th` in the
    `sent-shares` object store of the same database as the pending-receive record (below), never
    synced, exported or backed up, and deletes it when the share reaches a final state or 24 hours
    after `exp`, whichever is first (R4-16).
  - Claim and confirm are receiver actions. The receiver is a friend whose own Zimpost install has
    no app key, so these two routes do NOT use the app key; they are gated by the token hash and
    the claim nonce, the body caps and the rate limits below.
  - The app key is one shared secret. If it leaks, anyone can create shares, so the global caps
    below bound storage whatever happens to the key.
  - **`guard.js` changes (R4-2).** Today `functions/_lib/guard.js` has one `MAX_BODY` of 8 KB,
    answers 400 above it, requires the app key on every route and does not check the content
    type. D1 gives `guard()` per-route options: a body limit (8 KB default as today, 400 KB for
    create, 1 KB for claim, confirm, status and cancel), a required `application/json` content
    type (415 otherwise), and `appKey: false` for claim and confirm only. "Too big" is 413 on the
    share routes, both for a declared `Content-Length` and for the counted bytes; the existing
    routes keep their answers. `scripts/test_api_matrix.js`, which today rejects any route without
    the app key, gets an explicit carve-out for exactly these two routes and a test that every
    other route still requires the key.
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
  | `burnt` (5 bad proofs, or 20 claim calls, NEW-17) | deleted at once | unavailable | unavailable | unavailable | `{ok}`, no change |

  `exp` governs only the `offered` state. Once a share is `claimed` before `exp`, the 10-minute
  claim window governs: the winning nonce may fetch again until 10 minutes after the claim even if
  `exp` passes in between (NEW-17). The state record without ciphertext (state, counts, times) is
  kept for 24 hours after it ends so the sharer sees "Used by 1 phone" or "Not opened", then
  deleted (LEGAL, section 13).
- **The claim nonce.** 128 bits from `getRandomValues`, made by the receiver. The server stores
  only `SHA-256(nonce)`.
- **The pending-receive record (NEW-9).** Resuming after a reload or crash needs the token (to
  claim again) and the key (to decrypt), not only the nonce. So, at the tap and BEFORE the claim
  is sent, the app writes the token, the key, the nonce, the flow and `exp` together in ONE
  IndexedDB record in a store of its own, `pending-receive`, in the app's existing `zimpost`
  database (`site/js/lib/pieces.js`, version 1 today). Adding it and `sent-shares` (above) is a
  numbered, additive migration: the version rises to 2, `onupgradeneeded` only creates the two new
  stores, and every open connection closes on `onversionchange` so another tab cannot block the
  upgrade (R4-13). That store is never synced, exported, included in a
  backup or shown. The record is deleted on confirm, on a final `unavailable`, or 10 minutes
  after the claim (or at `exp` if no claim answered), whichever comes first; the app also sweeps
  stale records on every start. A test asserts the record is gone after each of these paths.
- **When confirm is sent.** Only after the snapshot is stored on the device: the IndexedDB
  transaction has completed and a read-back matches. If the app dies between fetch and store,
  the pending-receive record lets the same nonce fetch again within 10 minutes. After that the
  share has lapsed; the sharer's status shows "Opened, not saved" and the sharer re-offers. The UI
  says so on both sides.
- **Sharer cancel.** Cancel on the sharer's screen deletes the ciphertext at once in any state
  that still holds it (F15).
- **Unknown versus used.** An unknown token, a used, lapsed, expired or cancelled share, and a
  wrong nonce all get the same answer: HTTP 404 with `{error: "unavailable"}`. The server always
  hashes the token and does one store read, so the work done does not depend on whether the token
  exists (no existence oracle; equal timing is ESTIMATED, tested in section 12). With one Durable
  Object per share, a claim for a random token reaches a fresh object, which costs a request and
  may answer at a different speed than a live one (NEW-25). Impact is low at 128-bit tokens; the
  per-address rate rule stays, and section 12 records the cost per million unknown-token claims
  and the timing difference.
- **Size limits (ESTIMATED design targets, checked by unit tests; NEW-20).** The cap is on the
  PADDED plaintext (section 6): at most 256 KiB (262,144 bytes), so the JSON is at most 256 KiB
  minus the 4-byte length field, and the ciphertext at most 256 KiB plus the 16-byte tag. The
  ciphertext travels as base64url in the JSON body (about 4/3 larger), so the create body cap is
  400 KB (guard.js gains a per-route body limit, above; every other share route keeps 1 KB; over
  the limit the answer is 413). The receiver checks the ciphertext length BEFORE decrypting and the padded plaintext length and the length
  field BEFORE parsing. D1 uses no compression (so there is no decompression bomb). Content caps
  are in section 5.1.
- **Storage caps, whatever the credential (ESTIMATED design targets).** At most 50 live shares
  (state record or ciphertext) and 10 MB of ciphertext in total; at most 30 creates per day.
  Above a cap, create answers 429 "Too many open shares" and stores nothing.
- **Rate limits (ESTIMATED design targets).** Claim: 30 per 10 minutes per network address,
  enforced by a Cloudflare rate-limiting rule on `/api/share/claim` (the free plan's allowance is
  ESTIMATED, section 12), plus 20 claim calls per token in its lifetime, counted in the strongly
  consistent record, after which the share is burnt. Status: 60 per hour per share. Create: the
  daily cap above. If the Cloudflare rule is not available on the owner's plan (section 12), the
  function enforces the per-address claim limit itself in the same strongly consistent store,
  keyed by a keyed hash of the address that is kept 10 minutes (the address itself is never
  stored). If neither the rule nor this limit is in place, D1 does not start (R4-6). On the free
  plan a Cloudflare rate rule counts over 10 seconds only (ESTIMATED, one source:
  https://developers.cloudflare.com/waf/rate-limiting-rules/ , read 2026-12-10), so it cannot say
  "30 per 10 minutes": on that plan the function-side limit is the expected path (R5-4).
- **Expiry is enforced, not just ignored.** Every request checks, on the server clock, `exp` for an
  `offered` share and the 10-minute claim window for a `claimed` one, and treats a passed one as
  ended. Deletion of the ciphertext at its deadline is
  done by a Durable Object alarm (first form) or, for Cloudflare SQL, by a sweep on every share
  request plus a scheduled cleanup; Pages Functions have no schedule of their own (ESTIMATED), so
  the SQL form needs a small scheduled Worker. Target: no ciphertext stays in the live store more than one hour
  past its deadline (ESTIMATED; section 12 proves it). This is the answer owed to the legal
  question on how long an unopened envelope may be kept (section 13).
- **Platform recovery history (R5-3).** Cloudflare keeps a restorable history of both proposed
  stores: Cloudflare SQL (Time Travel) for 7 days on the Workers Free plan and 30 days on the
  Workers Paid plan (https://developers.cloudflare.com/d1/reference/time-travel/), and a
  SQLite-backed Durable Object for 30 days
  (https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/). Deleted
  ciphertext and state records stay in that history until they age out; a restore to an earlier
  point brings them back. They cannot be read without the key, which the server never holds.
  ESTIMATED: one vendor page per figure, read 2026-12-10 (the vendor is the only first-hand
  source for its own retention; fewer than three sources). UNKNOWN: whether the Durable Object
  window depends on the plan, and whether a deleted row can be purged from either history before
  it ages out. Section 12 re-reads both pages before D1; section 13 carries this sentence to the
  legal contacts.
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
     Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'
     ! Permissions-Policy
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
   ```

   The `/s/` page is text and one link only (4.3), so it loads no image at all: `img-src 'none'`
   closes a same-origin image request as a way out for the fragment (R5-8). The
   `! Permissions-Policy` line detaches the value the earlier `/*` rule added, so the `/s/*` block
   must come after the `/*` block in `site/_headers` (R5-10). Whether a detach and a new value of
   the same header work in one block is ESTIMATED; the browser test below decides. The
   `Permissions-Policy` header is a Chromium-only layer: Safari and iOS Safari ignore it (R5-11).
   On an iPhone the protection is that the `/s/` script never asks for the camera, which the 4.3
   guard names (`mediaDevices`, `getUserMedia`) enforce.

   `/s/` must end up with `camera=()` even after item 3 gives the app `camera=(self)` (NEW-15).
   How Cloudflare combines a `/*` and a `/s/*` value of the same header, or whether it can drop
   the `/*` value for one path, is not verified (ESTIMATED); the section 12 header test reads the
   headers a browser actually receives on `/s/` and checks in a browser that `/s/` cannot open the
   camera. If the combination does not give `camera=()`, the app's `camera=(self)` moves from `/*`
   to the app's own paths instead.
2. Every `/api/share/*` answer sets `Cache-Control: no-store`, `Referrer-Policy: no-referrer`,
   `X-Content-Type-Options: nosniff` and `Content-Type: application/json` in the function code,
   through one helper in `guard.js` (the existing `json()` gains `Referrer-Policy`).
3. The app's `/*` block changes `camera=()` to `camera=(self)` so that the Receive screen can scan.
   The `/s/` page never asks for the camera.
4. `site/sw.js` returns early for `/s/` (as it does for `/oauth/` today), so the worker never
   answers or caches that page. The worker already ignores every non-GET request, so no
   `/api/share/*` answer is ever cached; this stays a rule and a test.
   Before D1 (checked in the code on 2026-12-09): online, a request for `/s/` gets
   `site/404.html`; offline, today's worker answers any failed navigation with the cached app
   shell, so `/s/#1q...` would open the full app with the fragment still in `location.hash`, and
   the router (`site/js/app.js`) maps the unknown hash to the home screen. The D1 release therefore
   also makes the app's boot clear any share-shaped hash (`1q.` or `1c.`) with
   `history.replaceState` and say "Open Receive and scan again". An installed copy still on a
   pre-D1 release keeps the fragment in its address bar until it updates; that residual is bounded
   by the 15-minute or 24-hour expiry (T25).
5. The receiver never stores the claim answer anywhere but the decrypted, validated snapshot. The
   only other share data at rest is the short-lived pending-receive record of 4.4 (NEW-9).
6. A new guard in `scripts/check.py` fails if the `/s/*` block or any of its five headers is
   missing, if `/*` still says `camera=()` once the Receive screen exists, if the `/s/` script
   contains any of the names listed in 4.3 (NEW-14), if `functions/api/share.js` answers
   without the shared helper, or if `SHARE_RENDER_GATE` is `true` while the DOM test file of 5.1
   item 4 is missing or does not name each view listed in section 12 (R4-4).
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
- **Make it mine**: copies the events into a new calendar the receiver owns, in the receiver's own
  calendar namespace (not the share's `shid` namespace), detaches it from the share and stops
  updates. The received layer stays until the receiver removes it (R4-3). It does not change what the sharer sees. The sharer is not notified
  that a copy was made (a copy cannot be undone; stated in the share sheet beforehand; the
  consent question is in section 13 and D-S3 waits on it). **Make it mine is inside the renderer
  gate of 5.1 item 4 (NEW-1):** it stays disabled until the DOM test passes, and the copied events
  keep their `from` provenance (5.1 item 3) for their whole life, so they are always rendered
  and edited through the converted, `textContent`-only paths; an export goes through the ICS
  writer's `escapeText` (`site/js/lib/ics.js`) like every own event (R4-15).
- **Leave**: one tap on the receiver's side removes the layer. In D1 (copy shares) this deletes
  the layer and every event stored under that share's `shid` namespace (section 5.1). It finds
  them by namespace only, never by the `from` marker, so a Make-it-mine copy (in the receiver's
  own namespace, with `from` for life) is never deleted by Leave (R4-3); no envelope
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
   Received records carry the fixed values `sid: "recv"` and `level: "received"` (never the
   personal `me` and `private`, R4-9) and a `from: shid` marker set by the receiver, so a
   received-layer record can never pass as an own private piece. A received layer's source record
   has no `url` and no open action, so the calendar views' `href` paths never render for it
   (R4-12). Make it mine COPIES the events into a calendar the receiver owns, under new receiver
   ids in the receiver's own namespace. The copies keep `sid: "recv"`, `level: "received"` and
   `from` (NEW-1) on every copied event and on the new calendar for their whole life, including
   after an edit, and sync (slice 16) and export keep all three, so no later code path can mistake
   a sender's string for the owner's own data. `recv` and `received` are added to PLAN 9.2 and 9.6
   (R5-2). Any code that meets a `level` or `sid` it does not know (sync, export, import, a
   migration, a widget) refuses the record and keeps it untouched; it never defaults it to `me`
   or `private`. A test feeds an unknown `level` through import and the store migration and
   asserts the record is refused, not normalised.
4. **Rendering (the existing `innerHTML` paths).** Received data reaches the page only through
   `textContent`, `createElement` and attribute setters with fixed names. The calendar views today
   build HTML strings for `innerHTML` (checked 2026-12-09: 77 `innerHTML` sites under `site/js`,
   among them `site/js/widgets/calendar.js` lines 74 and 372, `site/js/widgets/mycal.js` lines 39
   and 135, `site/js/lib/cal-form.js` line 29, and the At-a-glance "Next" line in
   `site/js/widgets/glance.js`, which reads event titles from `calendar-sources`, R5-6),
   protected by `esc()` in `site/js/lib/dom.js`. They
   were written for the owner's own data. Before D1 merges any received layer into these views,
   OR enables Make it mine (NEW-1), every path that a received field can reach (title, place,
   notes, bundle name, sender display name, colour, share badge, and the event edit form
   `cal-form.js`, which a Make-it-mine copy opens) is converted to `createElement` and
   `textContent`, and a DOM test renders the hostile fixtures (section 12) through the real
   calendar views, both as a received layer and after Make it mine, and asserts that no element,
   attribute or script was created from them. Until that test passes, received bundles show only
   in a separate list view built with `textContent`, not merged into the calendar, and Make it
   mine is disabled. **The switch is one named constant (R4-4):** `SHARE_RENDER_GATE` in
   `site/js/lib/share-gate.js`, `false` until the test passes. Both the calendar merge and Make
   it mine read only this constant. The guard of 4.5 item 6 fails if it is `true` while the DOM
   test file (`scripts/browser/test_share_render.py`) is missing or does not name each view
   listed in section 12; whether the test truly covers them is for the D-S11 review. The D1 slice lists every view that renders an event or calendar name (found
   by a grep for the record fields, written into the slice) and converts each one.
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
   Greek). From D2 they are always shown next to the fingerprint (T12). D1 has no fingerprint
   (NEW-10), so in D1 they are shown in the quoted box of item 11 under the label "Name typed by
   the sender".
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
    | Each calendar name (shown in the Layers chips; same text rules as the bundle name, R4-8) | 60 characters |
    | Sender display name | 40 characters |
    | Events per bundle | 2,000 |
    | Calendars per bundle | 20 |
    | Attendees and organisers | Not in the D1 schema (section 13, NEW-8): a bundle that carries either field is rejected |
    | Nesting depth | 4 |
    | Padded plaintext | 256 KiB; ciphertext 256 KiB plus the 16-byte tag (section 4.4) |

11. The pre-accept screen shows sender text only in a visibly quoted box, never next to trust
    cues.
12. **The edit form takes the full caps (R4-14).** `site/js/lib/cal-form.js` has `maxlength`
    120 for title and place and 1,000 for the note, below the caps of item 10. The D1 slice raises
    them to 200, 200 and 2,000, so a Make-it-mine copy opens and saves whole; a test opens a copy
    with a 200-character title and a 2,000-character note, saves it unchanged and checks that
    nothing was cut.

## 6. Detail level
- `full`: title, time, place, notes. Attendees and organisers are not in the D1 schema (NEW-8):
  they wait on the legal question in section 13, and a bundle carrying either field is rejected
  (5.1 item 10).
- `busy` (resolves M6) is built as a NEW object from an allowlist, never by deleting fields from
  the source (a blacklist leaks any field a later schema adds): start and end (UTC instants or
  all-day dates), the word "Busy", and an opaque id (below). Nothing else crosses: no UID
  (imported UIDs can carry the owner's email or domain), no timezone id (reveals location), no
  recurrence rule (instances are expanded as plain events, 7 days back to 365 days ahead, at most
  2,000, section 5.1), no attendee, organiser, conference link, alarm, colour or `updated` time.
  Events the owner marked "free" (transparent) are skipped, not shown as Busy.
- **Opaque ids (F12, R4-5).** Every D1 bundle, `full` and `busy`, uses fresh random ids made on
  the sharer's device for each event and calendar (nothing links two copies); source ids and
  imported UIDs (`${UID}|...` today, `functions/_lib/ics.js`) never enter a bundle, so every id
  passes the receiver's `[A-Za-z0-9_-]{1,64}` rule. A
  D2 live share needs stable ids across updates, so it uses
  `HMAC-SHA-256(K_busy, source id)` with `K_busy = HKDF(projection key, salt = empty,
  info = "zimpost/v1/busy-id")`: the AES-GCM projection key is never used directly as an HMAC key.
- **Padding (F12).** Before encryption the plaintext is a 4-byte big-endian length, then the JSON,
  then zero bytes up to the next power of two, at least 1 KB. The padding is inside the
  authenticated plaintext and the receiver checks the length field. So ciphertext size reveals
  only the power-of-two bucket. The largest bucket is 256 KiB; a JSON that would pad past it is
  refused on the sharer's device with "Too much to share at once" (NEW-20, 4.4).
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
- **The sharer approves the recipient, and approval gates reading (F11, NEW-2).** A valid HMAC
  proves only that the claimer held the envelope, and a photographed QR (T1) gives that too. So
  for live shares and joint calendars the envelope carries only P and the sharer's public keys,
  NEVER the projection key (8.3). The sharer's device wraps the projection key to the paired keys
  only after the sharer taps Accept, and Accept is enabled only after both phones show the same
  comparison words: side by side in person, or read aloud over a call. The comparison words are
  derived from canonical(`"zimpost/v1/pair-words"`, `shid`, the sharer's ECDH and ECDSA public
  keys, the recipient's ECDH and ECDSA public keys) with the same iterated hash and length as the
  fingerprint below. Nothing has been wrapped before Accept, so a decline needs no rotation. A
  display name the claimer typed is shown only as "Name typed by them" and is
  never the basis for Accept. If the sharer declines, or the real recipient reports
  "unavailable", the share is cancelled and a new one is offered. An unanswered request expires
  with the share. This costs the old "the sharer's phone need not come back online" property for
  live shares: the sharer's phone must be online to accept. Copy shares (D1) wrap nothing, so
  this is a D2 rule.
- The recipient pins the sharer's public keys from the envelope (trust on first use) and uses them
  for every later unwrap and signature check. A changed key is handled as section 3 says: valid
  only inside a signed grant manifest, then shown as a visible security event (NEW-3).
- **Fingerprint (NEW-18, D2).** Input: canonical(`"zimpost/v1/fingerprint"`, ECDH public key,
  ECDSA public key), each key in its raw uncompressed form. Output: SHA-256 (this design's choice) iterated 5,200 times
  over the previous output and the input (only the iteration count is borrowed from Signal's
  published safety number practice; it is ESTIMATED until checked against three sources before
  D2), truncated to at
  least 80 bits and shown as 8 words from the vendored 1024-word list of 4.2. It is non-skippable
  for live shares and joint calendars.
- **D1 has no fingerprint (NEW-10).** The D1 envelope holds no sharer public key (8.3), so there is
  nothing to compare. In D1 (in person) the authentication is that the code is on the sharer's own
  screen; the sender's name is only text the sender typed and is labelled "Name typed by the
  sender". In D1b (from afar) nothing binds the name to a person; the second code sent by a
  different app or a call is the only binding. Both residuals are stated in T12.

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
    also checks that the decrypted `flow` equals the link's flow and the decrypted `exp` equals
    the server's `exp` (R5-7; the link carries no `exp`). So neither a
    server nor a swapped envelope can downgrade the format or move a QR envelope into the link flow.
- **IV limit (F12).** Random 96-bit IVs are safe up to 2^32 encryptions per key (NIST SP 800-38D).
  Every key is rotated well before that: an envelope key encrypts once; a projection or joint
  calendar key is rotated at 2^30 encryptions or on any revoke, whichever is first.
- **First delivery (NEW-2).** The live-share envelope carries P and the sharer's public keys only,
  never the projection key. The first projection key is wrapped to the recipient's paired keys
  after the sharer's Accept (8.2), exactly like a rotation wrap below. So a photographed QR gives
  a claim but no read access, and the sharer's phone must be online once to accept.
- **Wraps** (M10): ECDH between the two devices, then HKDF whose info is canonical(
  `"zimpost/v1/wrap"`, both public keys, `pid`, `epoch`), then AES-GCM wrapping with AAD =
  canonical(`"zimpost/v1/wrap-aad"`, `pid`, `epoch`, recipient ECDH public key) (NEW-12; AES-GCM is
  preferred to AES-KW, which has no AAD and a fixed IV). Static to static ECDH has no forward
  secrecy; this is stated, not hidden.
- **Blobs** (M1): the wire form `{v, rev, iv, ct, by, at}` gains `epoch` (key generation). Every
  encryption uses a fresh random 96-bit IV from `getRandomValues`, never derived or counter based
  across devices. AAD is canonical(`"zimpost/v1/blob-aad"`, v, `hid` or `shid`, `pid`,
  projection id, `epoch`, `rev`, `by`) (label first, NEW-12), so blobs cannot be swapped between pieces and `by`, `rev` and the epoch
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
  | `zimpost/v1/wrap` | HKDF info for the wrapping key of every wrap | 8.3 |
  | `zimpost/v1/wrap-aad` | AAD of every wrap (NEW-12) | 8.3 |
  | `zimpost/v1/blob-aad` | AAD of every sync blob (NEW-12) | 8.3 |
  | `zimpost/v1/pair` | pairing HMAC | 8.2 |
  | `zimpost/v1/pair-words` | comparison words before Accept (NEW-2) | 8.2 |
  | `zimpost/v1/fingerprint` | fingerprint input (NEW-12, NEW-18) | 8.2 |
  | `zimpost/v1/manifest-sig` | grant manifest signature input (NEW-12) | 8.4 |
  | `zimpost/v1/blob-sig` | blob signature input (NEW-12) | 8.4 |
  | `zimpost/v1/recovery-key` | HKDF info for the recovery wrapping key (NEW-23) | 3 |
  | `zimpost/v1/recovery-aad` | AAD of recovery wraps (NEW-23) | 3 |
  | `zimpost/v1/busy-id` | `K_busy` for opaque ids | 6 |

  HKDF uses an empty salt wherever its input is already a uniformly random secret of at least
  128 bits (the link secret, `K_code`, R, the projection key); this is stated, not an accident.

### 8.4 Look-only and writer signatures (resolves M2, M4)
- AES-GCM is symmetric, so holding a key lets anyone forge ciphertext, including `by`. This departs
  from PLAN 9.3, which wants server and crypto layers both. Look-only is therefore a SERVER rule
  until signatures ship.
- **The grant manifest is mandatory in D2 (NEW-3).** The owner signs a versioned **grant
  manifest** (epoch, members, levels, each member's public keys). For a joint calendar every
  remaining member signs it (D-S9). Readers verify it with the pinned keys and reject a lower
  manifest version. A member's key change and any membership change are valid only inside a
  manifest signed this way; anything else is refused (section 3). The signature input is
  canonical(`"zimpost/v1/manifest-sig"`, manifest fields) (NEW-12). Without this, a server could
  announce a key change with its own key and receive future wraps (T19).
- Open decision D-S7 now covers only per-writer BLOB signatures: ship them in D2 (recommended), or
  accept server-only enforcement of look-only. D1 copy shares need no signature: the receiver gets
  a detached snapshot and has no write path.
- Blob signatures, if they ship, are only meaningful because the writer list is in the signed
  manifest: a server cannot add its own key. They cover canonical(`"zimpost/v1/blob-sig"`, `pid`,
  `epoch`, `rev`, `iv`, `ct`, `by`, `at`) (NEW-12), so a manifest signature and a blob signature
  made by the same owner key can never be confused.
- Honest limit: a read key holder can always read and copy what they received.

### 8.5 Revoke, downgrade, joint calendar, metadata
- **Revoke**: remove that member's grant record for this projection (and their wraps for it),
  rotate the projection key, re-encrypt, re-wrap for the remaining members, and publish a new
  signed manifest. The member's device token is NOT deleted: it is per device and serves that
  device's other shares (NEW-22). The UI says: "They keep what they already saw." The
  server access list change is what stops a revoked member's writes; the rotation is what stops
  their reads. Between the two there is a window (F15): a revoked device that has not yet seen the
  new epoch may still upload at the old epoch until the server ACL change is live. Readers reject
  any blob below the current epoch, so such a write is never shown by a reader that has the new
  epoch; the window is stated, not hidden. A remaining member who has not yet synced the new
  epoch still treats the old one as current and may show such a write until its next sync
  (NEW-24).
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
| T1 | QR photographed over a shoulder, or the link copied to the clipboard | Stranger; another app or device that reads the clipboard | Entry to that one share; for a live share (D2) a claim only, no read access, because the envelope holds no projection key and the sharer must Accept after comparing words (8.2, NEW-2) | 15 min, single use, sharer can cancel (4.4), "Used by N phones" (server reported, may lag), in-app scan as the primary path, no copy or share action on the sharer's screen, Receive clears its field after use and never writes the link back to the clipboard (4.3) | Window of minutes; a copy share cannot be revoked after delivery; a link copied from the `/s/` fallback sits on the system clipboard, which universal clipboard and other apps (after a paste prompt) can read |
| T2 | Link forwarded or intercepted | Anyone with the link | Nothing alone: the key needs the second code | Link secret plus 60-bit second code through PBKDF2 and HKDF, server-gated release, 5-try burn | A store reader alone cannot grind the code: the salt is only in the fragment (NEW-13). Someone holding the server store AND the link can recover the code offline from SHA-256(proof) (millions of GPU-years, ESTIMATED, 4.2), and then the share is open (H1, F10) |
| T3 | Second code guessed | Online guesser | The share | 60-bit code, server-gated release, counter in the strongly consistent record, burn after 5, KDF parameters fixed by version (4.2) | Offline attack by someone holding both the store and the link (T2); the share can be burnt by anyone with the link (T18) |
| T4 | Server or KV compromised | Operator or attacker | Passive: ciphertext and metadata. Active: denial of service, rollback, and key substitution unless pairing and pinning (8.2) are built | End-to-end AES-GCM with AAD and epoch, no key stored, pairing HMAC, pinned keys | Metadata leak accepted (section 8.5); rollback (T20) |
| T5 | Receiver copies what they saw | Recipient | Everything they were sent | None technical; busy allowlist reduces what is sent | Stated in the share sheet |
| T6 | Receiver edits a look-only share | Recipient | Nothing: grant is `view` | Server access list; writer signatures if D-S7 ships | Server-only until signatures ship; needs the slice 17 ACL tests |
| T7 | Revoked member keeps old data | Ex-member | Old snapshots | Key rotation stops new data; UI states it | Cannot be unseen |
| T8 | Lost or stolen phone | Thief | Open app data, own shares | Device lock, PIN vault for private layers, revoke from the other phone, token rotation | PIN review still open (HANDOFF) |
| T9 | Malicious XSS | Attacker | Keys in memory; and the ability to USE non-extractable keys while the page runs | Strict CSP, no inline script, no third-party script, hostile-content rules (5.1) including the renderer gate that also covers Make it mine; identity keys and the recovery wrapping key non-extractable | Every key that is ever wrapped (piece, projection and joint calendar keys) is extractable, so a running XSS can read all of them, not only projection keys (NEW-4, section 3); browsers vary |
| T10 | Push text leaks titles | Push service | Event text | Generic payload only, no content | Existence of a notification |
| T11 | Joint calendar griefing | A member | Deletes or floods the shared calendar | Tombstones keep deleted events, visible member-change events | Needs a visible "Restore" action in D2 |
| T12 | Impersonation by display name | Another member | Trust of the recipient | D2: display name shown with an 80-bit, 8-word fingerprint (8.2), non-skippable, and comparison words before Accept. D1 and D1b: no fingerprint; the name is labelled "Name typed by the sender" (NEW-10) | Users may not compare. D1 (in person): the code on the sharer's own screen is the only authentication. D1b (from afar): nothing binds the name to a person; only the second code, sent by another app or a call, does |
| T13 | A child's data collected | Any | Child data | No child account before `LEGAL`; guests view only | Blocked on Omer Hanegbi or Omri Siri |
| T14 | Double claim or replay of an envelope | Network | A burnt share used twice | Claim state only in a strongly consistent store (Durable Object or one atomic SQL statement on the primary, 4.4); claim nonce; AAD binds the envelope to the token hash and expiry (8.3) | None by design while the rule holds. D1 does not start on KV; a KV-only D1 with a stated race would be the owner's open decision D-S10, not a default |
| T15 | Data in URL logs | Operator | Tokens in logs | Token and key only in the fragment, claim by POST body on explicit tap, token hashed, bodies never logged (CI grep), `no-store` and `Referrer-Policy: no-referrer` on `/s/` and every share route (4.5), browser-level test that no URL, header or log line holds the token or key (12) | A fragment can stay in browser history, session restore or tab sync (`replaceState` only reduces it, 4.1); bounded by the 15-minute or 24-hour expiry |
| T16 | Hostile share content | Malicious sharer | Script in the key-holding origin, phishing, bidi tricks, memory exhaustion | Section 5.1: textContent only, caps, bidi strip, link rules, validation before store, repeated on sync pull; merging into the calendar views AND Make it mine stay disabled until the renderer DOM test passes, and copied events keep `from` for life (NEW-1) | Validation bugs; strict CSP is the backstop |
| T17 | Malicious code delivery | Anyone who can change what zimpost.com serves | Keys and content in the page | What exists (NEW-5, checked 2026-12-09): CI guards on every PR; a private GitHub repository and a Cloudflare account that only the owner controls; strict CSP; no third-party script. GitHub branch protection is NOT available on this private repository's plan (the API answers 403) and there is no CODEOWNERS file, so nothing technically blocks a merge. The worker updates itself from the server on return to the app, so a release is fixed only until the server serves another. Rule added by this design (D-S11): a PR that changes the share, crypto or `/s/` paths needs an independent security review and the owner's written yes before merge, an exception to the self-merge rule. D1 also records in `docs/ops.md` that two-factor sign-in is on for the GitHub and Cloudflare accounts | Accepted, true of any web end-to-end encryption, and here the merge rule is procedural, not enforced; stated to the owner in one sentence |
| T18 | Share burnt by guessing | Anyone with the link | Denial of service on one share | Sharer re-issues | Accepted, stated in the UI |
| T19 | Public key substitution | Active server | Future projection keys | Pairing secret HMAC, pinned sharer keys, comparison words before any wrap (NEW-2), signed grant manifest for any key change (NEW-3), fingerprint | Needs section 8.2 built before D2 |
| T20 | Rollback or replay of old blobs | Active server or a member | Stale data shown as current | Epoch in AAD, readers reject lower epochs | Same-epoch rollback stays residual unless a signed head ships |
| T21 | Storage or quota exhaustion by creating shares | Anyone who learns the app key; a bug in the owner's app | Server storage, write budget, cost | Create needs the app key; global caps (50 live shares, 10 MB, 30 creates a day) and the 400 KB body cap, all checked before storing (4.4); expiry deletion (4.4) | Caps are ESTIMATED; a leaked app key lets someone fill the caps and block new shares until it is rotated |
| T22 | Received data overwrites or poses as own data | Malicious sharer | Changed or deleted own events; a fake "own private" piece | Receiver-generated ids in a `shid` namespace, sender `pid`, `sid` and `level` rejected, allowlist schema with `__proto__` and unknown keys rejected, `from` kept on Make-it-mine copies for life (5.1, NEW-1) | Validator bugs; the DOM and fixture tests (12) are the check |
| T23 | Hostile reminders | Malicious sharer | Notification text on the receiver's phone at a time the sender picks | No alarm crosses in the schema; receiver reminders off by default, own wording plus a cleaned title and the share badge (5.1) | A receiver who turns reminders on still sees the sender's title at event time |
| T24 | Link on the clipboard | Other apps, universal clipboard, a shared computer | The one-factor `q` link within its 15 minutes, or half of a `c` share | In-app scan first; paste is a fallback; Receive clears its field; the app never copies a link (4.3) | The `/s/` "Copy link instead" puts it on the clipboard by the user's own tap; stated in the UI. For D1b paste is the main path, not a fallback (4.2, NEW-11); there the clipboard holds half of the secret, the page warns after the copy, and Receive offers "Clear clipboard" |
| T25 | Stale or poisoned service worker serves an old or changed `/s/` or Receive script | A past release still cached; anyone who changed what zimpost.com served once | Old or hostile code that sees the fragment | `sw.js` never answers `/s/` (4.5), so that page is always fetched from the network; the app's worker updates on return to the app and only a clean page activates a new one (CLAUDE.md, Update delivery); Receive ships in the app release, which stays fixed only until the server serves another (NEW-5) | A poisoned release stays until the next good release reaches the device (T17). An install still on a pre-D1 release, offline, answers `/s/` with the app shell and keeps the fragment in its address bar; the D1 boot clears a share-shaped hash (4.5 item 4); bounded by expiry |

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
  WebAssembly, so no `wasm-unsafe-eval`; F9). `BarcodeDetector` is off by default in Safari, so
  the iPhone Receive proof uses the pure-JavaScript decoder (R5-11). QR, draw side: the generator's output passes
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
- Headers: the `/s/` answer carries the five headers of 4.5, with `camera=()` as the browser
  receives it, and a browser test shows `/s/` cannot open the camera (NEW-15); the
  `/api/share/*` answers carry `no-store`, `no-referrer` and `nosniff` (on a preview deploy,
  since Functions do not run locally); `sw.js` does not answer `/s/`; the D1 boot clears a
  share-shaped hash (4.5 item 4).
- Production check (NEW-6): a preview deploy does not see what Cloudflare adds on the production
  host only. After every release that touches `/s/`, a check fetches `https://zimpost.com/s/`
  and its script and compares them byte for byte with the repository files, and a headless
  Chrome run against production (with no real share in the fragment) records zero requests after
  load and no CSP violation. This needs the owner to turn off automatic script injection and
  HTML-rewriting features for zimpost.com first (15, D1 needs first); until then the check fails
  by design. Because those features can be turned on in the dashboard without a release, the
  byte-equality part also runs in the hourly `.github/workflows/uptime.yml` (R4-7).
- Pending-receive record (NEW-9): a test asserts the record is deleted on confirm, on a final
  `unavailable`, after 10 minutes, and by the start-up sweep, and that it is never in an export
  or a sync push.
- Make it mine (NEW-1): disabled while the renderer DOM test fails; after it is enabled, the
  hostile fixtures are rendered again through the calendar views and the edit form after Make
  it mine, and a copied event still carries `from` after an edit. Make it mine, edit a copy, Leave: the copy
  is still there, whole (R4-3).
- Receive accepts only `https://zimpost.com/s/#` (NEW-19): another host, `http:`, `/s` without the
  slash and a lookalike host are refused before any request.
- iPhone: "Install Zimpost" on `/s/` opens the home page, not an install from `/s/` (NEW-7).
- No body logging: a CI grep fails on `console.` calls in `functions/` that print a request body,
  token, nonce, proof or `sc`.
- Claim protocol: 50 parallel claims with different nonces against the real binding on a preview
  deploy yield exactly one winner; a repeat with the winning nonce returns the same envelope;
  confirm deletes the ciphertext; cancel deletes it in every state; a lapsed and an expired share
  answer "unavailable"; unknown and used tokens get identical answers (and similar timing,
  measured, with the cost per million unknown-token claims recorded, NEW-25); 5 bad proofs or
  20 claim calls give `burnt` (NEW-17); a share claimed just before `exp` still resumes with the
  winning nonce after `exp`; the caps and rate limits of 4.4 answer 413 or 429 and store nothing; a wrong content type answers
  415; claim and confirm work without the app key and every other route still needs it (R4-2).
- Expiry deletion: a share left unclaimed is gone from the live store within one hour after `exp`.
- Recovery history (R5-3): re-read the two Cloudflare pages of 4.4 and record the window for the
  store actually bound and the owner's plan.
- Envelope: tampered AAD fields (version, flow, token hash, expiry) each fail to decrypt; an
  envelope for flow `q` offered to a `c` link fails; an unknown version is refused.
- Hostile fixtures, run through the validator AND through the real calendar views (5.1 item 4),
  the separate list view used while the gate is off, the pre-accept quoted box (5.1 item 11) and
  the Layers chips (`site/js/widgets/calendar.js` renders calendar names there today) (R4-4),
  and the At-a-glance "Next" line (`site/js/widgets/glance.js`, R5-6):
  `__proto__`, `constructor` and `prototype` keys at several depths; an unknown key; an event or
  calendar id equal to an existing own piece id; sender `pid`, `sid: "me"` and
  `level: "private"`; padded plaintext and ciphertext 1 byte over the cap, a JSON that pads
  past the largest bucket (NEW-20); an `attendees` or `organizer` field (NEW-8); nesting depth
  5; 2,001 events;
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
offline-attack figure from both and record it (F10). Test that no request URL, header or body
sends the salt or the link secret to the server (NEW-13), and that Receive offers "Clear
clipboard" after a paste (NEW-11).

**Before D2:** test vectors for wrap and unwrap of a piece key between two simulated devices,
revoke-and-rotate, the pairing HMAC rejecting a substituted public key, the sharer approval step
(8.2) with no projection key in the envelope and no wrap before Accept (NEW-2), a key change
without a signed manifest refused (NEW-3), a recovered device re-paired by a new QR (NEW-4),
fingerprint and comparison-word vectors (NEW-18), each label of the 8.3 table used once
(NEW-12), a replayed lower epoch rejected; KV delete propagation time; the per-recipient versus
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
about network addresses and timing at create and claim (section 8.5). For the first of these,
the facts to send with it (R5-3): "Cloudflare keeps a restorable history of the store for 7 days
(Cloudflare SQL, Free plan) or 30 days (Cloudflare SQL on the Paid plan, and SQLite-backed
Durable Objects); deleted ciphertext stays in that history until it ages out. It cannot be read
without the key, which the server never holds." (ESTIMATED, sources in 4.4.) No view is given here.
Added by the second review (F13), same recipients, no view given here: the `full` detail level
can carry attendee and organiser data of third parties (calendars imported from elsewhere hold
other people's names and email addresses). May those cross in a share, and on what terms? Until
answered, D1 `full` carries only title, time, place and notes; attendees and organisers are not in
the D1 schema. This is a build gate, not a legal view. The question is also on the OWNER DESK
(`reports/owner-desk-2026-12-08.md`).
Added by the third review (section 4 of that report), same recipients, no view given here: may a
receiver keep a Make-it-mine copy of a sharer's events without any notice to the sharer, and
what must the share sheet tell the sharer beforehand? D-S3 keeps its default only until this is
answered; Make it mine is also gated by the renderer test (5.1 item 4).

## 14. Open owner decisions (defaults apply if unanswered, except D-S10, which has none)
- D-S1: Admin sees a child's space (PLAN section 12 item 3). Default: yes, shown plainly. LEGAL.
- D-S2: Second code is six words or 12 base32 characters (at least 60 bits; the six-digit option
  is removed). Open: add a PAKE later. Default: words, no PAKE yet.
- D-S3: "Make it mine" silently or with a notice to the sharer. Default: silently, stated up front.
  The default waits on the section 13 question for Omer Hanegbi or Omri Siri (NEW-1, review 3).
- D-S4: First sharing release is copy only (D1), live later (D2). Default: yes.
- D-S5: Fingerprint from D2: at least 80 bits as 8 words (8.2, NEW-18), non-skippable for live
  shares and joint calendars. D1 and D1b have no fingerprint (NEW-10). Default: yes.
- D-S6: Optional sign-in later or never (HANDOFF item 6). Default: never until `LEGAL` item 2.
- D-S7: Per-writer BLOB signatures (ECDSA) in D2, or server-only look-only enforcement (8.4).
  Default: signatures in D2. The signed grant manifest is no longer part of this choice: it is
  mandatory in D2, because without it a server could announce a key change (NEW-3).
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
- D-S11 (NEW-5, R4-1): a PR that changes the share routes, the crypto code, `site/s/` or the 5.1
  render paths is merged only after an independent security review and the owner's written yes in
  that session, an exception to the self-merge rule. Nothing technically enforces it (no branch
  protection on this plan). The rule is copied where a build session takes its orders: the D1
  entry in `docs/PLAN.md` (its brief says "Do not merge; write the review request to the OWNER
  DESK" instead of "merge it yourself") and `docs/HANDOFF.md`, and the two-line exception in the
  `CLAUDE.md` Git section (owner's yes, 2026-12-10); the owner's global rules file is an owner
  action. Default: yes.
  PROPOSED wording after review 5 (R4-1 remainder, R5-1), waiting on the owner's yes (OWNER DESK,
  "Zimpost PR 117, sharing design review 5", decision 1); until that yes the text above stands:
  a PR that touches `functions/api/share.js`, `functions/_lib/guard.js`, `site/_headers`,
  `site/sw.js`, `site/s/`, `site/js/lib/pieces.js`, `site/js/lib/share-gate.js`, any
  `site/js/lib/*crypto*` or `*share*` file, the Receive screen, a 5.1 render file listed in the D1
  slice, `scripts/check.py`, `scripts/test_api_matrix.js` or `scripts/browser/test_share_render.py`
  is never merged by the session that built it; that session writes a review request to the OWNER
  DESK. It merges only after an independent review (a session the builder did not start) passes
  and the owner writes yes.

## 15. Build map
| Slice | Builds from this design | Needs first |
|---|---|---|
| D1 | One-time copy by round QR; `/s/` static page; envelope (8.3) and claim protocol (4.4); `functions/api/share.js`; headers, worker bypass and guard (4.5); in-app Receive screen with camera scan and paste; hostile-content validation and the calendar renderer conversion (5.1); Make it mine, gated by the renderer DOM test (5.1 item 4); pending-receive record (4.4); boot clears a share-shaped hash (4.5); Leave | An independent security review passes this revision (the fifth failed on R4-1, section 20); GitHub Actions runs on this repository, so CI and the hourly check have evidence (R5-9); D-S11 is in force for every D1 PR; the owner turns off automatic script injection and HTML rewriting for zimpost.com, so the production check of section 12 can pass (NEW-6); two-factor sign-in on the GitHub and Cloudflare accounts recorded in `docs/ops.md` (NEW-5); the section 12 platform and iPhone proofs; a strongly consistent store (Durable Object or Cloudflare SQL) bound by the owner, moved from slice 17, or the owner's written answer to D-S10; `camera=(self)` |
| D1b | Link plus second code (4.2), paste as the main path with the clipboard warning (NEW-11) | D1; the strongly consistent attempt counter proved; PBKDF2 cost measured and written into version 1; the 4.2 offline figure recomputed (F10) |
| D2 | Live shares and the joint calendar; pairing with sharer approval (8.2, F11); key-change security event (3, F11); `K_busy` ids (6, F12); epoch and AAD; revoke and rotate; ACL; signed grant manifest (8.4, mandatory); blob signatures if D-S7; comparison words before any wrap (8.2); recovery re-pairing (3) | PLAN slices 17 to 19, KV setup by the owner, an Opus review of the crypto that re-checks NEW-2, NEW-3, NEW-4, NEW-12, NEW-18, NEW-21, NEW-22 and NEW-24 (section 18) |
| D3 | Control centers | D2, `LEGAL` items 5, 7, 8 |
| D4 | Notifications | D2, push proof, `LEGAL` item 3 |

Review needed before D1 starts: a sixth security review of sections 4, 5.1, 8.3, 12, 13, 14, 15
and 20, and the `docs/PLAN.md` and `CLAUDE.md` lines named in section 20 (this revision answers
the fifth), and the owner signs the plain-words lines in sections 3, 5 and 8.

## 16. Review labels: what holds, and what is open
"Written" means the document now specifies it; the build must still meet it and the section 12
proofs must still pass. Nothing here is closed by a test yet.

| Label | Status after this revision | Where |
|---|---|---|
| H1 | Written: KDF parameters fixed by version, salt and secret lengths stated, offline residual stated (store AND link, NEW-13); the cost figure waits for a measurement (section 12) | 4.2, T2, T3 |
| H2 | Written for D2: pairing with canonical HMAC, comparison words, and no projection key before the sharer's Accept (NEW-2) | 8.2, 8.3 |
| H3 | Written: the `/s/` page never claims; in-app scan is the primary path. Open: the iPhone proof | 4.3, 12 |
| H4 | Written: allowlist schema, receiver ids, renderer conversion that also gates Make it mine (NEW-1), colour, dates, alarms, caps | 5, 5.1, T16, T22, T23 |
| H5 | Holds (unchanged) | Principle 2, T17 |
| H6 | Written: one consistency rule and the full state machine. Open: the platform proof, or D-S10 | 4.4, 12, 14 |
| M1 | Written: canonical encoding, D1 envelope AAD, IV limit | 8.3 |
| M2 | Written: signed grant manifest mandatory in D2 (NEW-3); blob signatures conditional on D-S7 | 8.4 |
| M3 | Written: storage place of the non-extractable recovery wrapping key, two labels, re-pairing after recovery, key change only in a signed manifest (NEW-3, NEW-4, NEW-23) | 3 |
| M4 | Holds (unchanged) | 5, T6 |
| M5 | Written: fragment only; `replaceState` reduces, does not remove; no copy action | 4.1, T15 |
| M6 | Written: allowlist, `K_busy`, padding scheme, expansion horizon | 6 |
| M7 | Open: write budget (D-S8), D2 planning | 8.1 |
| M8 | Written: claim only on the tap in Receive; `/s/` sends nothing | 4.1, 4.3, 4.4 |
| M9 | Open: membership rule (D-S9), recommended text given | 8.5 |
| M10 | Written: label table complete with one prefix, including blob, wrap, signature, fingerprint and recovery labels (NEW-12, NEW-23); rejection sampling; wraps | 4.2, 8.3 |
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

## 18. Third review findings (NEW-1 to NEW-25) and how this revision answers them
Source: `reports/zp-d0-review3-2026-12-09.md` (third review, 2026-12-09, in the workspace, outside
the repo). "Fixed" means the text now says it; the build and the section 12 proofs must still meet
it. Rows marked D2 are written now and re-checked by the D2 crypto review (15) before D2 builds.

| Finding | Grade | Section changed | Disposition |
|---|---|---|---|
| NEW-1 Make it mine bypasses the renderer gate | BLOCKER | 5, 5.1 items 3 and 4, 12, 13, 14 (D-S3), 15, T9, T16, T22 | Fixed: Make it mine is inside the gate and disabled until the DOM test passes; the edit form is converted too; copies keep `from` for life; fixtures re-run after Make it mine. Consent question added for Omer Hanegbi or Omri Siri |
| NEW-2 envelope carries the projection key before approval | SHOULD (D2) | 2, 8.2, 8.3, 12, 16 (H2) | Fixed: envelope holds P and public keys only; comparison words, then Accept, then the first wrap |
| NEW-3 key change authenticated only if D-S7 ships | SHOULD (D2) | 3, 8.2, 8.4, 14 (D-S7), 12, 16 (M2) | Fixed: the signed grant manifest is mandatory in D2; D-S7 now covers blob signatures only |
| NEW-4 piece keys extractable, recovery key home, re-pair after recovery | SHOULD (D2) | 3, T9, 12, 16 (M3) | Fixed: which keys are extractable, where the non-extractable recovery wrapping key lives, recovery means new keys and a new QR |
| NEW-5 T17 claims branch protection, required review, pinned release | SHOULD | T17, T25, 14 (D-S11), 15 | Fixed, with one part disputed: the claims are removed and the residual says nothing technically blocks a merge. Disputed: CODEOWNERS would enforce nothing, because branch protection is not available on this private repository's plan (the API answers 403, checked 2026-12-09); so the approval rule is procedural (D-S11). Two-factor sign-in recorded in `docs/ops.md` is a D1 prerequisite |
| NEW-6 production injection unseen by the preview test | SHOULD | 12, 15 | Fixed, adapted: byte-equality and zero-request checks on production. The report assumed injection is already off; CLAUDE.md says Cloudflare adds its analytics script on production today, so turning it off is an owner action listed in D1 "needs first" |
| NEW-7 "Install Zimpost" on `/s/` blocked by the manifest CSP | SHOULD | 4.3, 12 | Fixed: a plain link to `/`, no manifest on `/s/` |
| NEW-8 attendees both in and out of D1 | SHOULD | 5.1 item 10, 6, 12 | Fixed: not in the D1 schema; a bundle carrying them is rejected |
| NEW-9 crash resume needs token and key at rest | SHOULD | 4.4, 4.5 item 5, 12, 15 | Fixed: one pending-receive record with a deletion rule, a start-up sweep and a test |
| NEW-10 D1 has no fingerprint | SHOULD | 3, 5.1 item 8, 8.2, T12, 14 (D-S5), appendix A (L5) | Fixed: no fingerprint before D2; "Name typed by the sender"; residuals for D1 and D1b in T12 |
| NEW-11 D1b paste path and clipboard | SHOULD (D1b) | 4.2, T24, 12, 15 | Fixed: paste is the D1b main path; warning text and "Clear clipboard" |
| NEW-12 labels for blob AAD, wrap AAD, signatures, fingerprint | SHOULD (D2) | 8.2, 8.3 (table), 8.4, 16 (M10) | Fixed: every label in the table, label first in each input |
| NEW-13 offline residual overstated | NOTE | 4.2, T2, T3, 12, 16 (H1) | Fixed: needs the store AND the link; a test that the salt never leaves the device |
| NEW-14 `/s/` shares storage | NOTE | 4.3, 4.5 item 6 | Fixed: the guard bans storage, network and `eval` names in the `/s/` script |
| NEW-15 `/s/` inherits `camera=(self)` | NOTE | 4.5 item 1, 12 | Fixed: `/s/*` sets `camera=()`; the header merge is ESTIMATED and tested in a browser, with a fallback |
| NEW-16 "highest version seen" | NOTE | 4.1 | Fixed: a minimum accepted version shipped in each release |
| NEW-17 no `burnt` state, claim versus `exp`, counter SQL | NOTE | 4.4, 12 | Fixed: `burnt` row, the claim window governs after a claim, one atomic statement per counter |
| NEW-18 fingerprint input and strength | NOTE (D2) | 8.2, 12, appendix A (L5) | Fixed: labelled input of both public keys, at least 80 bits from an iterated hash; the iteration count is ESTIMATED until three sources agree |
| NEW-19 Receive accepts any address | NOTE | 4.3, 12 | Fixed: only `https://zimpost.com/s/#` |
| NEW-20 padding at the cap overflows | NOTE | 4.4, 5.1 item 10, 6, 12, T21 | Fixed: the cap is on the padded plaintext; a larger bundle is refused on the sharer's phone; the create body cap rises to 400 KB for base64 |
| NEW-21 `persist()` | NOTE (D2) | 3 | Fixed: request persistent storage, warn if refused |
| NEW-22 revoke deletes a per-device token | NOTE (D2) | 8.5 | Fixed: revoke removes that member's grant record and wraps, not the device token |
| NEW-23 recovery label used twice | NOTE (D2) | 3, 8.3 (table), 16 (M3) | Fixed: `recovery-key` and `recovery-aad` |
| NEW-24 lagging readers see the revoke window | NOTE (D2) | 8.5 | Fixed: stated as part of the window |
| NEW-25 cost and timing of unknown-token claims | NOTE | 4.4, 12 | Fixed: stated; cost and timing measured in the claim tests |

Found while fixing, not in the report: the size caps did not say whether they meant padded
plaintext or ciphertext, and a base64 ciphertext near the cap did not fit the old 300 KB body cap
(both now in 4.4, with NEW-20); and the report's open question on how a pre-D1 worker treats `/s/`
is answered from the code in 4.5 item 4 and T25.

## 19. Fourth review findings (R4-1 to R4-16) and how this revision answers them
Fourth review file: `reports/zp-d0-review4-2026-12-10.md` (workspace, outside the repo). It
reviewed `8bec8a0`; it closed 23 of the 25 third-review findings and found NEW-5 and NEW-25 partly
open, which continue as R4-1 and R4-6.

| Finding | Grade | Where | Outcome |
|---|---|---|---|
| R4-1 D1 review gate in no file a build session obeys | BLOCKER | 14 D-S11, 15; `docs/PLAN.md` D1 entry; `docs/HANDOFF.md` | Partly fixed (review 5; the remainder is in section 20). Fixed in CLAUDE.md, PLAN and HANDOFF: the D1 entry copies the section 15 "needs first" list and replaces "merge it yourself" with "Do not merge; write the review request to the OWNER DESK" for any PR touching share routes, crypto, `site/s/` or the 5.1 render paths. The `CLAUDE.md` Git section has the two-line exception (owner's yes in session, 2026-12-10). The `check.py` guard is not small (CI has no reliable PR body to read): a backlog row in `docs/IDEAS.md` ("Sharing D1"). The global rules file is an owner action, not this PR |
| R4-2 create cannot pass `guard.js` | SHOULD | 4.4 (`guard.js` changes, size limits), 12 | Fixed: per-route body limit (8 KB default, 400 KB create, 1 KB for the rest), `application/json` required (415), 413 for "too big" in 4.4 and 12, `appKey: false` for claim and confirm with a carve-out and test in `test_api_matrix.js` |
| R4-3 Leave can delete own edited copies | SHOULD | 5, 5.1 item 3, 12 | Fixed: one verb (copies); copies live in the receiver's own namespace; Leave deletes by namespace only, never by `from`; test: Make it mine, edit, Leave, copy stays |
| R4-4 renderer gate is a promise | SHOULD | 5.1 item 4, 4.5 item 6, 12 | Fixed: one constant `SHARE_RENDER_GATE` in `site/js/lib/share-gate.js`; the guard fails if it is on while the DOM test file is missing or does not name each view (coverage itself is for the D-S11 review); fixtures also run through the list view, the pre-accept box and the Layers chips |
| R4-5 imported UIDs fail the id rule | SHOULD | 6 | Fixed: every D1 bundle, `full` and `busy`, uses fresh random ids; source ids and UIDs never enter a bundle |
| R4-6 rate rule has no fallback | NOTE | 4.4 rate limits | Fixed: an in-function per-address limit in the consistent store (keyed hash, 10 minutes); with neither, D1 does not start |
| R4-7 production check only on `/s/` releases | NOTE | 12 | Fixed: the byte check also runs in the hourly `uptime.yml` |
| R4-8 calendar names uncapped | NOTE | 5.1 item 10 | Fixed: 60 characters, same text rules as the bundle name |
| R4-9 received `sid` and `level` unnamed | NOTE | 5.1 item 3 | Fixed: `sid: "recv"`, `level: "received"`, kept on Make-it-mine copies with `from` |
| R4-10 first-claim SQL has no proof test | NOTE | 4.4 | Fixed: `AND (ph IS NULL OR ph = ?)` in the same atomic statement |
| R4-11 two state vocabularies | NOTE | 2 | Fixed: section 2 states are D2 grants; D1 uses the 4.4 table |
| R4-12 received layer `url` | NOTE | 5.1 item 3 | Fixed: a received layer's source has no `url` and no open action |
| R4-13 new store needs a version bump | NOTE | 4.4 pending-receive record | Fixed: `zimpost` database, version 1 to 2, additive, `onversionchange` closes |
| R4-14 copies exceed the edit form limits | NOTE | 5.1 item 12 | Fixed: the D1 slice raises `cal-form.js` limits to the item 10 caps, with a test that nothing is cut |
| R4-15 export wording | NOTE | 5 | Fixed: export goes through the ICS writer's `escapeText` |
| R4-16 where the sharer keeps `sc` | NOTE | 4.4 (who may do what) | Fixed: `sent-shares` store, never synced or exported, deleted at a final state or 24 hours after `exp` |

## 20. Fifth review findings (R5-1 to R5-11) and how this revision answers them
Fifth review file: `reports/zp-d0-review5-2026-12-10.md` (workspace, outside the repo). It
reviewed `cb8374021`; it ruled every review 4 item fixed except R4-1 (partly fixed).

| Finding | Grade | Where | Outcome |
|---|---|---|---|
| R4-1 remainder: one gate wording, never merged by its own session | BLOCKER (carried) | 14 D-S11; `docs/PLAN.md` 13 and D1 entry; `CLAUDE.md` Git | Partly fixed. PLAN section 13 now names the D-S11 exception. The `CLAUDE.md` wording replaces two lines the owner approved, so the exact new text is on the OWNER DESK (decision 1) and in 14 as PROPOSED; it is applied after the owner's yes. The global rules file is the owner's own change |
| R5-1 gate scope leaves out security files | SHOULD | 14 D-S11 (PROPOSED), OWNER DESK decision 1 | Waiting on OWNER DESK decision 1: the explicit path list is written there and in 14 |
| R5-2 `level: "received"` not allowed elsewhere | SHOULD | 5.1 item 3; `docs/PLAN.md` 5 (decision 26), 9.2, 9.6; `CLAUDE.md` Widget rules | Fixed in PLAN and the design: `recv` and `received` are allowed values; code refuses an unknown `level` or `sid` and never defaults it, with a test. `CLAUDE.md` Widget rules carry the same exception (owner's yes in session, 2026-12-10) |
| R5-3 retention ignores platform recovery copies | SHOULD | 4.4 (platform recovery history), 12, 13 | Fixed: the one-hour target now names the live store only; 7 or 30 days named with links, ESTIMATED (one vendor page each), purge and plan dependence UNKNOWN; the sentence goes to Omer Hanegbi or Omri Siri with no view |
| R5-4 free-plan rate rule cannot say 30 per 10 minutes | NOTE | 4.4 rate limits | Fixed: the function-side limit is the expected path on the free plan |
| R5-5 PLAN D1 has no Goal, Done or Verify | NOTE | `docs/PLAN.md` Slice D1 | Fixed: Goal, Files, Done and Verify lines, and the owner-signature item in Needs first |
| R5-6 At-a-glance "Next" line not named | NOTE | 5.1 item 4, 12 | Fixed: `glance.js` is named as a render path and in the fixture list |
| R5-7 link has no `exp` | NOTE | 8.3 | Fixed: flow equals the link's, `exp` equals the server's |
| R5-8 `/s/` keeps `img-src 'self'` | NOTE | 4.5 item 1 | Fixed: `img-src 'none'`; the page is text only |
| R5-9 CI cannot run today | NOTE | 15; `docs/PLAN.md` Slice D1 | Fixed: "GitHub Actions runs on this repository" is a D1 need |
| R5-10 Permissions-Policy combination | NOTE | 4.5 item 1 | Fixed: `! Permissions-Policy` detach line, `/s/*` block after `/*`; ESTIMATED, the browser test and fallback stay |
| R5-11 Safari ignores Permissions-Policy | NOTE | 4.3, 4.5 item 1, 12 | Fixed: `mediaDevices` and `getUserMedia` in the guard names; the header is called a Chromium-only layer; the iPhone proof uses the pure-JavaScript decoder |

## Appendix A. First review findings L1 to L8
Restated from `d0-crypto-review.md` (first Opus review, kept outside the repo) so that later
reviews can check them here (F14).

| Label | First review asked | Where answered | Holds? |
|---|---|---|---|
| L1 | T1 must not list "revoke" as a mitigation: a copy share cannot be revoked after delivery | T1 lists cancel, not revoke: cancel deletes the server ciphertext before or during a claim (4.4); the residual says a delivered copy cannot be revoked | Holds |
| L2 | Warn that the second code must go by a different app or a call | 4.2, first bullet | Holds |
| L3 | List the metadata the server sees (addresses and timing, social graph, device token id, change times, sizes) | 8.5, "Server-visible metadata"; 13 for retention | Holds |
| L4 | Token expiry and rotation | Section 3: lifetime cap 90 days (ESTIMATED), rotated at every key rotation, D2 only (D1 has no device token) | Partly: the figure is ESTIMATED and the rotation is built in D2 |
| L5 | A "short" fingerprint can be ground | 8.2 and T12: at least 80 bits as 8 words from an iterated hash (NEW-18); D1 has none (NEW-10) | Holds for D2 |
| L6 | Offers are pull-only; no sender text before an explicit open | Section 9, second bullet; 5.1 item 11 | Holds |
| L7 | `no-store` on share and sync routes | 4.4 and 4.5 (in function code, since `_headers` does not reach Functions) | Written; proved by the section 12 header test |
| L8 | Test vectors: tampered AAD, replayed epoch, substituted key, 50 parallel claims, hostile fixtures | Section 12 (D1 and D2 lists) | Written; the tests are built in D1 and D2 |
