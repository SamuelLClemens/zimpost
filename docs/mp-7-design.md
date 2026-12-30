# MP-7 Nothing gets lost: threats, then design

Written 2026-12-29. Design only, nothing here is built. Slice: `docs/MASTER-PLAN.md` part D, block 12.
Fixed by the owner (relayed 2026-12-28): the backup is saved through the share button only, no automatic place;
every new stored field needs the owner's yes; the merge needs an independent security review and the owner's written yes.
"ESTIMATED" and "unknown" mean exactly that. Statements about today's code come from reading it, not from a run on a phone.

## 0. Faults in today's backup, found while reading

| Id | Fault | Where | Effect |
|---|---|---|---|
| F1 | Voice recordings are not in the backup. A recording is a `Blob` inside the notes piece; `allRecords()` copies records through JSON, which turns a `Blob` into `{}` | `pieces.js` `allRecords`, `widgets/notes.js` | The file loses every recording without a word. Restoring it on the same phone also replaces the good recordings with empty ones |
| F2 | When the pieces database cannot be read, `allRecords()` returns only what is in memory, with no error | `pieces.js` | An incomplete file is reported as a good one |
| F3 | The limits (2,000 pieces, 5 MB a piece, 20 MB a file) are checked on restore, not on save | `backup.js` `build`, `parse` | A file can be saved that can never be restored |
| F4 | A restore writes pieces first and settings second, and the result of putting the old pieces back is not checked | `backup.js` `restore` | A crash between the two steps leaves a mix |
| F5 | Another open window keeps its own copy of the settings and writes all of it on its next change | `store.js` `persist` | It can overwrite a finished restore |
| F6 | The first-run screens offer no restore | `screens/first-run.js` | On a clean phone the person must find Settings first |

F1 loses data today. Recommendation: fix F1 and F2 in their own small slice before MP-7 (decision D1).

## 1. Assets, and what is excluded today

**In the backup file today:** card layout, pieces (notes, lists, budget, own days, saved news and the rest), weather
places with coordinates, the calendar list (name, colour, kind, on or off), and the settings named in `SETTING_KEYS`.
The file is readable text.

**Left out today**

| What | Where it lives | In MP-7 |
|---|---|---|
| App key | database `zimpost-secrets`, `keys` | Stays out, always |
| Secret calendar links | database `zimpost-secrets`, `keys` | Stays out, always |
| Calendar sign-in tokens | database `zimpost-secrets`, `accounts`, `pending` | Stays out, always |
| Private vault (mood, habits, cycle, intimacy) | database `zimpost-private` | Out unless the person switches it on (D4) |
| Voice recordings | inside the notes piece | Must go in (F1) |
| Half-typed drafts, "tonight" and "kept today" marks, reminder marks, Tools text | `myday.store`: `draft.quick`, `device.*`, `todaySnooze`, `todayKept` | Stays out; the screen says so |
| Phone Checkup answers and Tales data | their own storage | Stays out; the screen says so |
| Fetched weather, news and events, sky pictures | caches | Stays out; fetched again |

**What needs protecting:** the content above, the passphrase, the key made from it, the safety copies on the phone, and
the person's trust that a file called "backup" really opens.

**Outside this design:** malware on the phone, a person holding the unlocked phone, and a changed release served from our
own address. Encryption in a web page cannot defend against the page itself. The defence there is the strict content
policy, no outside code, and review.

## 2. Threats

Tests named `T..` go into `scripts/test_backup_lock.js` (logic) or `scripts/browser/test_backup_lock.py` (real Chrome).

### Someone reads what they should not

