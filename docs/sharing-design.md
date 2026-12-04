# Sharing design (D0, widens PLAN slice 16)

Status: DESIGN ONLY, no code. Written 2026-12-04, revised the same day after an Opus crypto and
protocol review (findings are cited below as H1 to H6, M1 to M10, L1 to L8; section 16 lists what
is closed and what is open). Extends PLAN section 9 (data model, roles, sync, encryption), which
stays the base. Anything here that contradicts section 9 wins for sharing by QR or link; the rest
of section 9 is unchanged. Not legal advice: every legal point is marked `LEGAL` and goes to Omer
Hanegbi or Omri Siri. Facts about outside systems carry no claim of three sources yet: they are
labelled ESTIMATED and listed in section 12 for proof before the slice that needs them.

Naming: "D1" in this document is OUR slice (copy by QR). Cloudflare also sells a database called
D1; this document writes it as "Cloudflare SQL" to avoid the clash.

Owner wishes this answers (owner brief 2026-12-04, section 3): QR or link share, one or several
calendars bundled under a new name, look-only by default, copy or live, full detail or busy-only,
a joint calendar both sides edit, "Make it mine", leave cleanly, a one-time link with a second
check, a friend who scans lands on the shared calendar at once, reminders, no accounts.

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
  envelope key and stored on the server until claimed (section 4.4).

## 3. Identity without accounts
- Each device makes two key pairs on first need (not at install: nothing is created for a person
  who never shares): ECDH P-256 for key wrapping and ECDSA P-256 for signing (Web Crypto keeps
  them separate). Both are non-extractable where the browser allows. Both public keys are the
  member's identity inside a space and are pinned together (section 8.2).
- A member also picks a **display name** (length capped, section 5.1) shown only to people they
  share with, always beside the fingerprint. It is encrypted inside the share, never sent in clear.
- A server token is a random 256-bit value made on the device. The server stores only a hash of
  it. It proves "same device as before"; it is not a person's identity. It has a lifetime cap and
  is rotated at every key rotation (L4).
- **Recovery (resolves M3).** A non-extractable key cannot be rebuilt from any code, so recovery
  does not try. The owner holds a recovery secret R (128 bits or more, written down, never stored
  by us). Each owner piece key is also stored wrapped under a key derived from R by HKDF
  (label `recovery/v1`). On a new device the identity key pairs are simply regenerated and the
  owner re-wraps their pieces from R. Projection keys for live shares are the only keys made
  extractable (the sharer must wrap them); this is stated under T9. Shares to a lost device are
  re-offered by the sharer after the new public keys are registered and re-paired (section 8.2).
- Plain words for the owner: "Your phone holds your key. Nobody has a password. If you lose the
  phone and the recovery code, shared items are re-sent by the person who shared them."

## 4. Ways to receive a share
All three produce the same envelope. They differ only in how the envelope key reaches the other
phone.

### 4.1 Round QR, in person (the default)
- The sharer taps Share, picks the bundle, detail, mode, then a code appears. It is a round QR
  (`qr-code-styling`, MIT, to verify, section 12).
- The link is `https://zimpost.com/s#<token>.<key>`. Token and key are BOTH in the fragment, never
  in the path (M5): a path appears in edge logs, analytics and link-preview fetches, and a
  prefetching bot could burn the share first. A fragment is not sent to the server by a browser.
  A standard QR holds far more than this (ESTIMATED, about 2.9 KB binary at the largest size).
- Nothing is claimed on page load. The claim is a POST with the token in the body, sent only
  after an explicit tap (section 4.4). The page removes the fragment from the address bar with
  `history.replaceState` straight after reading it, so it does not stay in history or tab sync (M8).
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
- Derivation on the device:
  1. `K_code = PBKDF2(code, salt, iterations)`. The client clamps the salt length and iteration
     count to a minimum and refuses a lower value from the server (a malicious server could
     downgrade them). Starting target is 600,000 iterations of SHA-256, to be measured (section 12).
  2. `proof = HKDF(K_code, "zimpost/v1/proof")` is sent to the server. `K_key = HKDF(K_code,
     "zimpost/v1/envelope-key-material")` never leaves the device.
  3. The envelope key is `HKDF(IKM = len(link secret) || link secret || len(K_key) || K_key,
     "zimpost/v1/envelope")`, with length-prefixed concatenation as input.
