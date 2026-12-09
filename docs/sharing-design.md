# Sharing design (D0)

Status: design for review, 2026-12-04. Docs only. Builds on `docs/PLAN.md` section 9 and decision
27 ("Device key, no email", chosen by the owner). Where this document changes PLAN 9.4 or 9.5, the
change is listed in section 14 so the master session can amend PLAN. No legal advice is given here;
legal and consent questions are only named (section 15) for Omer Hanegbi or Omri Siri.

## 1. What the owner wants (plain)

- A **family shopping list**: the owner adds an item on their phone, the spouse sees it on her own
  phone, on her own family list. Either can add, tick or remove. It works offline and merges.
- **Share anything for the day or for life**: calendar events, to-do, notes, lists, parts of the
  budget. Each piece is shared or private, changeable at any time ("Lego").
- **No email, no password.** People join with a one-time invite code.
- **Revoking a person works**, and the screen says plainly what they already saw.
- **Export and import always work**, with or without sync. It is also the recovery path.
- **No child account** until Omer Hanegbi or Omri Siri have answered the legal questions.

## 2. Principles

1. Device storage is the source of truth. Sync is optional and off by default.
2. The server holds only ciphertext, ids, sizes, times and grant lists. It never sees titles, text,
   amounts, names, tickers or calendar links.
3. Every write has exactly one author stream, so two phones can never overwrite each other on the
   server (section 8). Merging happens on the devices.
4. Nothing a person typed is silently dropped (conflict copies, tombstones, exports).
5. Personal values never go in a URL or a log; all calls are POST with a JSON body.
6. A calendar link is a secret and never enters a piece, an export bundle or a share (CLAUDE.md).

## 3. Vocabulary (adds to PLAN 9.1)

| Term | Meaning |
|---|---|
| member (`mid`) | A person in the household. Holds a role. Has one or more devices. |
| device (`did`) | One browser profile or phone install. Holds its own key pairs and token. |
| piece (`pid`) | One unit of data (one list, one note, one budget book). Kind `doc` or `log`. |
| space (`sid`) | A named set of pieces: personal, family, or custom. |
| key generation (`kid`) | A number that increases each time a piece key is rotated. Starts at 1. |
| stream | The blobs one device writes for one piece. Only that device writes to it. |
| recovery slot (`rec`) | A pseudo-device whose private key is sealed by the recovery code (section 5.5). |
| safety code | Five groups of four digits derived from a public key, compared by eye (section 5.3). |

Identifiers (`hid`, `mid`, `did`, `pid`, `sid`) are 128-bit random values, base32, never derived from
a name, an email or a place.

## 4. Threat model

Assets: the content of pieces; the household roster (names); the recovery code; each device's
private keys; the calendar links and tokens held in `zimpost-secrets` (never synced).

| # | Adversary or event | What they can do | Defence | Residual risk |
|---|---|---|---|---|
| T1 | Server operator, Cloudflare staff, KV breach | Read stored values | Content, names and roster are AES-GCM ciphertext; keys are wrapped to devices; the server holds no key | Metadata: ids, blob sizes, write times, grant lists, number of members and devices. Accepted (PLAN 9.5) |
| T2 | Malicious or compromised server | Swap a member's public key during join (man in the middle); serve old data; withhold data; forge a viewer's write | Invite secret authenticates keys (5.2); safety code compared by eye (5.3); per-device feed sequence never goes backwards; `rev` and `kid` are inside the authenticated data | Withholding cannot be proven. A viewer holds the piece key, so a compromised server plus a viewer could forge ciphertext until signatures ship (14, decision O4) |
| T3 | Network attacker | Read or alter traffic | HTTPS only; HSTS from Cloudflare; AES-GCM authenticates every blob | None beyond T1 |
| T4 | Invite code stolen or guessed | Join as a member | 24 h expiry, single use, 5 attempts then burned, and the **admin must approve** the joiner after checking the safety code; QR carries 128 bits | Short code (40 bits) is guessable offline by the server (5.2); use it only when both people are in the same room |
| T5 | Lost or stolen unlocked phone | Open the app, read synced data | Revoke the device (6.2); the phone's own lock; optional PIN lock is outside this design | Whatever was on the phone stays seen |
| T6 | Revoked member | Fetch new data; read data they copied before | Token deleted at once (401); new key generation for pieces they could read; their wraps deleted | What they saw or exported before revocation cannot be unseen. The screen states this |
| T7 | Curious adult member | Read pieces not granted to them | Server access list plus key wraps: no wrap, no key | An admin sees every space by default (open decision 3, legal item L2) |
| T8 | Script injection in the app | Steal keys from the page | CSP has no inline script; private keys are non-extractable CryptoKeys; no third-party scripts | A full compromise of the origin defeats all of it |
| T9 | Replay of an old request | Re-send an old write | Each write carries `rev` and must equal stored `rev` plus 1; bearer token is per device | A captured token works until revoked; HTTPS limits capture |
| T10 | Clock skew or a wrong clock | Wrong merge order | Hybrid logical clock; a stamp more than 24 h ahead of server time is refused | A phone with a wrong clock may lose a tie it should have won; conflict copies keep the text |
| T11 | Quota exhaustion or abuse of `/api/*` | Fill KV, burn the free tier | App key, per-device token, size caps (8.5), per-household write budget, Cloudflare rate-limit rule on invite redeem | Denial of service is possible and recoverable (export and import) |
| T12 | A child account | Data about a minor held on third-party infrastructure | None built: the `child` role is defined but cannot be created (15, L1) | Blocked on the legal answer |
| T13 | Loss of every device and the recovery code | Data unreadable | Recovery code (5.5) and the export file (section 11) | If both are lost, encrypted data is lost; the UI says so |
| T14 | Shared secret in a piece | A calendar link or API token enters a shared note | Calendar links and tokens live in `zimpost-secrets`, outside pieces; `check.py` secret patterns; the Share sheet warns on a pasted link | A user can still type a secret into a note by hand |