| No. | Attacker | Harm | Defence | Proof by test |
|---|---|---|---|---|
| 1 | Anyone who gets the file: cloud storage, a mail account, a lost laptop | Reads notes, money, places | The whole content is encrypted before the share sheet opens; only the header of 3.2 is readable | T1: a unique marker in every kind of piece; none appears in the file bytes, as text or as base64 |
| 2 | The same person with fast hardware, guessing offline without limit | Opens a file with a weak passphrase | A generated 100-bit code is the default; an own phrase has a minimum; slow key derivation (3.1) | T2: short, repeated, simple-run and few-character phrases are refused; the generator uses `crypto.getRandomValues` and 10,000 codes hold no repeat |
| 3 | Finder of an old plain backup in Files or mail | Reads everything, whatever we lock now | Plain saving ends (D3); after a locked file is checked, one line asks the person to delete old files. The app cannot delete them | T3: no path in the shipped code saves plain backup text |
| 4 | Finder of file and passphrase kept together | Opens it | The code is never in the file, its name, the share title or the share text. The screen says: keep them apart | T4: spy on `navigator.share`; title, name and text hold no part of the code |
| 5 | Anyone reading logs, memory or storage later | Finds the passphrase or key | Never stored or logged; the key is non-extractable; fields are emptied on finish, cancel, leaving the page, and after 30 s hidden. A new code stays in memory until the file is made, the step is cancelled or the page is left (hiding the app does not drop it) | T5: after a full run, search `localStorage`, every database, every cache and the console for the code |
| 6 | Reader of the backup, or a bug of ours | App key, calendar link or token rides along | `backup.js` never opens the secret store; calendars are copied field by field; the final text is searched for private-link patterns before it is locked, and a match stops the save and names the card | T6: seeded false secrets are absent after decryption; the secret database is never opened; a link planted in a card setting stops the save |
| 7 | Person with the unlocked phone | Reads private layers through a backup | The vault goes in only when it was unlocked with its PIN in this visit and the switch is on, each time | T7: a locked vault or switch off gives a file with no private part |
| 8 | Person looking into the phone's storage | Reads yesterday's items, also those "deleted for good" | Copies have the same protection as the live data and never hold the vault or secrets. "Delete for good" also erases from the copies (3.8) | T8: delete for good, then search both copies for the marker |
| 9 | Storage provider or mail service | Learns size, date and number of recordings | The main part is padded to 64 KB steps; the rest is accepted and written in the privacy page | T9: two small backups of different content have the same main part size |

### Someone changes or swaps the file

| No. | Attacker | Harm | Defence | Proof by test |
|---|---|---|---|---|
| 10 | Someone who can edit the stored file | Altered content is restored | AES-GCM refuses any change; the header is bound to every part | T10: flip one bit in each region (header, each IV, each part, checksum); each is refused and nothing is written |
| 11 | The same, editing the header | Weaker or endless key derivation (phone hangs) | Only the listed algorithm; rounds accepted from 600,000 to 2,000,000; all lengths checked before any work | T11: rounds 1, 599,999, 2,000,001, text and negative are refused before `deriveBits` runs |
| 12 | The same, cutting or reordering parts | A recording is missing or swapped | Part number and part count are bound into each part; the main part lists every recording | T12: remove, repeat and swap parts; all refused |
| 13 | Someone who sends a prepared file with its passphrase | Harmful text or huge data enters the app | A decrypted file is not trusted: the same field checks as a plain file; text is escaped on screen; recordings only with known audio types; size limits | T13: every case of `test_backup_malformed.js` runs again inside a locked file |
| 14 | The same, or a mix-up | An old or foreign file replaces new data | Nothing is written before a screen shows the file's date and the counts, now against file; a copy of the present state is made first (3.7) | T14: an older file shows its date and a warning; cancel changes nothing |

### Nobody attacks, but data is lost

| No. | Cause | Harm | Defence | Proof by test |
|---|---|---|---|---|
| 15 | Forgotten passphrase | The backup is worthless, for good | Said before the first save; the code is typed back before the file is made; "Check my backup" brings the loss to light while the phone still works | T15: the save cannot continue until the second entry opens the file |
| 16 | A file that was never good (F1, F2, F3) | Found out only after the phone is lost | A strict read that fails loudly; limits checked on save; the finished file is opened again in memory and compared item by item before Share appears | T16: a failing database read stops the save; 10,001 pieces stop the save; a recording survives byte for byte |
| 17 | Share sheet closed, or the target failed | The app claims a backup that does not exist | "Cancelled" is never recorded. A finished share proves only that the sheet accepted the file, so the screen says "handed over" and offers the check | T17: cancelled and failed shares leave `lastExport` unchanged |
| 18 | Full phone while making a copy or restoring | Old data gone, new data not there | New before old: the old copy is deleted only after the new one is on disk; a restore starts only after the "before" copy is saved | T18: a quota error at each write; the old copy and live data are identical afterwards |
| 19 | App closed or crashed in the middle of a restore (F4) | A mix of two states | A marker is written first; the next start puts the "before" copy back, then removes the marker | T19: stop at each step, start again; the state is all old or all new |
| 20 | A second window (F5) | It overwrites the restored settings | Other windows are asked first; unsaved text there stops the restore; the rest reload afterwards | T20: two windows, restore in one, change in the other; the restored data holds |
| 21 | An update or a rollback | An older release cannot read new storage or a new file | A separate database, no version change of `zimpost`; the plain reader stays for good; an older release refuses a locked file and changes nothing | T21: the last release starts with the new database present and shows all data |
| 22 | iOS clears the site's storage | Data and safety copies go together | Said in plain words: a safety copy is not a backup. The monthly reminder stays | T22: the text is on screen at 375 px |

