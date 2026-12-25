# After Life: design (slice ZP-AFTERLIFE, 2026-12-08)

Design and backlog only. Nothing here is built yet. Not legal advice: every legal point is a question for
the owner's end consultation with a lawyer (contacts: Omer Hanegbi or Omri Siri).

Scope (owner, 2026-12-08): rename the preset folder to "After Life" and make it a well organised place to prepare, in
advance, final wishes, a will, per-person folders, access for a trusted person and where to find things, plus
suggested extras.

Owner rules that bind this design: security first, built air tight; privacy modelled on Signal; the device
talks only to our own server; our server must never be able to read this content.

## 1. What exists today (5 lines)

1. A ready-made Notes folder `{ id: "fd-gone", name: "If I am gone", preset: true, private: true }` in `site/js/lib/note-doc.js` (line 104); the name lives in code only.
2. Its notes sit in the ordinary notes piece in IndexedDB, in plain text: they are NOT encrypted (the encrypted `private-vault.js` holds only the private calendar layers).
3. The folder is left out of "All" and the "export all" file; opened on purpose it exports a plain Markdown file (`toMarkdown(d, now, "fd-gone")`), which can land unencrypted in Files, Downloads or iCloud Drive.
4. Planned work would carry it along today: sync (slice 17) and "back up everything" (P2) read the notes piece, and the AI clean-up idea only excludes it "by default".
5. Tests: `scripts/test_folders.js` checks the preset names, the hidden view and the export rule.

## 2. Leaders studied, and what we take from each

Each fact below comes from the vendor's own help pages (checked 2026-12-08). One vendor is one source, so the
details are marked ESTIMATED where they matter; they guide the design, they do not ship as facts.

