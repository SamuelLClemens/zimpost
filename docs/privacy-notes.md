# Privacy notes (ZP2-7, design notes only)

Status: draft for the owner's decision. The owner has the final say. Nothing here is legal advice;
the options below are listed neutrally. Wording with legal weight stays marked as a draft on the page
(`site/js/screens/privacy.js`, route `#/privacy`) until a choice is recorded here with its date.

## 1. What the code does today (read from the code, 2026-12-18)
- Device only: pieces (IndexedDB), layout, the app key and secret calendar links (`js/lib/secrets.js`,
  separate store, not in backup or export), private layers (`js/lib/private-vault.js`, encrypted with a PIN).
- Sent to our server (`js/lib/api.js`): POST, app key header, JSON body, never a URL. Weather alone also works without a key.
  - `/api/calendar`: calendar link, calendar id, first and last day (at most 62 days). The server fetches the link
    from an allowed host (Google, Outlook) and returns title, place, start, end, all-day. Code stores and logs nothing.
  - `/api/holidays`: year and an Israel flag, forwarded to Hebcal.
  - `/api/pic` (PHOTOS-1): the link of a NASA story on screen. The server picks the picture from NASA's feed and
    fetches it, so NASA sees our server, not the phone. The picture may be kept at the edge for 24 hours under a
    digest of its address. No link is logged.
  - Other calls: weather (place rounded to about 1 km), news feeds and search, places, stocks, sports, fx, daily, archive.
  - `/api/oauth`: status and start only; returns public client values. No token exchange is built.
- Rate limit (`functions/_lib/guard.js`): a SHA-256 digest of address, minute and app key in the edge cache, expiring with the minute.
- Weather without a key (`functions/_lib/open-guard.js`, D1 `zimpost-limits`, tables in `db/open-weather.sql`): per day a random value and, per
  address, a SHA-256 digest with request and unit counts; no address, place or town. Deleted at the next keyless request or keyed cache miss
  after midnight UTC. D1 Time Travel keeps a recovery history (7 days on the free plan), so "deleted" is not "gone at once".
- Not known from code: the hosting platform's own technical records, their retention and where they are kept.
  Confirm from the platform settings before the page makes any claim about them.

## 2. Wording choices for the owner (each needs a decision and a date)
| Point | Option A | Option B | Option C |
|---|---|---|---|
| Who is responsible (controller identity) | A named person | A named company | Left generic until a company exists |
| Contact | A dedicated mailbox | A form on the site | No contact until decided |
| Retention of platform records | State a period once confirmed | State "set by the host" with a link | Say nothing on retention |
| Jurisdiction and governing rules | Name one | Name none | Name by user region |
| Page language | English only | English plus machine drafts, flagged | Core languages, reviewed |
| Page status label | Keep "Draft" | Remove at publication | Version and date line |
No addresses, names or periods have been invented. The page lists them as "still to be decided".

## 3. Design notes, no code
- Narrow Google scope: when the exchange ships, `oauth.js` asks for `calendar.events` and `calendar.calendarlist.readonly`.
  Options: keep both; split read from write so write is requested only on first "add event"; drop calendar list and ask for a calendar id.
- Optional passphrase backup: encrypt the backup file on the phone with a key derived from a passphrase the owner types
  (PBKDF2 or Argon2id, AES-GCM). A lost passphrase cannot be recovered. Default stays the plain file.
- Per-device key plan: each device holds a non-extractable key, as the private vault does; a new device is added by an
  approval from an existing one. Ties to `docs/sharing-design.md`; no sync is built.