- The server stores only SHA-256(proof) and the envelope ciphertext, never `K_code` or `K_key`. It
  releases the ciphertext only to a request carrying a proof that matches, counts failures per
  token and burns the token after 5.
- Honest residual (H1, replaces the earlier "no offline guessing" claim): the gating protects only
  while the server is honest and the ciphertext does not leak. Someone who holds the link AND can
  read the server store can test code guesses offline against the ciphertext and against the
  stored hash. At 60 bits and the iteration count above the ESTIMATED cost is years per GPU, days
  for a well funded attacker. A PAKE (SPAKE2 or OPAQUE, vendored) would remove the offline oracle;
  it is a later upgrade, not required at 60 bits (open decision D-S2). A memory-hard KDF by
  WebAssembly is not used: it needs `wasm-unsafe-eval` in the CSP.
- Denial of service is accepted: anyone holding the link can burn the share with 5 bad tries. The
  sharer re-issues. The UI says so.
- Expiry: 24 hours, single use.

### 4.3 What the person who scans sees
- **The installed app is where a share lands (H3).** On iOS the camera opens a link in Safari, not
  in the Home Screen app, and the two have separate storage (ESTIMATED, to prove on an iPhone,
  section 12). A Join made in Safari would create keys the installed app cannot see, and Safari
  storage can be evicted. So the Safari page never joins.
- D1 includes an in-app **Receive** screen that scans through the camera (`getUserMedia` with a
  vendored decoder) or accepts a pasted link. The Safari page is a read-only preview that says
  "Open Zimpost on your Home Screen and tap Receive" and offers the link for copying. The key is
  not re-exposed by the handoff: it travels only inside the copied link.
- A person with no Zimpost yet sees the read-only preview in the browser (decrypted in memory, so
  a reload needs the same claim nonce, section 4.4) and a banner "Install Zimpost to keep this".
  Nothing is stored until they Receive inside the installed app.
- `LEGAL` item 1: strangers using the page, terms, privacy notice, age limits.

### 4.4 Claim protocol and the D1 object (resolves H6, M8)
- **The D1 object.** A copy share is one ciphertext: the bundle snapshot encrypted under the
  envelope key, stored with a time to live (15 minutes for QR, 24 hours for a link) and deleted,
  not just marked, when the claim completes. Routes serving it send `Cache-Control: no-store`
  (PLAN edge-caches public feeds; these routes are exempt, L7).
- **First claimer wins.** The recipient's device makes a random claim nonce and POSTs
  `{token, claim nonce}` (plus the proof for 4.2). The first nonce wins. The same nonce may fetch
  again for 10 minutes (survives a reload). Any other nonce gets "already used". Deletion happens
  after the claim window closes or the recipient confirms receipt, whichever is first.
- **Where the state lives.** The single-use flag and the failed-attempt counter live in one
  strongly consistent place: a Durable Object, or Cloudflare SQL with an atomic
  `UPDATE ... WHERE attempts < 5` (the free plan allowing either is ESTIMATED, section 12). KV is
  eventually consistent: fifty parallel guesses at different edges can lose counter updates, and
  two phones can claim one QR inside the propagation window.
- **If strong consistency is not available**, a copy share by in-person QR may still ship with
  the double-claim race stated as residual (T14), but 4.2 does not ship.
- "Used by N phones" is what the server reports; the UI does not call it proof.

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
- **Leave**: one tap on the receiver's side removes the layer and deletes the local copy of the
  envelope. The sharer sees the share as `left`. Anything already seen stays seen.

### 5.1 Hostile content rules (resolves H4)
A sender controls event titles, notes, the bundle name and the display name, and they render in
the origin that holds the keys. Rules, applied before any render or store, and again on every sync
pull in D2:
- Render with `textContent` only, never `innerHTML`.
- Schema validation with caps: event count, string length, nesting depth, total bytes. Reject, do
  not truncate silently.
