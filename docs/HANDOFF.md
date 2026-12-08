# Handoff: 2026-12-08 (ZP-NEWS rich news design)

## Shipped
- Design and docs only, no code: `docs/news-design.md` part 14 (rich news). Leaders (BBC, CNN, NPR,
  Ground News, AllSides, Google News, Kagi), the nine wishes with free sources, terms and fallbacks, the
  slant and count method, privacy and security (threats T20 to T28), legal items 16 to 22, screens at
  375 px and desktop, slices ZP-N1 to ZP-N11, choices in 14.8.
- `docs/IDEAS.md`: owner decisions L1 to L4 of 2026-12-08 (not reviewed by a lawyer), ZP-WXPROXY proposed.
- `docs/PLAN.md`: the 9e, 9f, 10, 10b and 10c entries became the ZP-N table (old text in design 14.10);
  widget 4 uses a self-drawn map, no tiles. `docs/SUBSESSIONS.md` rows point to the new ids.
- Superseded in the design: 5.3 tiles, T9, T13, legal item 6.

## Verified
- Every quoted term was read on the provider's page by a research agent on 2026-12-08 (page reads
  checked in the agent logs); unread terms say UNCONFIRMED. Leader facts are ESTIMATED unless three
  independent sources agree (only Google News Full Coverage does). No em dashes; `python3 scripts/check.py` green.
- Nothing renders, so there is no 375 px screen check for this slice.

## Still open from ZP-P3 (secret store, PR 99)
- `myday.store.damaged` (kept when the store cannot be parsed) may still hold old plain values.
- P2 (back up everything) must not read the `keys` store.
- No IndexedDB (some private modes): the key lives in memory only, with the "Not saved" bar.
- A rollback to an older build would not see the moved key; it would need to be typed again.
- Not yet checked on the owner's iPhone Home Screen.

## Open decisions (need the owner)
1. On the phone: Stocks (app key, Finnhub secret), calendars, notes folders, quiz walk-through; confirm the
   P4 update path and that the saved key and calendars survive the P3 update on the iPhone.
2. `www.zimpost.com` DNS and redirect (desk E9); Cloudflare Web Analytics off; Google OAuth client.
3. For Omer Hanegbi or Omri Siri: the legal list in `docs/news-design.md` sections 11 and 14.5, child
   accounts, sharing gates.
4. Rich news choices N-1 to N-5 (design 14.8, owner desk 2026-12-08). ZP-WXPROXY yes or no.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/MyDay.
> Read CLAUDE.md and docs/HANDOFF.md. Take the next open audit slice (P2 back up everything; it must not read
> the `keys` secret store); check its done criterion in docs/PLAN.md first. Rich news starts with ZP-N1
> (design `docs/news-design.md` 14.7); it needs none of the owner's choices.
