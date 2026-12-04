# Sharing design (D0, widens PLAN slice 16)

Status: DESIGN ONLY, no code. Written 2026-12-04. Extends PLAN section 9 (data model, roles, sync,
encryption), which stays the base. Anything here that contradicts section 9 wins for sharing by QR
or link; the rest of section 9 is unchanged. Not legal advice: every legal point is marked
`LEGAL` and goes to Omer Hanegbi or Omri Siri. Facts about outside systems carry no claim of
three sources yet: they are labelled ESTIMATED and listed in section 12 for proof before the slice
that needs them.

Owner wishes this answers (owner brief 2026-12-04, section 3): QR or link share, one or several
calendars bundled under a new name, look-only by default, copy or live, full detail or busy-only,
a joint calendar both sides edit, "Make it mine", leave cleanly, a one-time link with a second
check, a friend who scans lands on the shared calendar at once, reminders, no accounts.

## 1. Principles
1. No accounts. Identity is a key pair on the device (PLAN decision 27, owner confirmed as the
   starting point). An optional sign-in later is a separate decision (`LEGAL` item 2).
2. The server never holds plaintext and never learns names, titles, event text or calendar links.
3. A share is explicit, per bundle, per person, and shows what it contains before it is made.
4. Private layers (PIN vault) are never in a share unless the sharer ticks them one by one.
5. A calendar link (Google or ICS URL) is a secret and is never shared. Events are shared, the
   link is not (CLAUDE.md, PLAN section 3).
6. Nothing a person typed is silently dropped: conflicts keep a copy (PLAN 9.4).
7. Leaving and revoking are one tap each and say plainly what the other side already saw.

## 2. Vocabulary (adds to PLAN 9.1)
- **Bundle**: a named set of calendars (or other pieces) chosen by the sharer, with its own name
  and colour. A bundle has a **detail level** (`full` or `busy`) and a **mode** (`copy` or `live`).
- **Share**: a bundle sent to one recipient. A share has an id (`shid`), a direction, and a state:
  `offered`, `active`, `left`, `revoked`, `expired`.
- **Joint calendar**: a calendar piece owned by two or more members, all `edit`. It is a normal
  `doc`/`log` piece in a custom space, not a share.
- **Envelope**: the small encrypted object a QR code or link points to. It holds the key to the
  bundle, never the content.

## 3. Identity without accounts
- Each device makes an ECDH P-256 key pair on first need (not at install: nothing is created for
  a person who never shares). The private key is non-extractable where the browser allows and
  stays on the device. The public key is the member's identity inside a space.
- A member also picks a **display name** that is shown only to people they share with. It is
  encrypted inside the share, never sent to the server in clear.
- A server token is a random 256-bit value made on the device. The server stores only a hash of
  it. The token proves "same device as before"; it is not a person's identity and carries no data.
- Losing the phone loses the identity. Recovery follows PLAN 9.5: a recovery code (written down
  by the owner, never stored by us) rebuilds the keys on a new device. Shares to a lost device are
  re-offered by the sharer after the new key is registered. The UI says this in one sentence.
- Plain words for the owner: "Your phone holds your key. Nobody has a password. If you lose the
  phone and the recovery code, shared items are re-sent by the person who shared them."

## 4. Ways to receive a share
All three produce the same envelope. They differ only in how the envelope key reaches the other
phone.

### 4.1 Round QR, in person (the default)
- The sharer taps Share, picks the bundle, detail, mode, then a code appears. It is a round QR
  (`qr-code-styling`, MIT, to verify, section 12) and also shows the short code beneath.
- The QR holds a short opaque token (about 40 bytes) and the envelope key, in the URL fragment
  (`https://zimpost.com/s/<token>#<key>`). The fragment is never sent to a server by a browser.
  A standard QR holds far more than this (ESTIMATED, about 2.9 KB binary at the largest size), so
  no compression is needed and the code stays easy to scan.
- Expiry: 15 minutes for the in-person code, single use. After first use the token is spent.
- Why safe: the code is on the sharer's screen, so possession is the proof. The risk is a
  photograph of the screen; the 15 minute and single-use limits and a visible "Used by 1 phone"
  line on the sharer's screen bound it.

### 4.2 Link plus a second code, from afar
- A one-time link carries the token but NOT the key. A separate four-word or six-digit **second
  code** is shown to the sharer, who sends it by another channel (a call, another app).
- The envelope key is wrapped by a key derived from the second code (PBKDF2, high iteration
  count, random salt in the link; Web Crypto has no memory-hard KDF, ESTIMATED). A stolen link
  alone opens nothing.
- Guessing limits: the server counts failed attempts on the token and burns it after 5. A
  six-digit code has one million values, so the 5-attempt burn is what protects it; four random
  words (about 40 bits) is the recommended default for links. Open decision D-S2.