- Strip bidirectional control characters and other invisible format characters.
- Links: http and https only, `rel="noopener noreferrer"`, shown as plain text first.
- The display name is capped in length and always shown with the fingerprint (T12).
- The pre-accept screen shows sender text only in a visibly quoted box, never next to trust cues.

## 6. Detail level
- `full`: title, time, place, notes, attendees.
- `busy` (resolves M6) is built as a NEW object from an allowlist, never by deleting fields from
  the source (a blacklist leaks any field a later schema adds): start and end (UTC instants or
  all-day dates), the word "Busy", and an opaque id equal to HMAC(projection key, source id).
  Nothing else crosses: no UID (imported UIDs can carry the owner's email or domain), no timezone
  id (reveals location), no recurrence rule (instances are expanded as plain events), no
  attendee, organiser, conference link, alarm, colour or `updated` time. Events the owner marked
  "free" (transparent) are skipped, not shown as Busy. Ciphertext is padded to size buckets so its
  length does not give away title length or event count closely.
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
| Server holds | The snapshot ciphertext until claimed, then it is deleted | One encrypted blob per projection until the share ends |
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
- At Receive, the recipient sends its two public keys plus HMAC(P, pubKeys || shid). The sharer's
  device verifies the HMAC before wrapping anything for those keys.
- The recipient pins the sharer's public keys from the envelope (trust on first use) and uses them
  for every later unwrap and signature check.
- The fingerprint shown for T12 is at least 64 bits as word groups, never "short". It is
  non-skippable for live shares and joint calendars; for a copy share it is shown but skippable.

### 8.3 Delivery, wraps and blobs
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
- **Label table** (every derivation, so nothing is reused across purposes): `proof`,
  `envelope-key-material`, `envelope`, `wrap`, `recovery/v1`, `busy-id`. Each carries the prefix
  `zimpost/v1/`.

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
  members, delete the member's token. The UI says: "They keep what they already saw."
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
  no central scheduler, so a revoked member's reminders stop at the next sync.

## 10. Control centers (D3), design hooks only
Family, Roommates, Trip, Care circle and Club are preset **spaces**: a name, an icon, a default
role map and a default list of piece types. They add no new crypto. `LEGAL` items 5 (Care circle:
health and child data) and 8 (photos of other people on a shared fridge door) block those two
features only. Split the bill keeps score and moves no money (`LEGAL` item 7 to confirm).
Child accounts stay blocked until the legal contacts answer (PLAN 9.5, CLAUDE.md).

## 11. Threat model
| # | Threat | Who | What they get | Mitigation | Residual |
|---|---|---|---|---|---|
| T1 | QR photographed over a shoulder | Stranger | Entry to that one share | 15 min, single use, "Used by N phones" (server reported) | Window of minutes; a copy share cannot be revoked after delivery |
| T2 | Link forwarded or intercepted | Anyone with the link | Nothing alone: the key needs the second code | Link secret plus 60-bit second code through HKDF, server-gated release, 5-try burn | Link holder who ALSO reads the server store can attack the code offline (H1) |
| T3 | Second code guessed | Online guesser | The share | 60-bit code, server-gated release, counter, burn after 5, clamped KDF parameters | Counter needs strong consistency (section 4.4); the share can be burnt by anyone with the link (T18) |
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
| T14 | Double claim or replay of an envelope | Network | A burnt share used twice | Single-use flag in a strongly consistent store; claim nonce | If only KV is available, a short double-claim race remains (ESTIMATED) |
| T15 | Data in URL logs | Operator | Tokens in logs | Token and key only in the fragment, claim by POST body on explicit tap, token hashed, bodies never logged | `Referrer-Policy: no-referrer` |
| T16 | Hostile share content | Malicious sharer | Script in the key-holding origin, phishing, bidi tricks, memory exhaustion | Section 5.1: textContent only, caps, bidi strip, link rules, validation before store, repeated on sync pull | Validation bugs; strict CSP is the backstop |
| T17 | Malicious code delivery | Anyone who can change what zimpost.com serves | Keys and content in the page | Branch protection and required review on `main`, no third-party scripts, strict CSP, service worker serves a pinned release | Accepted, true of any web end-to-end encryption; stated to the owner in one sentence |
| T18 | Share burnt by guessing | Anyone with the link | Denial of service on one share | Sharer re-issues | Accepted, stated in the UI |
| T19 | Public key substitution | Active server | Future projection keys | Pairing secret HMAC, pinned sharer keys, fingerprint | Needs section 8.2 built before D2 |
| T20 | Rollback or replay of old blobs | Active server or a member | Stale data shown as current | Epoch in AAD, readers reject lower epochs | Same-epoch rollback stays residual unless a signed head ships |

## 12. To prove before building, and where
- ESTIMATED, check before D1 on a real iPhone: that the camera opens a QR link in Safari and not
  the Home Screen app, that the two have separate storage, and Safari storage eviction (H3). Round
  QR from `qr-code-styling` reads on an iPhone and an Android camera; the QR size claim in 4.1.
- ESTIMATED, check before D1: whether the free Cloudflare plan allows Durable Objects or
  Cloudflare SQL, and their consistency and write limits; KV write limit per key and the free-tier
  daily write allowance (PLAN 9.4). KV is eventually consistent, which weakens single-use tokens
  and the attempt counter (T3, T14). Must be checked, not assumed.
- ESTIMATED, check in D1: PBKDF2 iteration count that still opens in under one second on an
  older iPhone (target 600,000 of SHA-256); Web Crypto has no memory-hard function.
- ESTIMATED, check in D2 planning: KV delete propagation time, and the per-recipient versus shared
  projection write budget (D-S8).
- ESTIMATED, check in D4: Web Push on an installed iPhone web app, and what the push service sees.
- Test vectors for slice 16 proper: wrap and unwrap of a piece key between two simulated devices,
  revoke-and-rotate, second-code derivation with the three HKDF labels, tampered AAD rejected,
  replayed lower epoch rejected, substituted public key rejected by the pairing HMAC, 50 parallel
  claims yielding one winner, hostile-content fixtures. No key, token or code is written into any
  file.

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

## 14. Open owner decisions (defaults apply if unanswered)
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

## 15. Build map
| Slice | Builds from this design | Needs first |
|---|---|---|
| D1 | One-time copy by round QR; envelope and claim protocol; in-app Receive screen; hostile-content validation; Make it mine; Leave; busy allowlist | This document reviewed again after this revision; iPhone and QR proof (section 12); the owner's storage binding (strongly consistent counter) moved from slice 17 |
| D1b | Link plus second code (4.2) | D1, a strongly consistent counter proved, PBKDF2 cost measured |
| D2 | Live shares and the joint calendar; pairing; epoch and AAD; revoke and rotate; ACL; signatures if D-S7 | PLAN slices 17 to 19, KV setup by the owner, Opus review of the crypto |
| D3 | Control centers | D2, `LEGAL` items 5, 7, 8 |
| D4 | Notifications | D2, push proof, `LEGAL` item 3 |

Review needed before D1 starts: a second Opus pass over sections 4, 5.1, 6 and 8 (this revision
answers the first), and the owner signs the plain-words lines in sections 3, 5 and 8.

## 16. Review findings: closed in this document, and open
Closed in the document (the build still has to meet them): H1 (4.2 rewritten, residual stated),
H2 (8.2 pairing), H3 (4.3 in-app Receive; proof on an iPhone still pending), H4 (5.1, T16), H5
(Principle 2 reworded, T17), H6 (4.4 claim protocol and D1 object; strongly consistent store
still to be proved), M1 (8.3), M2 (8.4 manifest), M3 (section 3 recovery), M4 (section 5, T6),
M5 (4.1), M6 (section 6), M8 (4.1, 4.4), M10 (8.3 label table and wraps), L1 to L8.
Open because they need a measurement, an owner decision or a later build: M7 and D-S8 (write
budget), M9 and D-S9 (membership rule, recommended text given), D-S7 (signatures), H3 and H6
(proofs in section 12), the optional PAKE (D-S2), and every `LEGAL` item.