## 3. Design

Web Crypto only, no library, all in the browser. New files: `js/lib/backup-lock.js` (format, lock, open; no page access)
and `js/lib/safety-copy.js`. Loaded only when Settings or a copy needs them, so the first load does not grow.

### 3.1 Key derivation

- PBKDF2, HMAC-SHA-256, **600,000 rounds**, 16 random bytes of salt, new for every file. Output: one AES-256-GCM key,
  non-extractable, for `encrypt` or `decrypt` only.
- 600,000 is ESTIMATED as today's common recommendation for this function, from memory. Confirm it with 3 sources in the
  build. The vault uses 310,000; it is not changed here.
- Time on the owner's iPhone: unknown. Step 1 measures it. If it is above 3 seconds, a progress line is shown; the
  rounds do not go down. Argon2 and scrypt are better against special hardware but are not in Web Crypto.
- **Generated code (default):** 20 characters from the 32-letter Crockford set, shown as four groups of five. That is
  100 bits, too many to guess at any speed. Case, spaces and hyphens are ignored; O reads as 0, I and L as 1.
- **Own phrase:** at least 16 characters after Unicode NFKC and trimming, and not one repeated pattern. No strength
  meter, because it would promise more than it can know.
- One function prepares the text for both saving and opening, so the same typing always gives the same key.

### 3.2 File format, version 1

```text
"ZPLOCK01"          8 bytes, fixed
header length       4 bytes, big endian, at most 4,096
header              UTF-8 JSON
parts               each: IV (12 random bytes), then ciphertext with its 16-byte tag
checksum            SHA-256 of everything before it
```

```json
{ "format": "zimpost-backup-locked", "version": 1,
  "kdf": { "name": "PBKDF2", "hash": "SHA-256", "rounds": 600000, "salt": "<base64>" },
  "cipher": "AES-256-GCM", "parts": [65552, 48213] }
```

- Part 0 is today's backup JSON, version 2: the present fields, plus the date, the app version, a list of recordings
  (id, type, length, part number) and, only when chosen, `private`. It is padded with spaces to the next 64 KB.
- Each further part is one recording. This keeps one large recording from needing a second full copy as text in memory.
- Additional data for every part: the exact header bytes, the part number and the part count. No IV is used twice with
  one key, because each file has its own salt and each part its own random IV.
- The checksum is not a security measure. It only separates "the file is damaged" from "the passphrase does not fit".
- Readable by anyone: that it is a Zimpost backup, the settings above, the sizes, the number of recordings, and the
  date in the file name.
- File name `zimpost-backup-DATE` plus an ending. Which ending the iPhone share sheet and file picker accept: unknown,
  tested in step 1. If a binary file is refused, the same bytes go as base64 inside a `.json` file.
- An unknown higher version is answered with "This backup needs a newer Zimpost. Nothing was changed."

### 3.3 Saving

1. The person taps "Make a locked backup". The app shows a new code, or a field for an own phrase.
2. The person stores the code (password manager or paper) and types it back. No copy button at first, because a copied
   code can reach other devices through a shared clipboard.
3. Strict read, limits, the search for private links, then lock.
4. The finished file is opened again in memory with the **second** entry, and every item is compared.
5. A new button, "Share the file", opens the share sheet. It needs its own tap: a browser allows sharing only shortly
   after a tap, and steps 3 and 4 may take longer.
6. When the sheet reports success, `lastExport` is set. The screen says "Handed over. Now check it."

The passphrase is asked every time and never kept. The fields carry the standard password hints, so the phone's own
password manager can offer to fill them; that is the person's choice, outside Zimpost.

### 3.4 Wrong and forgotten passphrase

- Wrong: "This passphrase does not open this file. Nothing was changed." No limit on tries, because a limit in the app
  does not stop someone who holds the file. The field keeps its text so that a typing slip can be fixed.
- Damaged: "This file is damaged. Nothing was changed." This comes from the checksum, before a passphrase is tried.
- Forgotten: nobody can open the file, not even us. While the phone works, the person makes a new backup with a new code.
  No hint is stored. This is said before the first save, in one sentence.

### 3.5 "Check my backup"

Pick a file, type the passphrase. The app decrypts and checks every part in memory, then shows the date, the counts and
"This backup opens. Nothing was changed." It calls no write function. It also says whether recordings and private layers
are in the file. The best check opens the file from the place where it was stored, so the screen asks for that.

