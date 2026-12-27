# Zimpost redesign canvas and the owner's picks (ZP-REDESIGN-CANVAS, 2026-12-18)

Design only. No app code changed. This doc adds to `docs/redesign-2026-12.md` (direction A,
Dashboard, PR 169) and `docs/DESIGN-MASTER.md` (section 7.2 holds the slice order).

## 1. The canvas
- One clickable design canvas, private to the owner:
  https://claude.ai/artifact/CmpJDC83ZayNSE7Qfz88Nn (version 1797559680-6435).
- Boards: the phone at 375 px (every screen, tap the tabs), the computer at 1440 px (side menu),
  the bar place (one bar at a time), the family iPad control center (1024 x 768, sideways), and
  "Your choice" (three directions for Calendar, News and the bars).
- Screens drawn: Home (Today, Sky line, one box, quick tiles, cards, Edit mode with S/M/L), News,
  Calendar (Schedule, Day, Week, Month), Lists, Search, More and Settings, the welcome quiz, the
  family iPad (guest view, grown-ups PIN pad, jobs with "Who did it?", no counters), tab bar, side menu.
- Example data only: invented names, stories and numbers. No personal value from the owner.
- Checked by running each board's logic in every screen, view and bar state (no errors) and by
  reading the layout sums. Not checked by a screenshot: the canvas page needs the owner's sign-in.

## 2. The owner's picks (2026-12-18, one form)
| Screen | Pick | What it means |
|---|---|---|
| Calendar | A Schedule list | The phone opens on a week strip and the next events, day by day. The computer opens on the week grid with a mini month and the calendar list. Views: Schedule, Day, Week, Month. |
| News | A Big lead, then rows | One big picture story, then rows with a small picture and the headline. Matches RD5 as planned. |
| Bars | A Floating ink card | A dark rounded card 12 px above the tab bar (centred, 600 px wide on a computer), one orange button and a Close button. |

## 3. Rule: one bar place, one bar at a time
- Every bar (the Postmark when a task is done, a failed save, the "Due:" reminder, the update notice,
  "Not saved yet") shows in the same place above the tab bar. Only one shows at a time.
- If two want to show, the higher one wins and the other waits:
  1. Not saved yet (Save), 2. Save failed (Try again), 3. Postmark (Undo), 4. New version (Update),
  5. Due (Open).
- A bar with a button does not leave by itself while it is touched or has focus (Material snackbar
  practice). Timing stays as shipped (Postmark 10 s).
- The welcome quiz shows no bar.

## 4. Today on the canvas is a reference, not a change
ZP-DESIGN2 shipped Today as a timeline on the owner's word (PR 173). That shipped page is the base.
The canvas draws Today as Now, Next and Later tiles only to show where Today sits in the Home frame.
Any change to Today goes through ZP-TODAY-CARDS (`docs/IDEAS.md`), not through this canvas.

## 5. Open: the fifth tab
The canvas keeps today's five tabs (Home, News, Calendar, Lists, More). `docs/redesign-2026-12.md`
proposed Family as the fifth tab, with More folded into Home. The owner has not chosen. Asked on the
owner desk (2026-12-18). Until then, nothing changes.

## 6. What was taken from the leaders
| Leader | Taken | Sources | Status |
|---|---|---|---|
| Google home page | One box as the single main action, room around it | nngroup.com/articles/characteristics-minimalism; designobserver.com/what-we-see-when-we-see-google-design; csmonitor.com 2009-12-03 (fade-in homepage); creativebloq.com negative space | CONFIRMED |
| Microsoft Edge new tab | Quick tiles, cards, picture news, one place to change the layout | howtogeek.com/659869; windowscentral.com (customize new tab page); thewindowsclub.com (change new tab page layout); learn.microsoft.com/deployedge/microsoft-edge-enterprise-ntp | CONFIRMED |
| Material navigation | 3 to 5 tabs on the phone, a side menu on large screens | developer.android.com layout-and-nav-patterns; sap.com Fiori M3 navigation bar and navigation rail | CONFIRMED |
| Material snackbar | One bar at a time, above the tabs, one action | material.io/components/snackbars; m1.material.io snackbars-toasts; sap.com Fiori snackbar | CONFIRMED (exact timing ESTIMATED) |
| Touch size | 48 dp minimum (Zimpost keeps 44 px, family iPad 64 px) | support.google.com/accessibility/android/answer/7101858; developer.android.com accessibility apps | CONFIRMED |
| Google Calendar, phone views | Schedule, Day, 3 Day, Week, Month | support.google.com/calendar/answer/6110849; workspaceupdates.googleblog.com 2015-02; androidauthority.com view button | CONFIRMED |
| Google Calendar, desktop | Mini month, "t" for today, week grid | support.google.com/calendar/answer/37189; it.stonybrook.edu customizing Google Calendar; hc.itc.keio.ac.jp calendar display; blog.google Calendar refresh | CONFIRMED |
| Google Calendar, details | Now line, Today button, round create button, one colour per calendar | workspaceupdates.googleblog.com 2007-06 (current time line); others not confirmed by three sources | ESTIMATED |
| BBC News | One clear lead, then rows | journalism.co.uk; mobilemarketingmagazine.com (BBC homepage); `redesign-2026-12.md` 2.1 | ESTIMATED (site refused automated reading) |
| CNN | Zones that change with the width | digiday.com (CNN redesign); `redesign-2026-12.md` 2.1 | ESTIMATED (site refused automated reading) |

No BBC or CNN pictures are used. Publisher pictures stay off until counsel reviews (the internal legal
contact).

## 7. Slices this adds or changes (order in `DESIGN-MASTER.md` 7.2)
- **ZP-BAR1 One bar place** (new, before RD1). Done when: every bar uses one place above the tab bar
  at 375 and 1440 px, two bars started at once show only the higher one and the other follows when it
  leaves (browser test), the quiz shows none, the look is the floating ink card. Takes in the unpushed
  commit 97a1840 on `fix/zp-due-toast` (toast above the tab bar, hidden under a Postmark) or replaces
  it; that branch stays until this slice merges and the owner approves its deletion.
- **ZP-RD1** keeps its place; its unpushed commit bc02195 on `feat/zp-rd1-pages` holds earlier owner
  choices and stays with it.
- **ZP-RD2** no longer waits for a pick: direction A, with the shipped timeline Today inside it.
- **ZP-RD5** builds News pick A (big lead, then rows).
- **ZP-RD8** (takes in ZP-CAL-WIDE) builds Calendar pick A: Schedule first on the phone, week grid
  with mini month on the computer and iPad.
