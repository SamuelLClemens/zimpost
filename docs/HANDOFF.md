# Handoff: 2026-12-05 (notes folders)

## Shipped
- Notes folders: chips All, Notes, Comedy, If I am gone, plus own folders; new folder, move a note from the
  editor, remove a folder (its notes go back to Notes), export of the open folder | PR 91 | `25874fa`
- "If I am gone" is left out of All and the All export; shown and exported only from inside it. No legal text.
- Additive data: `doc.folders` and `note.folder`, schema stays 1; an old copy keeps every note.
- Earlier today: stock name search (PR 89), audit widget fixes (PR 86), COOP and CORP (PR 88).

## Verified
- Headless Chrome over CDP, 375 and 1440 px (17 of 17 at each): create folder, note starts in the open
  folder, move to Comedy, record a clip (stubbed microphone stream; headless has no real one), reload keeps
  clip and folders; private note hidden in All; remove folder keeps notes; no overflow; targets 44 px; no
  console errors. `python3 scripts/check.py`: 10 of 10; `scripts/test_folders.js` 15 checks.
- Live `https://zimpost.com/` version `5472be0e11` equals `main`.

## Not done / known issues
- Real microphone, iPhone Home Screen and on-screen keyboard not measured.
- Live Finnhub symbol lookup not checked (needs the owner's app key on the phone).
- Not started: AI clean-up (needs owner decision 2 and an `AI` binding), news country map (no plan entry or
  design yet), the funeral plan wording (Omer Hanegbi or Omri Siri). Slice 16 and crypto reviews are Opus work.
- PLAN "open slices" 9b to 10b are partly built (news PRs 65, 66; `test_news_group.js` exists): check each
  against its done criterion before building more.
- `feat/e4-tools` (commit `1cdb7ad`, Tools card) is NOT on `main` and has no PR; it is another session's
  work, left alone. Other local branches hold no unique work (squash-merged or at `main`); nothing deleted.
- Weekly plan limit about 97% used on 2026-12-05 (resets 2026-12-07 15:00 UTC).

## Open decisions (need the owner)
1. On the phone: type a company name in Stocks and say whether matches appear; open Notes and try the folders.
2. AI clean-up: which AI provider (Workers AI is already chosen for translation).
3. For Omer Hanegbi or Omri Siri: what a will or funeral plan must contain; keeping such data in an app.
4. Carried over: Cloudflare Web Analytics off, APP_KEY news check, Google OAuth client, the legal list in
   `docs/news-design.md` section 11, the private layers PIN review, `www` DNS record, sharing gates.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Check PLAN slices 9b to 10b against their done criteria (many are
> built), then build what is missing and unblocked. AI clean-up only after the owner picks the provider.