### 3.6 Restore, also on a clean phone

- First run gets one quiet line: "I have a backup" (F6). On an iPhone the Home Screen app is ESTIMATED to have its own
  storage apart from Safari, so the text says: put Zimpost on the Home Screen first, then restore inside it.
- Order: pick, passphrase, full check in memory, counts and date, confirm, "before" copy, marker, pieces and recordings
  in one database step, settings, read back and compare, remove the marker, reload all windows.
- Afterwards the screen lists what must be entered again: app key, secret calendar links, calendar sign-ins.
- **Private layers**, if the file has them: the person chooses a new PIN and the vault is sealed again on this phone,
  since the old phone's device key cannot move. An existing vault is never replaced without its own PIN and a second
  confirm. The vault is written last; if it fails, the rest stays and the screen says that the private part is missing.
- **Old plain files** still open, with today's checks, for good. A plain file made before F1 is fixed holds empty
  recordings: the app says how many are missing and does not replace a good recording on the phone with an empty one.

### 3.7 "Undo to yesterday"

- On the first opening of a day, after the first paint and before the first change is written, the app keeps a copy of
  the present state. The first write of the day waits for it, at most 2 seconds; after that the write goes ahead and the
  copy is marked with its real time. Typing is never blocked.
- The button names the real time: "Go back to how it was on 28 December, 07:12". If the app was not opened for a week,
  the copy still shows the last state before today's changes.
- Undo shows the counts, now against copy, then keeps the present state as the "before" copy and replaces. "Before" can
  be brought back the same way, so an undo can itself be undone.
- Covered: pieces with recordings, layout, places, calendar list, settings. Not covered, and said on screen: private
  layers, app key, calendar links, sign-ins, drafts. A calendar removed today comes back without its link.
- An undo never touches a field with unsaved text: it asks to save or leave that first.

### 3.8 Full storage and deletion

- A new copy is written beside the old one; only then is the old one removed. A full phone keeps the old copy, and
  Settings says "No room for a new safety copy. The copy of 27 December is kept."
- If the "before" copy cannot be written, undo and restore stop with "No room to do this safely. Nothing was changed."
- "Delete for good" in the bin also erases the item from every copy. A copy that cannot be rewritten is deleted,
  because a promise to delete outranks a copy.
- Room needed: about the size of the pieces for each copy, so up to three times today's use. Recordings make this large;
  real figures are unknown and measured in step 1.

### 3.9 Changes after the independent security review (2026-12-30)

- A restore or undo writes its copy as `next`. Only after it worked does `next` take the place of `before`.
- A copy that has to give way is kept under its own name (`kept-...`) and offered in Settings: the older `before`
  (it expires 7 days after it was made, like `before`), a `next` left over by a try that did not finish, and the
  copy from before a damaged start. The last two stay until the person removes them.
- `restoring` holds the time of the copy. A start with the marker and a `next` of that time puts `next` back, keeping
  every recording and every piece saved since. A marker that matches `before` means the restore finished: only the
  settings are written again. When repair cannot run, the app does not start: a page offers "Try again" and checks
  for a new version; after a second failure, or when the copy is gone, it also offers "Keep what is on this phone",
  which leaves the copies. "Delete for good" is refused while the marker is there.
- The roll back after a failed read back uses the same merge as repair. After a half done restore no piece is
  written until the next start.
- A recording stored as text by an older app becomes a recording again, whatever its type says: in a file, in a new
  backup, and on the phone at the next start.
- The replace step compares every piece with what was read, in the same transaction, and stops on any difference.
- A window that another window's restore has made old writes no copy.
- Limits: 500 cards, 500 places, 200 calendars, 10,000 pieces, 5,000 recordings, a 64 KB header. The save names
  what is over. The number of recordings left out is stored in the file and said at restore.
- A new stored field `damaged` (`myday.store`): the time of a start that could not read the stored setup. Daily
  copies go on; the good copy is kept beside them until the person goes back to it or dismisses the notice.
- Own phrase: also refused are a simple run of letters, digits or keys, and fewer than 5 different characters.

## 4. New stored fields, for the owner to approve one by one

| No. | Field | Where | Holds | Kept until | Why |
|---|---|---|---|---|---|
| S1 | `yesterday` | new database `zimpost-safety`, on the phone | Copy of pieces with recordings, layout, places, calendar list and settings, plus day and time | Replaced by the next day's copy | Undo to yesterday |
| S2 | `before` | the same database | The same content, from just before an undo or restore | 7 days, or the next undo or restore | Undo the undo; crash safety |
| S3 | `restoring` | `myday.store` | "yes" and the start time, no content | Removed when the restore ends | Repair after a crash |
| S4 | `lastCheck` | `myday.store` | The day on which "Check my backup" last succeeded | Overwritten each time | Says "Checked on..." and reminds when a backup was never checked |