- Expiry: 24 hours, single use.
- The recipient sees the sender's chosen display name and bundle name before accepting.

### 4.3 A new friend with no Zimpost yet
- The QR or link opens `zimpost.com` in the browser. The page decrypts the envelope in memory and
  shows the shared calendar at once, read only, with a banner "Join Zimpost to keep this".
- Nothing is stored until they tap Join. Joining creates their key pair and turns the view into
  a real share. Not joining leaves nothing behind but the burnt token.
- `LEGAL` item 1: strangers using the page, terms, privacy notice, age limits.

## 5. What a bundle contains and how the receiver sees it
- The sharer ticks one, some or all calendars and names the bundle ("Family week", "Trip to
  Hanoi"). Each calendar keeps its colour unless the sharer overrides it.
- **Look-only** is the default. The receiver may rename the bundle, recolour it, hide it, and
  turn each calendar on or off with its tick box in their Layers panel. They may not edit the
  sender's events. Look-only is enforced by key use: a receiver holds a read key, not a write key
  (section 8).
- On the receiver's screen the bundle merges into their own calendar as a layer with its own
  tick box (B3 Layers), marked with a small share badge so it is never mistaken for their own.
- **Make it mine**: copies the events into a new calendar the receiver owns, detaches it from the
  share and stops updates. It does not change what the sharer sees. The sharer is not notified
  that a copy was made (a copy cannot be undone; stated in the share sheet beforehand).
- **Leave**: one tap on the receiver's side removes the layer and deletes the local copy of the
  envelope. The sharer sees the share as `left`. Anything already seen stays seen.

## 6. Detail level
- `full`: title, time, place, notes, attendees.
- `busy`: only start, end and the word "Busy". The title, place and notes are removed on the
  sharer's device BEFORE encryption, so the server and the receiver never hold them. This is a
  property of what is sent, not a display filter. Switching a live share from `full` to `busy`
  re-publishes a stripped copy and rotates the key (section 8) so the old full copy cannot be
  fetched again.
- Private calendars and PIN-vault layers are excluded by default. The sharer ticks one by one;
  the sheet says "This calendar is private" beside each. A calendar with `private` events inside
  a ticked calendar still shows those events as `busy` only, whatever the level.
- Birthdays and holidays pulled from public sources are not shared (the receiver has them).

## 7. Copy versus live
| | One-time copy | Live share |
|---|---|---|
| What moves | A snapshot, once | The bundle, kept current |
| Server holds | The envelope until opened, then nothing | One encrypted blob per calendar until the share ends |
| Receiver gets | A normal layer, detached from the start | A layer that updates on return to the app |
| Needs sync | No (works before slices 17 to 19; this is D1) | Yes (D2, PLAN slices 17 to 19) |
| Sharer can revoke | Not after delivery | Yes (rotates keys, section 8) |
| Default | Offered first | Chosen explicitly |

The sharer picks each time. D1 ships copy only, so the first sharing release needs no KV and no
ongoing server state.

## 8. Keys and revocation (extends PLAN 9.5)
- Each calendar piece has its own AES-GCM key (PLAN 9.5). A share wraps that key for the
  recipient: ECDH between the sharer's key and the recipient's public key plus AES-KW.
- **Read-only receivers hold the read key and cannot make a valid write**: the server accepts a
  write only with an edit token bound to an `edit` grant, and the blob carries an authenticated
  `by` field checked on read. Look-only is therefore enforced by the server grant AND by the
  fact that a receiver's edit is not decrypted into the sharer's view. Honest limit: a read key
  holder can always read what they received; they cannot be prevented from copying it.
- **Revoke**: remove the grant, rotate the piece key, re-encrypt, re-wrap for the remaining
  members, delete the member's token. The UI says: "They keep what they already saw."
- **Level downgrade** (`full` to `busy`) is a revoke plus a re-send of the stripped copy.
- **Joint calendar**: a custom space with both members at `edit`. The calendar is a `log` piece
  (append-only events with ids and tombstones, PLAN 9.4) so two phones adding events at once
  merge without conflict. Edits to the same event are last-write-wins by `rev` with a visible
  conflict copy. Either member may leave; the calendar stays with the remaining member, who
  keeps a full copy. The leaver keeps a copy too. Neither can delete the other's copy.
- Server-visible metadata, accepted and stated to the owner: ids, sizes, timestamps, grant lists
  (member ids and levels), counts of failed code attempts. Not visible: names, titles, times,
  places, notes, display names, calendar links.

## 9. Reminders and notifications (D4)
- Default: in-app only, computed on the device from data it already holds. No server involved.
- Optional push (D4), opt-in per person and per topic, editable in Settings. Push needs the
  device to give the push service an address; the notification text then passes through Apple's
  or Google's service. Design rule: the push payload carries NO event text, only a generic line
  ("A shared calendar changed") and the app fetches and decrypts the content after it opens.
  This keeps item titles out of third-party services. `LEGAL` item 3 still applies to the
  generic payload and the address.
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
| T1 | QR photographed over a shoulder | Stranger | Entry to that one share | 15 min, single use, sharer sees "Used by N phones", revoke | Window of minutes |
| T2 | Link forwarded or intercepted | Anyone with the link | Nothing: key is missing | Second code sent by another route, 5-try burn | Attacker also has the code channel |
| T3 | Second code guessed | Online guesser | The share | Server attempt counter, burn after 5, 40-bit words default | Six-digit option is weaker, D-S2 |
| T4 | Server or KV compromised | Operator or attacker | Ciphertext, ids, sizes, grants | End-to-end AES-GCM, no key stored | Metadata leak accepted (section 8) |
| T5 | Receiver copies what they saw | Recipient | Everything they were sent | None technical; busy level reduces what is sent | Stated in the share sheet |
| T6 | Receiver edits a look-only share | Recipient | Nothing: grant is `view` | Server write check plus per-piece keys | Needs the slice 17 ACL tests |
| T7 | Revoked member keeps old data | Ex-member | Old snapshots | Key rotation stops new data; UI states it | Cannot be unseen |
| T8 | Lost or stolen phone | Thief | Open app data, own shares | Device lock, PIN vault for private layers, revoke from the other phone | PIN review still open (HANDOFF) |
| T9 | Malicious XSS reads keys | Attacker | Keys in memory | Strict CSP, no inline script, non-extractable keys, no third-party script | Browsers vary in non-extractable support |
| T10 | Push text leaks titles | Push service | Event text | Generic payload only, no content | Existence of a notification |
| T11 | Joint calendar griefing | A member | Deletes or floods the shared calendar | Tombstones keep deleted events, history recoverable by the other member | Needs a visible "Restore" action in D2 |
| T12 | Impersonation by display name | Another member | Trust of the recipient | Name shown with a short key fingerprint on first accept | Users may not compare |
| T13 | A child's data collected | Any | Child data | No child account before `LEGAL`; guests view only | Blocked on Omer Hanegbi or Omri Siri |
| T14 | Replay of an old envelope | Network | A burnt share | Token spent server-side on first use | KV eventual consistency may allow a short double use (ESTIMATED) |
| T15 | Data in URL logs | Operator | Tokens in logs | Key only in the fragment, token hashed, bodies never logged | Referrer leaks handled with `Referrer-Policy: no-referrer` |

## 12. To prove before building, and where
- ESTIMATED, check in D1: round QR from `qr-code-styling` reads on an iPhone and an Android
  camera; the QR size claim in 4.1.
- ESTIMATED, check in slice 17: Cloudflare KV write limit per key and the free-tier daily write
  allowance (PLAN 9.4); eventual consistency effect on single-use tokens (T14). If too weak,
  a Durable Object holds the token counter.
- ESTIMATED, check in D1: PBKDF2 iteration count that still opens in under one second on an
  older iPhone; Web Crypto has no memory-hard function.
- ESTIMATED, check in D4: Web Push on an installed iPhone web app, and what the push service
  sees.
- Test vectors for slice 16 proper: wrap and unwrap of a piece key between two simulated
  devices, revoke-and-rotate, second-code derivation, the attempt counter. No key, token or code
  is written into any file.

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
Added by this design, same recipients: how long the server may keep an unopened envelope, and
whether a "left" or "revoked" record may be kept for the sharer's history.

## 14. Open owner decisions (defaults apply if unanswered)
- D-S1: Admin sees a child's space (PLAN section 12 item 3). Default: yes, shown plainly. LEGAL.
- D-S2: Second code form: four words (recommended, about 40 bits) or six digits.
- D-S3: "Make it mine" silently or with a notice to the sharer. Default: silently, stated up front.
- D-S4: First sharing release is copy only (D1), live later (D2). Default: yes.
- D-S5: Show a key fingerprint on first accept (T12). Default: yes, short, skippable.
- D-S6: Optional sign-in later or never (HANDOFF item 6). Default: never until `LEGAL` item 2.

## 15. Build map
| Slice | Builds from this design | Needs first |
|---|---|---|
| D1 | One-time copy by round QR; envelope; Make it mine; Leave; busy stripping | This document reviewed; QR proof (section 12) |
| D2 | Live shares and the joint calendar; revoke and rotate; ACL | PLAN slices 17 to 19, KV setup by the owner, Opus review of the crypto |
| D3 | Control centers | D2, `LEGAL` items 5, 7, 8 |
| D4 | Notifications | D2, push proof, `LEGAL` item 3 |

Review needed before D1 starts: Opus reads sections 4, 6 and 8 as a crypto review, and the owner
signs the plain-words lines in sections 3, 5 and 8.
