# Private calendar layers (slice D)

Layers: Mood and notes, Habits, Cycle and symptoms, Intimacy and pregnancy. A personal log, not medical advice.
"ZimplyTax" is a separate app (zimplytax.zimpost.com), so it is a link, not a layer here.

## What is stored, and where
- IndexedDB database `zimpost-private` (stores: one `kv` table: `deviceKey`, `meta`, `blob`). It is not a piece, not in
  `myday.store`, not in `zimpost-secrets`, so export, sync and sharing (which read pieces) never carry it. The one
  way out is a locked backup the person switches them into (below).
- `blob` is one AES-256-GCM ciphertext of all entries. `meta` holds a random salt, the round count, the wrong-PIN
  counter and the wait-until time. Neither holds readable data.
- Nothing private goes into a URL, a log, analytics, a server call or a function. There is no endpoint for it.

## Lock
- PIN of 4 to 8 digits (six or more recommended). Key = PBKDF2-SHA256 (310000 rounds, random salt) of the PIN, then an HMAC
  with a random NON-EXTRACTABLE device key held in this browser profile; the result is the AES-GCM key.
  Why the device key: the stored bytes alone must never be enough to guess a short PIN offline.
  An attacker needs this browser profile and the PIN.
- Wrong tries are counted before each attempt. After 4 misses: a wait of 30 s, doubling, capped at 15 minutes.
- The key and the decrypted data live in memory only. They are dropped on Lock, when the app has been hidden for 30 seconds,
  on Delete all, and on every reload. A forgotten PIN cannot be recovered (Delete all, then set up again).
- Limit, stated plainly: this protects the data at rest and against casual access. It does not defend against malware or
  a person who has the unlocked phone, and it is not a substitute for the phone's own lock.

## Face ID and passkey: not shipped, spike needed
A WebAuthn assertion alone only proves a person is present; it cannot unlock data unless the key is bound to it. Binding
needs the WebAuthn `prf` extension, and its support inside an iOS Home Screen web app is unproven. Until a spike on the
owner's iPhone shows `prf` works there, the PIN is the only unlock. Do not ship a passkey "gate" that is not bound to the
key: it would look secure and not be.

## Visible controls
Layer switches, "Hide private layers" (hides marks and the day panel at once, stays unlocked), Lock, and Delete all (two
taps; removes the database, the key and the memory copy). Marks are small purple dots in the month, week and day views,
with no text on a phone (layer names show only in wide month cells).

## Backups and safety copies (MP-7, 2026-12-30)
Private layers are in no safety copy. A locked backup holds them only when the person turns the switch on while
making it (D4): it is off every time, needs the vault's PIN, and is offered only under the app's code, never under an
own phrase. Inside the locked file they are protected by that code alone, not by the PIN or the device key.
`backup.js` and `safety-copy.js` do not open the vault stores; `settings-backup.js` hands the entries in. A restore
adds them last, as its own step: on a phone without a vault the person chooses a new PIN; on a phone with one, its
own PIN is needed and only missing entries are added. No entry or switch on the phone is replaced or removed.
`safety-copy.js` undo does not cover them.