The public `APP_KEY` header is not a secret (it ships to every browser). It only stops casual
scanning. Real authorisation is the per-device token plus the access list.

## 5. Keys and invites

### 5.1 Keys

| Key | Algorithm | Lives | Purpose |
|---|---|---|---|
| Piece key `K(pid,kid)` | AES-GCM 256, random | Wrapped per device on the server; unwrapped in memory | Encrypts blobs of one piece generation |
| Device key pair | ECDH P-256, private non-extractable where the browser allows | IndexedDB, this device only | Receives wrapped piece keys |
| Device signing pair (reserved) | ECDSA P-256 | Same | Not used in v1; field reserved for signatures (14) |
| Device token | 256-bit random | Device; server holds only its SHA-256 | Authorises API calls |
| Recovery pair | ECDH P-256 | Public half on server; private half sealed by the recovery code | Lets a new device regain every key |

Wrapping a piece key for a device: the wrapper makes an ephemeral ECDH key pair, derives a key with
ECDH against the device public key then HKDF-SHA-256 (info `zp1-wrap`), and encrypts the piece key with
AES-KW. The stored wrap is `{kid, epk, iv, wk}`. The server cannot unwrap it.

### 5.2 Invite and join

An **invite** is made by an admin device. It carries a secret `s`: 128 bits as a QR code (preferred),
or 40 bits as an eight-character short code for use in the same room.

```text
Derived from s with HKDF-SHA-256:   id  = HKDF(s, "zp1-inv-id")     (sent to the server)
                                    mk  = HKDF(s, "zp1-inv-mac")    (never sent)

ADMIN DEVICE A                      SERVER                         NEW DEVICE B
--------------                      ------                         ------------
make s, id, mk
POST household invite.create
  {id, role, kind, exp}  ---------> store inv:<id> (TTL 24 h)
show QR or short code  - - - - - - - - - - - - - - - - - - - - - ->  scan or type s
  (QR also carries hid and                                           derive id, mk
   the hash of A's public key)                                       make key pair, token
                                                                     mac = HMAC(mk, pubB)
                                    <------------------------------  POST invite.redeem
                                    check id live, tries < 5,         {id, pubB, mac,
                                    mark inv used                      tokenHash}
                                    create dev:<didB> state=pending
                                    (token not yet active)
A polls member.pending ---------->  return {didB, pubB, mac}
verify HMAC(mk, pubB) = mac
show safety code of pubB  ----- compare by eye with B's screen ----> B shows the same code
admin taps Approve
wrap all granted piece keys for B
POST member.approve ------------->  activate tokenHash, write wraps,
  {didB, wraps, role}               add to acl, set state=active
                                                                     B syncs: pulls roster,
                                    <------------------------------  family space, wraps
```

Rules:
- Only the holder of `s` can produce a valid `mac`, so a server that swaps B's public key is caught by
  A (the HMAC fails). With the QR (128 bits) the server cannot guess `s` from `id`.
- With the short code (40 bits) the server could search `s` offline from `id`, so the HMAC alone is
  not enough. The safety code comparison is then **required**, not optional. Decision O3.
- The invite is single use: after redeem, `inv:<id>` is `used`. Because KV is eventually consistent,
  two redeems inside a minute are possible; the admin approval step makes this safe (the admin sees
  two pending devices and approves one).