| Leader | What it does | What we take |
|---|---|---|
| Apple Legacy Contact ([what they get](https://support.apple.com/103128), [set up](https://support.apple.com/102631)) | The contact needs an access key made at set-up plus a death certificate. They get iCloud data, but never Keychain passwords or passkeys. The owner cannot pick what is shared. | A printed key made in advance. Passwords kept out of the general handover. We improve on it: the owner picks section by section what the trusted person gets. |
| Google Inactive Account Manager ([help](https://support.google.com/accounts/answer/3036546), [2021 post](https://security.googleblog.com/2021/10/google-protects-your-accounts-even-when.html)) | After 3, 6, 12 or 18 months without use (ESTIMATED, from the 2021 post), up to 10 people get chosen data; a warning comes first; they have about 3 months to download. | A release after a wait, with a warning to the owner first, and a per-person choice of what is released. |
| 1Password Emergency Kit ([kit](https://support.1password.com/emergency-kit/), [Secret Key](https://support.1password.com/secret-key-security/), [where to keep it](https://1password.com/blog/where-to-store-your-emergency-kit)) | A one-page printable PDF with the sign-in address and a long Secret Key, plus an empty box to write the password by hand. The page itself is not encrypted, so it must be kept safe. | The printed recovery kit: one page, plain steps, a long random code, a hand-written part, "keep it in a safe place". |
| Bitwarden Emergency Access ([grant](https://bitwarden.com/help/request-and-grant-emergency-access/), [use](https://bitwarden.com/help/emergency-access/)) | A trusted person asks for access; a wait time starts (at least 1 day); the owner can deny during the wait; if not denied, access opens. "View" or "takeover" level. | The core of our handover: request, wait, Deny button, then release. View only, never takeover. |
| Everplans ([checklists](https://www.everplans.com/articles/end-of-life-checklists)) | A short questionnaire builds a personal checklist; letters and video messages; an "ethical will" (values, not property). | Sections driven by a checklist that shows gaps, letters to loved ones, a values letter. |
| Cake ([about](https://www.joincake.com/)) | Four areas: end-of-life health care, legal, personal legacy, funeral wishes; a post-loss checklist for the family. | The four-area grouping, and a "first days" checklist for the person left behind. |
| Signal ([sealed sender](https://signal.org/blog/sealed-sender/), [spec docs](https://signal.org/docs/)) | The server moves locked data it cannot open; keys live only on the devices. | The server rule: our server stores only locked blobs and wrapped keys, never a readable word. |

## 3. Sections

The owner's five sections come first; the rest are suggestions. Each section is a list of notes with a
"Last checked" date (see 3.3), and each can be marked "Give to the trusted person after" or "Keep private".

### 3.1 The owner's five sections
1. **Funeral wishes.** Burial or cremation, place, religious or not, music, readings, who speaks, flowers or charity, budget, what NOT to do. Free text plus a short guided list.
2. **Will.** Two parts: (a) where the signed paper is (lawyer, safe, drawer, which copy is the latest, date signed); (b) an optional copy kept here (a photo or a typed draft), clearly labelled "copy, not the signed will". Whether a copy here counts for anything is a legal point (section 7).
3. **Per-person folders, one per child.** Each folder holds letters, stories and photos, advice for later, and letters meant for a set moment (see 3.2, item 12). The name is typed on the phone only; the repo holds no names. Delivery to children is a legal point.
4. **Passwords and access for the trusted person.** See section 5: we recommend this section points to a real password manager with its own emergency access, plus the few codes a password manager does not hold well.
5. **Where to find things.** Papers (passports, deeds, car papers, tax files), keys (house, car, safe, storage), accounts (bank, phone, utilities), contacts (lawyer, accountant, employer). Place only: "blue folder, top shelf", never the numbers themselves.

### 3.2 Suggested sections (each with why it helps)
1. **People to call first.** A short ordered list (family, closest friend, lawyer, employer); the first hours are a blur and this removes guessing.
2. **First 48 hours checklist.** Plain steps for the person left behind (who to call, what can wait); Cake's post-loss checklist shows families need this most.
3. **Bank and insurance list.** Which banks, which policies, policy holder, where the papers are (no account numbers); missed life insurance is a common loss.
4. **Pension, savings and benefits.** Pensions, provident funds, employer benefits, state benefits; these are often unclaimed because nobody knew they existed.
5. **Recurring bills: stop or keep.** Each bill with "stop", "keep" or "move to another name"; cuts surprise charges and keeps the lights on.
6. **Debts and money owed.** Loans, cards, money lent to others; the family needs a full picture before paying anything.
7. **Digital accounts and what to do with each.** Email, social media, cloud photos, subscriptions: delete, memorialise, download first, or keep; Apple and Google each offer their own legacy tools, so note whether they are set up.
8. **Phone and computer unlock.** How the trusted person gets into the phone and computer, or that they should not; without it, photos and two-step codes can be lost for good.
9. **Medical wishes.** Life support, pain relief, where the signed advance directive is (if any), the health care proxy; spares the family a hard guess in hospital.
10. **Organ donation wish.** Yes, no, or which organs, and whether a donor card exists; the decision often has to be made within hours.
11. **Pets.** Who takes them, vet, food, habits, money for their care; pets are often forgotten in plans.
12. **Letters to open on set dates.** For example a milestone birthday or a wedding day; the date is shown as a label, the app does not send anything on its own.
13. **Photos and stories.** Family history, favourite memories, where the photo archive is; the part families say they miss most.
14. **Values letter (ethical will).** Values the writer hopes will be carried on; Everplans offers this, and it is not a legal will.
15. **How the house works.** Boiler, fuse box, water main, alarm code location, Wi-Fi, bin days, who fixes what; one person may be the only one who knows.
16. **Car and vehicles.** Where the papers and spare key are, insurance, loan, service; a car left unregistered costs money.
17. **Work and business handover.** Employer contact, open work, any business the owner runs; avoids lost pay and lets colleagues finish things.
18. **Guardianship wishes.** Who should care for any dependants; only a pointer to the signed paper, since this is a legal point.
19. **Religious and cultural wishes.** Mourning customs, prayers, who leads them; families often disagree when this is not written down.
20. **Obituary and death notice draft.** The owner's own words and a photo choice; saves the family a painful writing task.
21. **Keepsakes: who gets which personal item.** Watches, jewellery, letters; a wish list only, which is a legal point if it differs from the will.
22. **A personal letter.** Personal words apart from the practical lists.
23. **Yearly review.** A reminder once a year to check every section is still true (see 3.3).

### 3.3 Organisation
- A section list with an icon and a "Last checked" date per section; sections older than 12 months show "Check again".
- A "What is missing" view (Everplans style): empty sections listed, with one tap to start.
- Templates are data (`js/lib/presets.js` style), not code, so a new section needs no new screen.
- Each section has a "Who sees this after" switch: "Trusted person" or "Nobody" (default "Nobody" until the owner chooses).

## 4. Security design (main part)

### 4.1 Goals and threats
Goals: only the owner can read it while alive; the trusted person can read the parts the owner chose, after the owner's death, without
being able to read them before; our server never can; nothing typed is ever lost.

| Threat | Answer |
|---|---|
| Our server or a copy of its data is stolen | Server holds only locked blobs and wrapped keys; no key it can use alone |
| Phone stolen while locked | Content locked with a key from the passcode plus a device key; wrong tries slow down (as `private-vault.js`) |
| Phone open on a table | After Life locks itself 30 seconds after the app is hidden and on a Lock tap |
| Someone reads the trusted person's phone early | That share alone opens nothing (4.4) |
| Phone lost or broken | Encrypted copy plus the printed recovery kit brings it back (4.6) |
| The app or server is gone in 20 years | Printed kit plus an encrypted export file can still be opened with a small open tool (4.6) |
| Leaks by the app itself | The "must never happen" list (4.8) with guards |

### 4.2 Keys (one content key, wrapped several ways)
- One random content key per device install (AES-GCM, 256 bits, made with Web Crypto), the **After Life key**. All After Life content is encrypted with it, each note with a fresh random nonce.
- The After Life key is never stored in the clear. It is stored only "wrapped" (locked) by other keys:
  1. **Unlock wrap**: key from the owner's passcode (PBKDF2-SHA256, the same rounds as `private-vault.js`), mixed with a non-extractable device key, like the vault. Opens it on this phone.
  2. **Recovery wrap**: key from a long random recovery code (at least 128 bits, shown as words) printed on the recovery kit. Opens it on any phone.
  3. **Handover wrap** (only the chosen sections, see 4.4): a separate key for "trusted person may read after", split in two shares.
- Why not just the vault's device key: a non-extractable device key cannot move to a new phone, so a key bound only to it is lost with the phone. The random After Life key wrapped several ways is also the answer to device loss.
- Reuse, do not invent: the unlock follows the ZimplyTax unlock design (in progress, see PLAN "Secure unlock"); the per-member wrapping follows slice 16 (per-piece key wrapped per member, ECDH key pair per device).

### 4.3 Unlock (passcode or Face ID)
- Phase 1: passcode (6 or more digits, or a phrase), with the vault's slow-down after wrong tries. No passcode hint stored.
- Phase 2: Face ID or fingerprint through a passkey with the WebAuthn PRF extension, which gives the page a secret only after Face ID. Support in Safari on the owner's iPhone Home Screen app is ESTIMATED (fewer than 3 sources checked); it must be proven on the owner's iPhone before it ships, and the passcode always stays as the fallback.
- A forgotten passcode is not the end: the recovery kit opens it and sets a new passcode.

### 4.4 How the trusted person gets access after death, and not before

Three options in plain words:

| Option | How it works | Good | Risks |
|---|---|---|---|
| A. Printed emergency kit in a safe place | A one-page kit with the recovery code and plain steps, in a sealed envelope in a safe, with the lawyer, or in a bank box. | Works without our server, without the app maker, even in 20 years. Simple. | Anyone who finds it early can read everything (if they also get the phone or the encrypted copy). It can be lost or burned. There is no "undo" once it is opened. |
| B. A second key on the trusted person's phone | That phone holds a key that opens the chosen sections. | Easy for them. | On its own it gives access NOW, which breaks the owner's rule. Only usable as one half of a split (option C). |
| C. Timed release with a Deny button | Their phone holds one share; our server holds the other share, locked. Neither share alone opens anything. They tap "Request access"; a wait starts (owner picks, for example 30 days); the owner's app shows "Your trusted person asked for After Life access" with a Deny button every time it opens; if nobody taps Deny before the wait ends, the server gives their phone its share and they can read the chosen sections. | No paper to lose; the owner can stop a wrong request; release is automatic after death; only the chosen sections. Bitwarden uses this pattern. | If the owner is ill and does not open the app during the wait, it opens while the owner is alive. If that phone is lost, the share is lost (needs a new set-up). Needs our server to still exist. Zimpost has no email, so the only warning is inside the app. Pages Functions have no timer of their own (ESTIMATED; Cron Triggers are a Workers feature), so the server checks the wait only when they ask again. Someone could force a request. |

A pure "check-in" timer (release when the owner has not opened the app for N months, like Google) is a variant
of C. It is not recommended alone: a long hospital stay would release it with no request and no warning channel.

**Recommendation: C as the main path, with A as the back-up.** The timed release gives the trusted person access in
weeks without any paper, and the owner can always deny it. The printed kit, sealed and kept with the will,
covers the cases C cannot: their phone lost, our server gone, or many years passing. The wait time and who
holds the printed kit are owner choices (section 9).

How C is kept unreadable to the server:
- The handover key H wraps only the "Trusted person" sections. H is split: share 1 = random, share 2 = H XOR share 1.
- Share 1 is wrapped to the trusted person's device key (slice 16 style) and kept on their phone. Share 2 is stored on our server.
- The server sees share 2 (random noise alone) and locked blobs. Server alone: cannot read. Trusted person alone: cannot read. Both together after the wait: can read the chosen sections only.
- The request, the wait start and the Deny are small signed records on our server; no content, no names, no reason text.
- Honest limit: if the server operator and the trusted person's phone worked together before the wait, they could read early. This is the price of no paper; option A alone avoids it.

### 4.5 Passwords: keep them here, or point to a password manager?

| | Keep passwords in After Life | Point to a real password manager |
|---|---|---|
| Safety | One more place to attack; we would need breach checks and audits we do not have | Audited products with their own emergency access (Bitwarden, 1Password) |
| Freshness | Goes out of date with every password change | Always current; the owner already changes passwords there |
| Handover | Our own release path (4.4) | Their own emergency access, plus our pointer |
| Simplicity for the trusted person | One place | Two places, but our page tells them exactly how |

**Recommendation: point to a password manager.** After Life holds a "Passwords" card that says which
password manager, that its emergency access is set up for the trusted person (with a check box and a date), and where
its own emergency kit is kept. It also holds the few things a password manager holds badly: the phone and
computer unlock (owner choice to include), the safe combination location, and which two-step codes live on
which device. If the owner chooses to keep passwords here anyway, they go in a section that is always
encrypted, is never shown in a list or preview, copies to the clipboard only on tap, and is handed over only
by 4.4.

### 4.6 Backup and loss of the device
- **Encrypted copy on our server (opt-in):** one locked blob plus the wrapped keys, stored like the planned sync (one encrypted blob per piece in Cloudflare KV). Updated after each save. The server cannot read it.
- **Encrypted export file:** an "Export locked copy" button writes `zimpost-afterlife-<date>.zpal` (locked with the After Life key; name reveals nothing). The plain Markdown export of this folder is removed (it leaks today, section 1).
- **New phone:** install Zimpost, choose "Restore After Life", type the recovery code from the kit (or use the server copy plus the code).
- **Long term:** a small open tool (documented format, standard AES-GCM) so a family member can open the export with the recovery code even if Zimpost is gone. Format documented in the repo, no keys.

### 4.7 Moving today's notes into the locked store (no loss)
- Copy each "If I am gone" note into the new encrypted store, read it back and check it opens, and only then delete the plain copy from the notes piece. If any step fails, the plain copy stays and the app says so.
- Old leftovers: `myday.store.damaged` (kept when the store cannot be parsed) may hold an old plain copy; the move clears After Life notes from it as well, with the same copy-check-delete rule.
- An older app version after a rollback would not see the moved notes; the release note says so and the move happens only once the new store is proven on the owner's iPhone.

### 4.8 What must never happen (guards where possible)
- No After Life content, titles or section names in: logs (`console.*`), server logs, analytics, error reports, URLs or query strings, push or local notifications, the page title, share sheet text.
- Never in the release cache of `sw.js` or any cache shared with releases; never in `localStorage`.
- Never on the wall display, the Home cards, search, "All" notes, the AI clean-up, sync before encryption, or the "back up everything" file. Excluded by its own store, not by a flag.
- Never sent to the server unencrypted; never a key, share or recovery code in any file, log, commit or chat.
- No preview of content in a locked state; no auto-fill of passwords; clipboard copy on tap only.
- Guards to add: a check that `afterlife` store reads never appear in export, sync, AI or wall modules, and that no `console.*` call sits in the After Life modules.

## 5. Rename plan ("If I am gone" to "After Life")
- Change only the display name in `PRESETS`; keep the id `fd-gone` forever. `folders()` always reads preset names from code and ignores stored folders with preset ids, so no data migration is needed and every note stays where it is.
- Update `scripts/test_folders.js` (it checks "Comedy,If I am gone") and the hint text in `site/js/widgets/notes.js`.
- Run `python3 scripts/build-manifest.py`. The update follows the normal path: no reload while a note has unsaved text.
- An old copy of the app still shows the old name for the same notes; nothing is lost either way.

## 6. Build order (one PR each)

| Id | Model | Done when | Likely files |
|---|---|---|---|
| ZP-AL1 | Sonnet medium | Folder shows "After Life", every old note still in it, at 375 px and desktop; tests green | `js/lib/note-doc.js`, `js/widgets/notes.js`, `scripts/test_folders.js`, `asset-manifest.json` |
| ZP-AL2 | Opus high | After Life notes live only in a new encrypted store; plain copies gone after a verified copy; locks after 30 s hidden; plain export removed | new `js/lib/afterlife-store.js`, `js/lib/note-doc.js`, `js/widgets/notes.js`, `scripts/test_afterlife_store.js`, browser test |
| ZP-AL3 | Sonnet medium | After Life screen with the section list, "Last checked" dates and "What is missing" | new `js/screens/afterlife.js`, `css/afterlife.css`, `js/app.js` route |
| ZP-AL4 | Sonnet medium | Section templates as data: the owner's five plus the suggested ones the owner keeps | `js/lib/afterlife-sections.js` (data), tests |
| ZP-AL5 | Sonnet medium | One folder per child; letters with an "open on" date label | `js/screens/afterlife.js`, tests |
| ZP-AL6 | Opus high | Recovery kit page to print; locked export and import with the recovery code; restore on a second phone | `js/lib/afterlife-kit.js`, `afterlife-store.js`, format doc `docs/after-life-format.md` |
| ZP-AL7 | Sonnet medium | Passwords card: password manager pointer, emergency access check box and date | `afterlife-sections.js`, screen |
| ZP-AL8 | Opus high | Face ID unlock via passkey PRF proven on the owner's iPhone; passcode fallback | `afterlife-store.js`, unlock module from the ZimplyTax design |
| ZP-AL9 | Opus high | Opt-in encrypted copy on our server; server test shows it stores only ciphertext | `functions/api/afterlife.js`, `afterlife-store.js` |
| ZP-AL10 | Opus high | Handover: recipient's share, request, wait, Deny, release; two-phone test incl. Deny | `functions/api/afterlife-handover.js`, `afterlife-store.js` (needs slices 16 and 18) |
| ZP-AL11 | Sonnet medium | Read-only view for the trusted person after release with the first 48 hours checklist and print | `js/screens/afterlife-read.js` |
| ZP-AL12 | Sonnet medium | Yearly review reminder inside the app (no notification text with content) | `afterlife-sections.js`, screen |
| ZP-AL13 | Sonnet medium | Guards from 4.8 in `scripts/check.py` and CI | `scripts/check.py` |
| ZP-AL14 | Opus check, then Sonnet | Encrypted photo of a signed page (will copy, children's photos); size limit | `afterlife-store.js` |

AL1 needs nothing. AL2 should come before any new section so no new sensitive field ever lands in plain text.
AL10 waits for the sharing slices 16 and 18 and the owner's Q1 and Q2 answers.

## 7. Legal points for the owner's end consultation (questions only)
Each is a "legal point: owner decides, not reviewed by a lawyer". No answers are given here.
1. Does a will typed or photographed in an app count as a will, or only the signed paper?
2. Can a copy kept here cause confusion with the signed will, and how should it be labelled?
3. Is it allowed to hand passwords or account access to another person after death, under each provider's terms and local law?
4. Does reading the owner's email or accounts after death need a court order or a provider process?
5. Do medical wishes written here have any force, or only a signed advance directive or health care proxy?
6. Does an organ donation wish written here have any force, or only the official register?
7. Guardianship wishes for the children: what counts, and where must it be written?
8. Folders about each child: any rule on keeping data about children, and on giving it to them later?
9. Letters to children on set dates: any rule if a relative or a guardian holds them?
10. Keepsakes wish list: what happens if it differs from the will?
11. A timed release that may open while the owner is alive (for example in hospital): any risk to consider?
12. Funeral wishes: are they binding on the family?
13. Debts listed here: does listing them affect anything for the family?

## 8. Ideas list (none is lost; copied to `docs/IDEAS.md`)
AL-I1 to AL-I23 are the sections in 3.2; AL-I24 "What is missing" view; AL-I25 "Last checked" dates; AL-I26
per-section "Who sees this after"; AL-I27 recovery kit; AL-I28 timed release with Deny; AL-I29 encrypted server
copy; AL-I30 open tool for the export format; AL-I31 Face ID unlock; AL-I32 trusted person's read view with first 48 hours.

## 9. Open questions for the owner (also on the owner desk, 2026-12-08)
- AL-Q1. How does the trusted person get in afterwards? 1. They ask in the app, a wait starts, you can say no; plus a printed kit kept safe. (Recommended) 2. Printed kit only. 3. You decide.
- AL-Q2. How long is the wait before access opens? 1. 30 days. (Recommended) 2. 7 days. 3. 90 days. 4. You decide.
- AL-Q3. Where do passwords live? 1. In your password manager, with its own emergency access; After Life says where. (Recommended) 2. In After Life itself. 3. You decide.
- AL-Q4. How do you open After Life? 1. Passcode now, Face ID once it is proven on your iPhone. (Recommended) 2. Passcode only. 3. You decide.
- AL-Q5. Keep a locked copy on our server in case the phone is lost? 1. Yes, locked so the server cannot read it. (Recommended) 2. No, only a locked file I save. 3. You decide.
- AL-Q6. Who keeps the printed kit? 1. In the safe with the will. (Recommended) 2. With the lawyer. 3. You decide.
- AL-Q7. Letters and per-person folders: when do they get them? 1. Through the trusted person, after the legal contacts answer. (Recommended) 2. Ask Omer Hanegbi or Omri Siri first, build nothing for children yet. 3. You decide.
- AL-Q8. Where do we start? 1. The rename now (ZP-AL1), then locking the folder (ZP-AL2). (Recommended) 2. Wait until all answers are in. 3. You decide.