`lastExport` exists already (owner yes, 2026-12-27, relayed). Its meaning narrows to "a locked file was handed over".

New inside the file, not on the phone: app version, list of recordings, the recordings, and `private` when chosen.
Never stored anywhere: the passphrase, the code, a hint, the key, the number of wrong tries. Nothing goes to a server.

## 5. Open decisions for the owner

| No. | Question | Options | Recommended |
|---|---|---|---|
| D1 | Voice recordings are missing from today's backup (F1). When is it fixed? | Small fix first; or with MP-7 | Small fix first, since data can be lost now |
| D2 | What locks the file? | A code made by the app; an own phrase; both offered | Both offered, the code first |
| D3 | May the readable (plain) backup still be saved? | No, locked only; or keep it behind a warning | Locked only. Old plain files still open |
| D4 | May the private layers go into the locked backup? | Never; or a switch, off each time, and only with the app's code | The switch, built as its own last step |
| D5 | How many safety copies? | Yesterday and "before"; or 7 days | Yesterday and "before": less room, fewer old traces |
| D6 | A computer or browser without a share sheet: today the app downloads the file there | Keep the download only where there is no share sheet; or no backup there | Keep it: the person still taps, and nothing is automatic |
| D7 | The four fields S1 to S4 | Yes or no for each | Yes to all four. Without S1 there is no undo; without S2 and S3 a crash can mix data |

"Share button only" could also be read as forbidding the download in D6. That is my open reading, so it is asked.

## 6. Build steps

| Step | Work | Done when |
|---|---|---|
| 0 (own PR if D1 says so) | Fix F1 and F2: recordings in the backup, a strict read that fails loudly | A made-up recording goes through save, clear and restore byte for byte in real Chrome; a failing read stops the save |
| 1 | Measure on a real iPhone with made-up data: derivation time, share sheet and picker with a binary file, largest backup that locks and opens, room used | The four figures are in this file. A size limit is set from them, checked on save and on open |
| 2 | `backup-lock.js`: format, lock, open | T1, T2, T9 to T13 pass; one fixed test file, made once with a published test passphrase, opens in every later release |
| 3 | Save, share and check screens; plain saving off if D3 says so | T3 to T6, T15 to T17 pass; screens at 375 px, light, dark and large text |
| 4 | `safety-copy.js`, undo, deletion in copies (needs S1, S2) | T8, T18 pass; undo and undo of the undo compare equal, item by item |
| 5 | Restore with marker, two windows, first-run line, old plain files (needs S3) | T14, T19 to T22 pass; back up, clear, restore and compare every item on a clean Chrome profile |
| 6 | Private layers in the file, if D4 is yes | T7 passes; vault to vault on a clean profile with a new PIN; an existing vault stays without its PIN |
| 7 | Words and papers: Settings, privacy page, `docs/private-layers.md`, `docs/what-leaves-your-phone.md`, `docs/ops.md` (an older release cannot open a locked file) | Guards green; the owner has read the one sentence about a forgotten passphrase |
| 8 | Independent security review, then `/security-review` | No open finding; the reviewer was given the code and this file, not a verdict |
| 9 | Restore on a real, clean iPhone Home Screen app; the owner's written yes | Every item compared; the yes is recorded with its date; only then merge |

Questions for the reviewer: is the additional data enough against swapped parts; is one key per file with random IVs sound
at this number of parts; does the checksum give an attacker anything new; can any path write before the full check ends;
does "Delete for good" really reach both copies.

**Unknown today:** derivation time and memory limit on the iPhone, file types its share sheet and picker accept, typical
size of recordings, and whether a rollback was ever tried once (`docs/MASTER-PLAN.md` asks for that before MP-7).

## Owner answers (2026-12-29, form in the CEO chat, relayed)

All seven decisions took the recommended option.

- D1: a small separate fix for missing voice recordings and restore overwrite comes first; reproduce before fixing.
- D2: both, app-made code first. D3: new backups are locked only; old plain files still open.
- D4: private layers: a switch, off each time, app code only, built last. D5: two safety copies (yesterday, before).
- D6: a plain download stays where there is no share sheet; with D3 this means a download of the locked file.
- D7: the fields `yesterday`, `before`, `restoring` and `lastCheck` are allowed.