- Invite kinds: `member` (a new person with a role) and `device` (another device of an existing
  member, for example the owner's laptop).
- Nothing personal is collected. A display name is typed by the admin and stored only in the encrypted
  roster piece.

### 5.3 Safety code

`SHA-256` of the canonical public key JSON, truncated to 80 bits, shown as five groups of four digits.
Both screens show it. Matching it proves no key was swapped between the two screens. After joining,
the roster shows each member's code under "Details". If a member's code ever changes (new device), the
roster marks it "new device, check".

### 5.4 Roles

Unchanged from PLAN 9.3 (admin, adult, child, guest), with two additions:
- `guest` is also the role for a look-only share to a friend (calendar bundle, "live" mode). A guest
  joins by the same invite and holds a device key, but has no space and sees only granted pieces.
- `child` exists in code and in the acl schema but the app refuses to create one (feature flag
  `childAccounts`, shipped off). See section 15, L1.

### 5.5 Recovery code

Created with the household, shown once to the admin, never stored by us.

```text
R   = 26 base32 characters (130 bits), written down by the admin
rk  = HKDF(R, "zp1-rec-key")      ra = HKDF(R, "zp1-rec-auth")
recovery pair (RP public, RP private) made on the admin device
server stores:  hh:<hid>:rec = { pub: RP public, sealed: AES-GCM(rk, RP private), authHash: SHA-256(ra) }
every piece key is also wrapped to RP public, like to any device
```

Restore on a new device: the admin types `R`; the device derives `rk` and `ra`; `recover.begin` proves
`ra`; the server returns `sealed`; the device unseals RP private, enrols itself as a new device (a
pending device that the recovery proof activates), unwraps every piece key with RP private and wraps
it to its own key. RP private is then discarded from memory.

Because wraps for RP are made with the public half, any device can add them without knowing `R`.

## 6. Revocation

### 6.1 What is protected

Revocation has two parts of different strength:
1. **Access**: the member's tokens are deleted at once. From that moment every API call returns 401.
   This is the strong part; the member cannot fetch anything new, old or deleted.
2. **Keys**: pieces the member could read move to a new key generation. New writes use the new key,
   and the member's wraps are deleted.

History is **not** re-encrypted in v1. The revoked member already held the old key and already saw the
old content, and without a token cannot fetch old blobs again; re-encrypting history adds no protection
against them. Remaining members keep wraps for older generations so history stays readable. This
changes PLAN 9.5 (section 14). Re-encrypting history stays an optional later "compact" job.

### 6.2 Flow

```text
ADMIN DEVICE                              SERVER
POST household member.revoke {mid} -----> acl: member.state = revoked
                                          delete tok:<hash> for each device of mid   (401 from now on)
                                          dev:<did> state = revoked
for each piece the member could read:
  make K' ; wrap K' for every remaining
  active device and RP
POST acl piece.rotate {pid, kid+1, wraps} acl.kid[pid] = kid+1 ; remove member grants
                                          delete the member's wraps for pid
writers on next sync see kid went up:
  new blobs use K'; a put with the old kid is refused 409 stale_key
roster piece (names) rotates the same way
```

Rotation is done by an online admin device. If it stops half way, step 1 already holds; the revoke
screen shows "Finishing key change (3 of 7)" and resumes on the next open. Pieces not yet rotated are
unreadable to the member anyway because of step 1.

The message shown: "[Name] can no longer get new data. What they already saw cannot be taken back."

A single `grant.remove` on one piece uses the same per-piece rotation.

### 6.3 Adding a member to an existing piece

By default a new member receives wraps for **every** generation, so they can read the history (the
spouse needs the existing list). The Share sheet offers "Only from now on", which wraps the current
generation only. Decision O7.

## 7. Record formats

All JSON, UTF-8, versioned by `schema`.

### 7.1 Plain records on the device

Unchanged from PLAN 9.2 (`household`, `member`, `space`, `piece`), plus:

```text
member    = { mid, name, role, devices: [did], state: "pending"|"active"|"revoked", joined }
device    = { did, mid, pub: <ECDH public JWK>, spub: <reserved>, state, created }
piece     = { pid, type, sid, owner: mid, schema, kind, level, grants: [ {mid, level} ],
              kid: <current generation>, updated, data }
```

`name` exists only on the device and inside the encrypted roster. The server never sees it.

### 7.2 What goes on the server

The access list (`acl`) is the only plain structure. It holds ids and levels:

```json
{
  "ver": 12,
  "members": { "<mid>": { "role": "adult", "state": "active", "devices": ["<did>"] } },
  "pieces":  { "<pid>": { "sid": "<sid>", "kind": "log", "kid": 2,
                          "g": { "<mid>": "edit" } } }
}
```

`level` values are `view` and `edit`. A private piece has an entry only on its owner's devices, or no
entry at all while sync is off for it (a never-shared piece is not uploaded in v1; see 8.6).

### 7.3 Blob envelope (what is stored in KV)

```json
{ "v": 1, "pid": "<pid>", "did": "<did>", "seg": "d", "rev": 7, "kid": 2,
  "iv": "<12 bytes base64>", "ct": "<ciphertext base64>", "at": 1764806400000 }
```

Authenticated data (AAD) of the AES-GCM call is the string
`zp1|<hid>|<pid>|<did>|<seg>|<rev>|<kid>`. A blob moved to another piece, stream, revision or key
generation fails to decrypt.

`seg` is `d` for a `doc` head, or `YYYY-MM` for a `log` month. A `log` month blob is capped (8.5) and
splits to `YYYY-MM.2` and so on when full.

### 7.4 Plaintext inside the blob

Hybrid logical clock (HLC): `{ t: <ms>, c: <counter>, d: <did> }`, ordered by `t`, then `c`, then `d`.
A device sets its clock to the larger of the wall clock and the highest HLC it has seen, so order
survives a slightly wrong clock.

`doc` head (notes, a calendar events snapshot, a budget settings page):

```json
{ "schema": 1, "hlc": {"t":1764806400000,"c":0,"d":"<did>"},
  "base": {"t":1764800000000,"c":2,"d":"<did2>"}, "data": { } }
```

`base` is the HLC of the head this one was edited from (null for the first). It is how conflicts are
found (section 9).

`log` month segment (shopping list, to-do, joint calendar, budget entries):

```json
{ "schema": 1, "entries": [
  { "id": "<entry id>", "hlc": {"t":1764806400000,"c":0,"d":"<did>"}, "op": "set",
    "f": { "text": "milk", "done": false } },
  { "id": "<entry id>", "hlc": {"t":1764806500000,"c":0,"d":"<did>"}, "op": "tomb" }
] }
```

Entry `id` is random. `op` is `set` (create or change fields) or `tomb` (remove).

### 7.5 Piece types and their kind

| Piece | Kind | Notes |
|---|---|---|
| Shopping list, to-do | `log` | One entry per item. Tick is a `set` of `done`. |
| Notes | `doc` | One piece per note, so one conflict affects one note. |
| Calendar events snapshot | `doc` | Published by one device (the owner's); read-only for guests; events only, never the link. |
| Joint calendar | `log` | One entry per event; both sides edit (owner brief). |
| Budget | `log` | One piece per budget book. "Parts of the budget" means sharing one book; sharing one category of a book is not supported in v1 (decision O9). Amounts are integer minor units. |
| Day entry | `doc` | Shareable per day or per entry. |
| Roster | `doc` | Internal, space `sys`: member names and roles, readable by all members, written by admins. |

Reminders stay in the personal layout and are never part of a shared piece, so sharing never fires
someone else's reminders (`docs/calendar-design.md`). Layout (`layout.v1`) is never synced.

### 7.6 Appearing on the other person's screen

When a device learns of a piece it can read and has no card for it, the shell adds a card in the
"Shared with me" group with the piece's `type` as the widget. An unknown type shows "Update needed".
The member can move the card to Home. Example: the owner creates "Family shopping" in the family
space; the spouse's phone, on its next sync, shows the same list in her group; she moves it to her
Home and it stays there.

## 8. Sync protocol

### 8.1 Single-writer streams

Each device writes only to its own streams: `hh:<hid>:p:<pid>:<did>:<seg>`. Readers merge all streams
of a piece. Because no key has two writers, KV (eventually consistent, no atomic compare and set)
cannot lose an update. This is the main change from PLAN 9.4 (one blob per piece), which would race.

Two tabs of one device are serialised with the Web Locks API (`navigator.locks`, name `zp-sync-<hid>`).

### 8.2 Feed

Each device also has a small feed, written only by it: `hh:<hid>:f:<did>` =
`{ seq, items: [ {pid, seg, rev, at} ] }` holding the latest entry per `(pid, seg)`. `seq` increases
by one on every put. A reader remembers the last `seq` per device and fetches only what is newer.
A reader that sees a `seq` lower than before reports "Server went back in time" and stops syncing.

### 8.3 Pull and push

```text
SYNC (on return to the app, debounced 10 s after a local change, and "Sync now")
 1. take the sync lock
 2. POST sync pull   {cursors: {<did>: <seq>}}      -> feeds newer than the cursors,
                                                        filtered by the caller's access list
 3. POST sync get    {items: [{pid,did,seg}]}       -> envelopes
 4. for each envelope: check kid is known (else POST sync wraps and unwrap), decrypt with AAD,
    check rev is not lower than the last one seen for that stream, merge into the local piece
 5. for each local piece with unsent change:
      encrypt own stream (rev+1, current kid) ; POST sync put
      on 409 rev          -> this device lost state (restore, second install): pull own stream,
                             adopt its rev, retry once
      on 409 stale_key    -> POST sync wraps for the new kid, retry
      on 403              -> keep the change locally, mark the piece "read only for you"
 6. release the lock; record the time shown as "Synced 14:02"
```

Pushes batch: all changed pieces in one pass, one put per stream. Offline edits wait in IndexedDB
(`outbox`) and send on the next sync. Sync is polling, not push (PLAN 9.4).

### 8.4 Wraps

`sync wraps {pids}` returns the caller's wrap for every `(pid, kid)` the caller may hold. Wraps are
stored at `hh:<hid>:w:<pid>:<kid>:<did>`. They are written by the device that creates the piece or
approves the member, who knows the key. The caller's device unwraps and keeps keys in memory only.

### 8.5 Size caps and write budget

| Item | Cap |
|---|---|
| Ciphertext of one blob | 96 KB (a log month splits above 48 KB of plaintext) |
| Request body | 140 KB for `sync put`; 8 KB for every other operation (the current guard limit) |
| Pieces per household | 500 |
| Devices per household | 12 |
| Writes per household per day | 400 (server counter), then 429 "Try tomorrow" |

Cloudflare KV limits (value size, one write per second per key, free-tier daily write and read
allowance) are **to be verified against current Cloudflare documentation in slice 17** and recorded in
PLAN section 11; the figures above are the design target. A put costs two writes (blob and feed). A
household of two that edits lists 100 times a day with a 10 s debounce stays well below 400. If real
use exceeds the free tier, decision O2 (paid Workers plan, or a Durable Object) applies.

### 8.6 What is uploaded

Nothing is uploaded until the owner turns sync on. A piece is uploaded only when its `level` is not
`private`, or when "sync my own devices" is on (then personal pieces are uploaded with the owner as the
only member). Turning sync off stops uploads; it deletes nothing on the server until the owner chooses
"Delete my data from the server".

## 9. Conflict rules

| Case | Rule |
|---|---|
| `log` entries from two devices | Set union by entry `id`. No conflict. |
| Same entry changed on two devices | Per entry, per field, the higher HLC wins. The other value is dropped only if it is a field-level duplicate; a different text in the same field is kept as described below. |
| Tick and edit on the same item | Fields merge: both survive. |
| Remove (`tomb`) and edit | Tombstone wins for that `id`. Re-adding the same text makes a new `id`. |
| Same text added twice | Both stay. The list shows them; no silent merge. |
| `doc` edited on two devices | The head with the higher HLC wins. If the other head's `base` is older than the winner (it was edited without seeing the winner), the losing text is saved as a **conflict copy**. |
| Conflict copy | A new `doc` piece named "Conflict copy of <title>, <date>" in the same space with the same grants, so every member sees nothing was lost. The user opens both and merges by hand, then deletes the copy. If the two bodies are equal, no copy is made. |
| Same field text differs in a `log` entry | The higher HLC wins; the other value is written as a new entry `"was: <text>"` marked `conflict` in the same list, shown with a small label until dismissed. |
| Tombstone lifetime | Kept 180 days, then compacted by the owning device. Open decision O10. |
| Edit by a viewer | Refused locally and by the server (403). |

A merge is a pure function of the set of envelopes, so it is the same on every device, in any order,
applied twice (commutative, associative, idempotent). The test plan checks these three properties.

## 10. Server surface

### 10.1 KV keys (exact)

| Key | Value | Written by | TTL |
|---|---|---|---|
| `hh:<hid>:acl` | access list (7.2) | admin devices, through `/api/household` and `/api/acl` | none |
| `hh:<hid>:dev:<did>` | `{mid, pub, spub, state, created, tokenHash}` | server | none |
| `hh:<hid>:rec` | `{pub, sealed, authHash}` | server on create | none |
| `hh:<hid>:p:<pid>:<did>:<seg>` | blob envelope | that device | none |
| `hh:<hid>:f:<did>` | feed | that device | none |
| `hh:<hid>:w:<pid>:<kid>:<did>` | wrap | piece creator or approver | none |
| `hh:<hid>:count:<yyyymmdd>` | write counter | server | 2 days |
| `inv:<id>` | `{hid, kind, role, by, exp, tries, state}` | server | 24 h |
| `tok:<sha256 of token>` | `{hid, did}` | server | none |

Writes to `hh:<hid>:acl` come only from admins and are rare. Two admins editing within the eventual
consistency window could lose an update; each admin write carries `expectedVer`, the server refuses a
mismatch, and the admin screen reads back after writing. This is acceptable for a family; decision O1
names the Durable Object upgrade.

### 10.2 Authorisation on every call

Every call is `POST`, with header `x-app-key` (as `functions/_lib/guard.js` does today) and, except where
marked, `authorization: Bearer <token>`. The server hashes the token, loads `tok:<hash>`, loads the
device and the access list, and checks state `active`. Response bodies carry only `{ok}` or
`{error: <code>}`; request bodies are never logged. `guard.js` gains a `maxBody` option (default 8 KB)
so only `sync put` accepts 140 KB.

### 10.3 `/api/household` (new, `functions/api/household.js`)

| `op` | Token | Request | Response | Errors |
|---|---|---|---|---|
| `create` | no | `{pub, spub, tokenHash, recPub, recSealed, recAuthHash, acl0, wraps0}` | `{hid, mid, did}` | 400, 429 |
| `invite.create` | admin | `{id, kind, role, exp}` | `{ok}` | 403 |
| `invite.redeem` | no | `{id, pub, mac, tokenHash}` | `{hid, did, state: "pending"}` | 404 unknown or used, 410 expired, 429 too many tries |
| `member.pending` | admin | `{}` | `{pending: [{did, pub, mac}]}` | 403 |
| `member.approve` | admin | `{did, role, wraps, expectedVer}` | `{ok, ver}` | 403, 409 ver |
| `member.setrole` | admin | `{mid, role, expectedVer}` | `{ok, ver}` | 403, 409 |
| `member.revoke` | admin | `{mid, expectedVer}` | `{ok, ver}` | 403, 409 |
| `device.revoke` | admin or owner of the device | `{did}` | `{ok}` | 403 |
| `recover.begin` | no (proof) | `{hid, raProof}` | `{pub, sealed}` | 401, 429 |
| `recover.complete` | proof | `{hid, raProof, pub, tokenHash, wraps}` | `{did}` | 401 |
| `delete` | admin | `{confirm: <hid>}` | `{ok}` | 403 |

`create` refuses a body without all fields; an admin cannot be created by `invite.redeem`.

### 10.4 `/api/acl` (new, `functions/api/acl.js`)

| `op` | Token | Request | Response | Errors |
|---|---|---|---|---|
| `get` | any member | `{}` | the caller's view of the acl (only pieces they hold) | 401 |
| `piece.create` | adult or admin | `{pid, sid, kind, g, wraps}` | `{ok, ver}` | 403, 409 exists |
| `grant.set` | piece owner or admin | `{pid, mid, level, wraps}` | `{ok, ver}` | 403, 409 |
| `grant.remove` | piece owner or admin | `{pid, mid}` | `{ok, ver}` | 403 |
| `piece.rotate` | piece owner or admin | `{pid, kid, wraps}` | `{ok, ver}` | 403, 409 kid |
| `piece.delete` | piece owner or admin | `{pid}` | `{ok}` | 403 |

`piece.delete` removes the acl entry and queues blobs and wraps for deletion by the next call.

### 10.5 `/api/sync` (new, `functions/api/sync.js`)

| `op` | Request | Response | Errors |
|---|---|---|---|
| `pull` | `{cursors: {<did>: <seq>}}` | `{feeds: {<did>: {seq, items}}, ver}` filtered by access | 401 |
| `get` | `{items: [{pid, did, seg}]}` (at most 50) | `{blobs: [envelope or null]}` | 401, 403 per item null |
| `put` | `{pid, seg, rev, kid, envelope}` | `{ok, seq}` | 403 not editor, 409 rev, 409 stale_key, 413 size, 429 budget |
| `wraps` | `{pids}` | `{wraps: {<pid>: [{kid, epk, iv, wk}]}}` | 401 |

`put` checks, in order: token, device owns `did` in the envelope, caller level is `edit` on `pid`,
envelope size, `kid` equals the acl generation, `rev` equals stored rev plus 1, daily budget. It then
writes the blob and the feed.

### 10.6 Existing surface unchanged

`/api/news`, `/api/places`, `/api/daily` and the other public-data functions are untouched. Calendar
links stay in `ctx.api()` POST bodies and never enter any `hh:` value.

## 11. Export and import

Always available, with or without sync, and the recovery path (T13).

```text
Plain file    { "format": "zimpost-export", "v": 1, "exportedAt": <ms>, "schema": <n>,
                "settings": {}, "layout": {}, "pieces": [ {pid, type, kind, sid, schema, data, shared} ] }
Protected     { "format": "zimpost-export-enc", "v": 1,
                "kdf": {"alg": "PBKDF2-SHA256", "iter": 600000, "salt": "<b64>"},
                "iv": "<b64>", "ct": "<b64>" }       (ct = AES-GCM of the plain file)
```

- The export holds content the exporter can read, in plaintext inside the (optionally protected) file.
- It never holds device keys, tokens, grants, wraps, the recovery code, or `zimpost-secrets` content
  (calendar links and tokens). Whether the owner may opt in to include secrets in a protected file is
  decision O8.
- `shared: true` is informational. Import never recreates sharing: imported pieces are personal and
  private, and the user shares them again by hand.
- Import is additive with a preview ("12 new, 3 identical, 2 differ"). Identical `pid` and equal data
  is skipped; a `pid` that exists with different data is imported as a conflict copy. Nothing is
  overwritten without a confirm.
- A weekly reminder to export (PLAN 9.4) stays.
- Calendar share "copy" mode (row 19, D1) uses the same file shape, limited to chosen calendars, sent
  as a QR or link with no server and no key.

## 12. Slices

PLAN numbers: 17 sync engine, 18 household, 19 share a piece, 20 spaces and revocation. Slices 19 and
20 depend on 17 and 18 being built to the contract in this document. The order below is the build
order inside slices 19 and 20.

### 12.1 What slices 17 and 18 must provide first (contract, not new scope)

- 17: `crypto.js` (wrap, unwrap, AES-GCM with AAD, HKDF), `sync.js` (streams, feed, lock, outbox),
  `recovery.js`, `functions/api/sync.js`, `functions/_lib/acl.js`, `guard.js` `maxBody`, KV limits
  recorded. Works for one member with several devices. Owner steps: KV namespace, write down `R`.
- 18: `functions/api/household.js`, `members.js`, `screens/household.js`, invite flow with safety code,
  approval screen, roster piece, device invite.

### 12.2 Slice 19: share a piece (Sonnet; Opus reviews the Share sheet wording and the merge code)

Order:
1. **Merge library** `js/lib/merge.js`: `log` union, per-field HLC, tombstones, `doc` head with
   conflict copy, HLC helper. Pure functions, no network. Test vectors first (section 13).
2. **Grants** `js/lib/grants.js` and `functions/api/acl.js`: `piece.create`, `grant.set`,
   `grant.remove`, wrap creation for each granted device and for RP.
3. **Share sheet** in `js/lib/sheet.js`: who (members), level (view or edit), "Only from now on".
   Shows what an admin can see and what a viewer can do, in plain words.
4. **Shared with me group**: the shell adds a card for each newly readable piece (7.6).
5. **Family shopping list** end to end: the owner adds an item, the spouse's device shows it, she ticks
   it, the owner sees the tick; offline add on both phones then sync merges.
6. **Viewer 403**: the server refuses a write by a viewer; the card shows "read only for you".
7. **Conflict copy** for a note edited on two phones; the copy appears for both members.
8. **Then** the other pieces: to-do, notes, calendar events snapshot, joint calendar, budget book, in
   that order, each only a registry flag (`sharing: "shareable"`) plus its merge kind.
Done: the criteria of PLAN slice 19, plus step 7. Owner steps: none beyond slices 17 and 18.

### 12.3 Slice 20: own spaces, child role, revocation (Sonnet; Opus reviews the crypto)

Precondition: owner decisions O5 and O6 and the legal reply on L1 and L2 (section 15). Without the
legal reply, only steps 1 to 4 ship; the `childAccounts` flag stays off.

Order:
1. **Spaces** `js/lib/spaces.js`: personal space per member, family space, custom spaces; default
   grants applied at creation.
2. **Revoke** `js/lib/revoke.js`: member and device revocation, per-piece rotation, resumable
   progress, plain message (6.2). Opus reviews.
3. **Decrypt attempt tests**: a revoked device gets 401; an old wrap cannot read a new generation.
4. **Admin visibility messages**: plain wording for what an admin can and cannot see, shown to the
   person affected. Wording from the owner's decision O5, and legal reply L2.
5. **Child role code, flag off**: the role limits (cannot share outward or invite) are implemented and
   tested with a test member, not creatable in the UI.
6. **After the legal reply only**: enable child creation, with the consent and retention steps the legal
   contacts specify.
Done: PLAN slice 20 criteria. Notifications (row 20, D4) are a separate slice; their text must not
carry shared content (L5).

## 13. Test plan

Run in headless Chrome over CDP (WebCrypto available) locally, and in Node in CI. No key, token or
recovery code in any file; vectors use throwaway keys generated in the test.

| # | Area | Check |
|---|---|---|
| 1 | Crypto vectors | Fixed-key AES-GCM encrypt and decrypt with AAD; a changed AAD field fails |
| 2 | Wrap | Device A wraps a piece key for device B; B unwraps; a third device cannot |
| 3 | Recovery | `R` unseals RP; a new device regains every key; a wrong `R` fails with no oracle |
| 4 | Invite | Valid join; expired code refused (410); reused code refused; 5 wrong tries burn the code |
| 5 | Key swap | A forged public key with a wrong `mac` is refused by the admin device |
| 6 | Approval | A pending device cannot call any member API before approval (401) |
| 7 | Merge properties | Random sets of envelopes merge to the same result in any order, twice, and in groups |
| 8 | Log rules | Union, field-level HLC, tombstone beats edit, re-add makes a new id |
| 9 | Doc conflict | Two heads edited from the same base: winner by HLC, loser kept as a conflict copy visible to both |
| 10 | Shopping list | Two devices, one add each while offline; both items appear on both after sync; tick merges |
| 11 | Access | A private piece is invisible to another member; a viewer put returns 403; a non-member returns 401 |
| 12 | Rotation | After revoke the member gets 401; an old wrap cannot decrypt a new generation blob; a put with the old `kid` returns 409 |
| 13 | Rollback | A feed `seq` that goes down stops sync and shows the message |
| 14 | Replay | A repeated `put` with the same `rev` returns 409 |
| 15 | Limits | An oversize blob returns 413; the daily budget returns 429 |
| 16 | Blob inspection | Read a stored blob: no readable title, text, amount or name; check by searching for the test strings |
| 17 | Log check | Function logs contain no body, token, or `pid` plus text |
| 18 | Export | Plain and protected export, import preview, additive import, a conflict copy for a differing `pid`; a wrong passphrase fails |
| 19 | Secrets | An export and a shared note contain no calendar link; `check.py` secret scan passes |
| 20 | Offline | Edits made offline survive reload and send after return |
| 21 | Two browsers | Two real browser profiles, two members, the family list end to end |
| 22 | Screen | 375 px screenshots of Share sheet, join, approval, revoke, conflict copy, "Shared with me" |
| 23 | iPhone | Join, share, return-to-app sync, and update on the owner's iPhone Home Screen |
| 24 | Guards | `python3 scripts/check.py` green; each file under the size limits |

## 14. Changes this design makes to PLAN, and known limits

Changes for the master session to apply to PLAN (not edited here):
1. 9.4 wire format: replace "one blob per piece, key `hh:<hid>:p:<pid>`" with per-device streams
   (8.1), a feed (8.2) and wraps stored per `(pid, kid, did)` (8.4).
2. 9.4 server: `guard.js` needs a `maxBody` option; `sync.js` ops are in 10.5.
3. 9.5 revocation: "re-encrypt and re-wrap" becomes "rotate forward, keep history" (6.1).
4. 9.5 recovery: the recovery code seals a recovery key pair, not the household keys (5.5), because
   private device keys are non-extractable.
5. 9.5 joining: add the invite MAC, the admin approval step and the safety code (5.2, 5.3).
6. Section 12 of PLAN: the open decisions in section 15 below.

Known limits, stated plainly:
- A viewer holds the piece key. The server blocks their writes; cryptography alone does not. v1
  accepts this. A later version signs every blob with the device signing key and has readers check the
  signer is an editor in an admin-signed access list (decision O4).
- The server sees how many members, devices and pieces exist, blob sizes and write times.
- KV is eventually consistent; a new write may take up to about a minute to appear elsewhere.
- Polling, not push: a change appears on return to the app or on the next debounce.

## 15. Open decisions (marked; not answered here)

### Owner decisions (recommended default shown, the owner decides)

| # | Decision | Recommended default |
|---|---|---|
| O1 | Control data store: KV only with admin approval and read-back, or add a Durable Object for the access list | KV only for v1; add the Durable Object if a lost update is ever seen |
| O2 | If KV free-tier limits are too tight in slice 17: paid Workers plan, or a Durable Object | Decide with measured numbers |
| O3 | Safety code comparison: optional with a QR, required with a short code | As stated in 5.2 |
| O4 | Viewer forging: accept in v1, or build signatures and a signed access list before slice 19 ships | Accept in v1, build signatures later |
| O5 | Can an admin see a child's space, and how is it shown (PLAN open decision 3) | Yes, shown plainly to the child; wording needs L2 first |
| O6 | Is the spouse an admin or an adult; how many admins | The spouse as admin, two admins in total |
| O7 | A new member sees history by default | Yes, with "Only from now on" |
| O8 | May a protected export include `zimpost-secrets` (calendar links, tokens) | No |
| O9 | Sharing part of a budget: one book (v1), or per category | One book |
| O10 | Tombstone lifetime and conflict copy retention | 180 days; copies kept until deleted |
| O11 | Names: free text typed by the admin, stored only in the encrypted roster | Yes |
| O12 | Default grant for pieces created in the family space | Adults edit |

### Legal questions (for Omer Hanegbi or Omri Siri; no answer or advice given here)

| # | Question |
|---|---|
| L1 | May a child account be created, and under what consent, age, retention and region rules? Blocks slice 20 step 6. |
| L2 | May an admin parent see a child's space, and what must the child or the parent be told? Blocks the wording in slice 20 step 4. |
| L3 | Other adults (the spouse, friends) place data on third-party infrastructure (Cloudflare): is a notice or consent needed, even for an encrypted blob? |
| L4 | Guests and friends outside the household (calendar bundles, "live" mode): any terms, notice or data-protection duty? |
| L5 | Notification text (row 20, D4): may it carry any shared content, or only generic text? |
| L6 | Deletion and export: what must "Delete my data from the server" and revoke remove, and how fast? Retention of ciphertext and metadata after a member leaves. |
| L7 | A public release beyond family and friends: what must exist first? (Already listed in PLAN "Later".) |
| L8 | Is holding metadata (member count, write times, grant lists) for non-owner members acceptable without further notice? |

Until the legal contacts answer, no child account is created, no friend or guest sharing goes beyond the
owner's invited family and friends, and nothing in the app presents itself as legally compliant.
