# Competitor research, round 2

Date: 2026-12-04. Research only. No repository was edited.

Method note. The fetch tool often returned a lossy summary, not the full page. Many review claims below come from search summaries of the listed review pages. Where a page could not be read in full, the claim is marked ESTIMATED or "not verified". ESTIMATED means fewer than three independent sources support it.

## 1. Ten-line version

1. We covered 19 products in four groups: hubs, start pages, family organisers, calendars.
2. The most praised idea across all groups is one place that merges calendar, tasks and lists in one daily view (Twos, Any.do, TickTick, Morgen, Cozi).
3. The most hated thing is paywalls on basics (calendar view, refresh rate, ad-free, family plan). Your no-ads, no-account plan is a real selling point.
4. Slow or heavy mobile apps and weak offline mode are the top complaints about Notion. Device-first storage fixes this by design.
5. Tapping a unit to switch it exists. Windy lets you click the wind unit on its colour scale and cycles five units. Not found for temperature (not verified).
6. Calendar layers: Fantastical "Calendar Sets" are the best model. Users also complain that Google Calendar toggling is cumbersome.
7. Calendar sharing: TimeTree shares by link or QR code scanned with the normal camera. No app was found that bundles a chosen subset under one new name.
8. Apple's swirling pairing animation is proprietary and not readable by a normal camera app. A round, branded QR code that a normal camera reads is possible with the MIT library qr-code-styling.
9. Apple Notes has no web API. A PWA can share text out to Notes via the Web Share API, but cannot receive shares (Web Share Target is not in Safari). Shortcuts can bridge manually.
10. 20 products were more than enough for most questions. Two gaps deserve a further look: real user reviews of Apple Calendar and Google Calendar layers on phones, and the QR sharing apps.

## 2. Products table

Praise and complaint claims come from the linked review pages or review-site summaries. Prices are as stated by those sources, and sources sometimes disagree. Check before quoting.

| # | Product | Group | What it is | Price (as sourced) | Praised | Complaints | Sources |
|---|---|---|---|---|---|---|---|
| 1 | Notion | Hub | Page and database workspace, used as a personal dashboard | Not verified | Link pages and templates; one dashboard for daily and long-term work | Heavy and rough on mobile; weak offline; learning curve | [Capterra](https://www.capterra.com/p/186596/Notion/reviews?page=2), [ClickUp review](https://clickup.com/learn/topic/productivity/tools/notion/) |
| 2 | Anytype | Hub | Local-first, end-to-end encrypted notes and objects app | Not verified | Offline and local-first; end-to-end encryption; sync that works device to device | Learning curve; bugs; weaker mobile; missing reminders and templates | [Product Hunt](https://www.producthunt.com/products/anytype/reviews), [Business Dive](https://thebusinessdive.com/anytype-review) |
| 3 | Twos | Hub | Notes, lists, tasks and calendar in one app | Not verified | Fast and well designed; notes become tasks; calendar and tasks in one view; plain-text export | Slow when editing long lists; learning curve | [Product Hunt](https://www.producthunt.com/products/twos/reviews) |
| 4 | TickTick | Hub | To-do app with native calendar, habits, widgets | About $35.99 a year | Calendar with tasks and events; day, week, month views; widgets; time blocking | Calendar view is paid; sync delays with external calendars; slow support | [TechRadar](https://www.techradar.com/reviews/ticktick), [TechRepublic](https://www.techrepublic.com/article/ticktick-review/), [Capterra](https://www.capterra.com/p/170641/TickTick/reviews/) |
| 5 | Any.do | Hub | Daily planner: tasks, reminders, calendar | Premium; figures conflict | One daily view of tasks, reminders and events; fast, sleek; task sharing | Free tier limited; calendar layout hard to read; support only by form | [Capterra](https://www.capterra.com/p/173614/Any-do/reviews/), [TechRadar](https://www.techradar.com/reviews/anydo), [TechRepublic](https://www.techrepublic.com/article/any-do-review/) |
| 6 | Momentum | Start page | Browser new-tab dashboard with focus, to-dos, photos | Free plus paid Plus | Calm start; daily focus and to-dos; works with no account | Little customising without Plus; tasks hard to edit | [Firefox add-on reviews](https://addons.mozilla.org/en-US/firefox/addon/momentumdash/reviews/2137344), [Product Hunt](https://www.producthunt.com/p/momentum-3/momentum?page=3) |
| 7 | start.me | Start page | Customisable start page of widgets and bookmarks | Not verified | Bookmark organising; reliable; clock, weather, calculator widgets | Equal-width columns only; some widgets basic; no Safari extension | [G2](https://www.g2.com/products/start-me/reviews), [Capterra](https://www.capterra.com/p/146612/start-me/) |
| 8 | Homarr (with Homepage, Dashy) | Start page | Self-hosted dashboard with drag-and-drop editor | Free, open source | Visual drag-and-drop editor; live status widgets | Setup needs a server; Dashy needs YAML files | [Comparison](https://selfhosting.sh/best/dashboards/), [Homarr review](https://makerstack.co/reviews/homarr-review/) |
| 9 | DAKboard | Start page | Wall display for calendar, photos, widgets | Subscription; per-slide pricing | Templates; calendar layouts; remote management; drag-and-drop | Subscription needed for normal refresh; per-slide cost; video is poor | [Capterra](https://www.capterra.com/p/191381/DAKboard/reviews/) |
| 10 | MagicMirror | Start page | Open-source modular mirror and wall dashboard | Free, open source | Highly customisable; many community modules | Needs technical setup; API keys per module | [Docs](https://docs.magicmirror.builders/modules/introduction.html), [Best of Web](https://best-of-web.builder.io/library/MagicMirrorOrg/MagicMirror) (summary only, thin) |
| 11 | Cozi | Family | Family calendar, lists, meals | Free with ads; Gold about $39 a year (sources conflict) | Easy and attractive; calendar, lists, meals in one account; each member has a colour | Ads in free tier; one-way sync with Google, Outlook, Apple; no phone support | [PCWorld](https://www.pcworld.com/article/460077/online_tool_cozi_keeps_your_family_organized.html), [Develop Good Habits](https://www.developgoodhabits.com/cozi-review/), [Cozi help](https://www.cozi.com/?p=38551) |
| 12 | TimeTree | Family | Shared calendar for family and groups | Free; premium exists | Easy setup; live updates; several groups; link or QR invite | Slow; widget broken; sync with other calendars fails; no shared premium | [Capterra](https://www.capterra.com/p/246790/TimeTree/reviews/), [TimeTree help](https://support.timetreeapp.com/hc/en-us/articles/900006199983) |
| 13 | Skylight Calendar | Family | Wall touchscreen family calendar | Device plus optional Plus $39 to $79 a year (sources conflict) | Syncs many calendars; easy; reliable; chore and meal features | Subscription; hardware cost; limited scope | [SlashGear](https://www.slashgear.com/1806004/skylight-digital-calendar-tested-pros-cons), [Reviewed](https://reviewed.com/parenting/content/skylight-calendar-review-perfect-busy-families) |
| 14 | Fantastical | Calendar | Premium calendar app for Apple devices | About $4.75 a month annual (sources conflict) | Calendar Sets; time zones; one subscription for all devices | Price rises; many features paid; some reliability complaints | [Capterra](https://www.capterra.com/p/210207/Fantastical/reviews/), [Flexibits help](https://flexibits.com/fantastical/help/calendar-set) |
| 15 | Google Calendar | Calendar | The default shared calendar | Free | Reliable; syncs everywhere; reminders; per-calendar sharing | Switching views and toggling calendars cumbersome; offline reminders fail; few advanced features | [Capterra](https://www.capterra.com/p/213340/Google-Calendar/reviews/), [Google help](https://support.google.com/calendar/answer/37082) |
| 16 | Proton Calendar | Calendar | End-to-end encrypted calendar | Free plan with 3 calendars | Encrypted event data; works inside Proton | Shared calendars limited; no CalDAV; link sharing paid; support criticised | [Techlore](https://techlore.tech/proton-privacy-a-review-to-determine-its-full-potential/), [Mailfence](https://blog.mailfence.com/proton-calendar-support-caldav/), [Proton](https://proton.me/blog/protoncalendar-security-model) |
| 17 | Morgen | Calendar | Calendar and tasks merged across Google, Outlook, iCloud | Sources conflict ($15 to $30 a month) | Clean; tasks and events in one view; many integrations | Price; AI planner rough; occasional sync issues | [Business Dive](https://thebusinessdive.com/morgen-review), [Saner](https://blog.saner.ai/morgen-reviews) |
| 18 | Amie | Calendar | Calendar and to-do app, now leaning to AI notes | Not verified | Beautiful design; calendar and tasks together | No free plan; no Android; slow development after pivot | [ClickUp review](https://clickup.com/blog/amie-calendar-review/), [Carly](https://www.usecarly.com/blog/what-happened-to-amie/) (vendor-adjacent) |
| 19 | Outlook | Calendar | Microsoft mail and calendar | Not verified | Sharing events and whole calendars is easy | Notification delays; mobile lacks some admin tools; old reports of no shared Exchange calendars | [TechRadar](https://www.techradar.com/reviews/outlook-calendar), [ITPro](https://www.itpro.com/mobile/24008/microsoft-outlook-for-ios-review) |

Apple Calendar is used inside the question sections but was not given a row. Its user reviews were not gathered.

Source quality warning. Many pages are affiliate or vendor-adjacent (ClickUp, Carly, Cloudwards, TechRepublic). Reddit threads were not reached by the search tool, so Reddit evidence is largely missing. Every row is therefore ESTIMATED unless noted.

## 3. The six questions

### Q1. Tap a unit to switch it

Finding. One clear example: Windy.

- Windy: the colour scale sits in the bottom-right corner. Clicking the unit label there changes the wind unit. Forum posts say "you can change the units by clicking them". Options: kt, bft, m/s, km/h, mph. So it cycles through five units, not two. ESTIMATED. Sources: [Windy forum, legend and units](https://community.windy.com/topic/14871/wind-color-scale), [Windy developer metrics](https://api.windy.com/map-forecast/tutorials/metrics), [Windy forum search page](https://community.windy.com/tags/units).
- Scope: the choice is saved to the Windy account when logged in and applies on all devices (same sources). A forum answer says the widgets sync from Settings, but one user saw the home screen widget stay in Celsius until refreshed ([thread](https://community.windy.com/topic/7884/changing-scale-c-to-f-on-mobile-devices)).
- Limits: in the Windy mobile app, several layers (rain, pressure, cloud base, sea temperature, currents) cannot be switched in place. The user must use the desktop ([thread](https://community.windy.com/post/60424)).
- Temperature: one search summary said only wind units switch by tap and temperature needs Settings. I could not read a primary page for that. Not verified.
- Apple Weather: units are changed in a menu (list icon, then Units), not by tapping the number ([MacRumors](https://www.macrumors.com/how-to/switch-measurement-units-weather-app/)). One search summary mentions a per-metric option at the bottom of the detailed forecast. Not verified.
- Thermometer++ lists a one-tap switch between Celsius and Fahrenheit as a feature ([App Store listing](https://apps.apple.com/app/id704237014)). Vendor claim only.
- Google Search weather card (mobile web): the overflow menu switches Fahrenheit and Celsius ([9to5Google](https://9to5google.com/2022/12/20/google-search-weather-redesign-mobile/)). That is a menu, not a tap on the unit.
- Fitness apps and converters: I did not find or verify any. Not verified.

Use for us: a tap on the unit label, cycling through the real set (for example km/h, mph, m/s, kt), saved once and applied everywhere. Windy's behaviour is the model. Note that Windy's in-place switch is account-wide, so "only in that spot" behaviour was not seen.

### Q2. Calendar layers

- Fantastical Calendar Sets: a set is a saved list of checked calendars. Switching the set shows or hides many calendars at once. Sets can switch automatically by time of day or by arriving at or leaving a place. They sync with the Flexibits subscription. Sources: [Flexibits help](https://flexibits.com/fantastical/help/calendar-set), [Flexibits blog](https://flexibits.com/blog/2021/09/user-stories-calendar-sets-keep-home-and-work-as-separate-as-you-want-them-to-be/), [App Store](https://apps.apple.com/us/app/fantastical-calendar/id718043190). One App Store reviewer asked for a quicker toggle button in the main interface (search summary, ESTIMATED). Users praise sets and time zones ([Capterra](https://www.capterra.com/p/210207/Fantastical/reviews/)).
- Google Calendar: calendars are a checkbox list per account. A hidden calendar still syncs. Sources: [Brown IT guide](https://ithelp.brown.edu/kb/articles/pdf/display-multiple-google-calendars-on-an-iphone-or-ipad), [Capterra](https://www.capterra.com/p/213340/Google-Calendar/reviews/) where a reviewer calls toggling cumbersome. How holiday, birthday and subscribed calendars are grouped on the phone: not verified.
- Apple Calendar: a Calendars button at the bottom of the screen lists calendars ([Apple guide](https://support.apple.com/guide/iphone/share-icloud-calendars-iph7613c4fb/16.0)). Grouping details: not verified.
- Outlook: shared calendars sit in calendar groups. A shared calendar can no longer be added twice through different groups ([Microsoft](https://support.microsoft.com/en-US/Outlook/calendar-sharing-in-microsoft-365)). Group placement is a local setting (ESTIMATED).
- Chips versus checkboxes: no source compared them. Not verified.

### Q3. Month to day

- Apple Calendar (iOS 18 and later): the month view shows the agenda for the selected day at the bottom, so month and day are visible together. Options: Compact, Stacked, Details, List ([Take Control, O'Reilly](https://www.oreilly.com/library/view/take-control-of/9781990783555/text/ch016.xhtml); [MacRumors](https://www.macrumors.com/2024/06/18/ios-18-whats-new-in-the-calendar-app/)). This is a split month plus day list. ESTIMATED. iOS 26 iPhone behaviour: not verified.
- Google Calendar Android: tap a date to find that day's events ([Google help](https://support.google.com/calendar/answer/6110849)). A layout places the month above the schedule or day view. A user review says the iOS app lost the choice of opening Day or Schedule from the month (search summary, ESTIMATED, not verified against Google notes).
- Fantastical iPhone: pulling down the DayTicker reveals the calendar. Older reviews mention a popup when tapping a date ([Flexibits help](https://www.flexibits.com/fantastical-ios/help/calendar-views), [MacStories](https://www.macstories.net/reviews/fantastical-for-iphone-review/)). Current behaviour: not verified.
- Zoom-in-place animation or half-hour day grids: no app was verified. Not verified.
- User likes: none gathered for this specific behaviour. Not verified.

### Q4. Calendar sharing

- TimeTree: invite link valid 7 days, or a QR code scanned with the normal phone camera. The receiver taps "Join this calendar", then picks a profile ([TimeTree help](https://support.timetreeapp.com/hc/en-us/articles/900006199983)). Users like the easy setup and live updates; they complain about slowness, widget bugs and sync failures with other calendars ([Capterra](https://www.capterra.com/p/246790/TimeTree/reviews/)). The calendar is a separate shared calendar the user belongs to.
- Cozi: members are added by name and email. Each signs in with their own email and one shared account password. Everyone with an email has full view, add, edit and delete rights. Up to 12 members, each with a colour. A non-member can only get a copy of a list by email or share, not live access ([Cozi help](https://www.cozi.com/?p=38551), [Cozi FAQ](https://cozi.com/faq)). Complaint: sync with other calendars is one-way ([review summary](https://www.developgoodhabits.com/cozi-review/)).
- Google Calendar: sharing is per calendar, to people or groups. Permissions: see free/busy only, see details, make changes, make changes and manage sharing. The receiver clicks a link in an email to add it ([Google help](https://support.google.com/calendar/answer/37082), [developer docs](https://developers.google.com/calendar/concepts/sharing)). Where it appears in the receiver's list: not verified.
- Apple Calendar: a public calendar has a Share Link. Viewers need no iCloud account and it is read-only ([Apple guide](https://support.apple.com/guide/iphone/share-icloud-calendars-iph7613c4fb/16.0)). A forum thread reports the link missing on one iPhone ([Apple Community](https://discussions.apple.com/thread/254876250)).
- Outlook: view, edit or delegate permissions ([Microsoft Learn](https://learn.microsoft.com/graph/outlook-share-or-delegate-calendar)).
- Proton: shared calendars cannot be edited by the receiver on mobile; external link sharing only on paid plans (search summary of [Techlore](https://techlore.tech/proton-privacy-a-review-to-determine-its-full-potential/), ESTIMATED).
- Choose a subset of calendars and bundle them under one new name for sharing: no app found. Fantastical sets are a private view, not a shared bundle. Not verified that none exists.
- QR for lists: several small shopping-list apps share by QR code or link, for example Kniot, PearList, Josh Approved, LiveLists ([App Store: Kniot](https://apps.apple.com/app/id6759844489), [PearList](https://alternativeto.net/software/pearlist/about/), [Josh Approved](https://apps.apple.com/us/app/id6779417031), [LiveLists](https://apps.apple.com/nl/app/livelists/id1263650343?l=en)). Vendor claims only. TimeTree is the one calendar app with a camera-readable QR.

### Q5. Animated circular pairing code

- What it is: the swirling, cloud-like particle animation shown on an Apple Watch while pairing. Apple's security guide says pairing uses a secret encoded in an animated pattern shown by the watch, captured by the iPhone camera, with a six-digit PIN as fallback ([Apple platform security guide](https://support.apple.com/en-ca/guide/security-pdf/secc7d85209d/web)). I could not open that PDF. This comes from the search summary. ESTIMATED.
- Name: Apple gives no public name. Press calls it a "particle cloud" and links it to Apple patents US 9,022,291 and 9,022,292 on "invisible optical labels" ([AppleInsider](https://appleinsider.com/articles/15/05/05/apple-watch-particle-cloud-pairing-method-likely-revealed-in-new-patent), fetch blocked, search summary only). The patent link is a press inference, not confirmed.
- Proprietary: yes in practice. There is no public specification. Which app reads it was not verified.
- Normal camera: the iPhone Camera app reads standard QR codes. Apple's own circular code for App Clips is another proprietary format and artwork cannot be altered ([Apple App Clip Codes page](https://developer.apple.com/documentation/appclip/creating-app-clip-codes), page body not read, summary only, not verified). A normal camera app cannot be assumed to read the Watch animation. Not verified.
- Standard QR made to look round or branded: the QR standard is ISO/IEC 18004. Error correction levels L 7%, M 15%, Q 25%, H 30%. Denso Wave waived its patent rights for standard QR codes ([QRcode.com](https://www.qrcode.com/en/about/standards.html)).
- qr-code-styling: MIT licence. Dot styles rounded, dots, classy, extra-rounded. Corner styles. Logo in the centre. Error correction option. A `shape: circle` option adds dots to make a round outline. Works from a plain script tag, so it suits a no-build PWA ([GitHub README](https://github.com/kozakdenys/qr-code-styling)). Any styled code must be tested with real phones. Use a high error correction level when adding a logo.
- Animation around a static code: keep the code static and animate only the decoration around it. This is a design approach I propose. No source tested it. Not verified.
- Animated multi-frame QR: BC-UR (Uniform Resources) from Blockchain Commons uses fountain codes so a receiver can start at any frame and recover missed frames. It is for data too big for one QR, for example crypto wallet transactions ([Blockchain Commons](https://developer.blockchaincommons.com/animated-qrs/)). A static QR holds up to 2,953 bytes in theory, less in practice. We would need it only for large payloads, such as moving a full encrypted backup between phones. A pairing key is small and does not need it.
- Legal: whether copying Apple's look is acceptable is a question for a lawyer. Contact Omer Hanegbi or Omri Siri.

### Q6. Web app notes and the phone's notes app

(a) Apple Notes API for websites: none found. Apple developer forum answers say there is no public API. AppleScript works on macOS only. Shortcuts offers no deeper hook ([Apple Developer Forums](https://developer.apple.com/forums/thread/813810), [another thread](https://developer.apple.com/forums/thread/775692)). Search summary of those threads. A PWA cannot read or write Apple Notes.

(b) Web Share and Web Share Target:
- Web Share (share OUT): supported in iOS Safari since 12.2, per [caniuse data](https://raw.githubusercontent.com/Fyrd/caniuse/main/features-json/web-share.json). MDN says it needs HTTPS and a tap or click, and is not Baseline ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)). A WebKit bug comment from 2026-03-29 says a PWA "can share content out" ([WebKit bug 194593](https://bugs.webkit.org/show_bug.cgi?id=194593)). Behaviour in an installed Home Screen app specifically: not verified from a primary page. Notes appears as a target in the share sheet, which is general iOS behaviour. Not verified for text from a PWA.
- Web Share Target (receive IN): not supported. WebKit bug 194593 is NEW, unassigned, filed 2019-02-13, last modified 2026-05-23. No WebKit reply. MDN lists it as limited and experimental ([MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target)). The MDN browser table did not render, so the bug page is the evidence.

(c) Shortcuts:
- Create Note, Append to Note, Find Notes and Show Note exist and work in the background. They handle plain text only, no formatting or attachments ([MacRumors](https://www.macrumors.com/2019/03/26/apple-shortcuts-notes-actions), [MacStories](https://www.macstories.net/stories/shortcuts-rewind-working-with-apple-notes-part-1/)). Reported bugs: Append with a Find Notes result failed in iOS 16 ([forum](https://developer.apple.com/forums/thread/715821)); "cannot communicate with helper application" on Find Notes ([forum](https://discussions-jp-prz.apple.com/thread/255484861)). Current status: not verified.
- Get Contents of URL sends GET, POST, PUT, PATCH, DELETE, with JSON, form or file body ([Apple Shortcuts guide](https://support.apple.com/guide/shortcuts/get-contents-of-url-apd58d46713f/ios)). So a Shortcut can post note text to a web address.
- Open URL and URL schemes exist ([Apple guide](https://support.apple.com/guide/shortcuts/intro-to-url-schemes-apd621a1ad7a/ios)); the Open URLs page itself could not be read. A Shortcut can also be run from a link. So a manual or automated bridge is possible, but the user must install and run the Shortcut. No unattended background trigger from a website exists.

(d) Markdown in iOS 26: Apple's support page confirms import: "In macOS Tahoe 26, iOS 26, iPadOS 26 and later, Notes can convert Markdown syntax into rich text". On iPhone, import goes through the Files app share sheet ([Apple support](https://support.apple.com/en-au/102223)). Apple's page does not describe export. MacRumors says the exported file keeps structure and formatting as standard Markdown ([MacRumors](https://www.macrumors.com/how-to/ios-import-export-markdown-apple-notes/), written in the iOS 26 beta). Export contents (images, tables, attachments, checklists): not verified. One reader comment says checklists did not import correctly (unverified).

(e) Google Keep API: for enterprise administrators and Google Workspace domains. Auth uses domain-wide delegation or an admin-approved OAuth client ([Google guide](https://developers.google.com/workspace/keep/api/guides), [Workspace Updates 2021](https://workspaceupdates.googleblog.com/2021/05/keep-audit-logs-and-api.html)). A 2021 post says the features are not available for personal Google accounts. Whether a personal account can use it now: not stated on the page read. Treat as not available to a personal-account family app.

(f) Samsung Notes: exports PDF, Word, PowerPoint, image, text and its own .sdocx file ([Samsung support](https://www.samsung.com/us/support/answer/ANS10002404/), search summary). Obsidian's importer reads .sdocx with gaps ([Obsidian](https://obsidian.md/help/import/samsung-notes)). A Samsung developer forum thread says other exports flatten vector data ([forum](https://forum.developer.samsung.com/t/converting-samsung-notes-or-s-note-files-into-other-formats/17286)). A public developer API: none found. Not verified that none exists.

Plain statement. Possible: share text out from the PWA; user imports Markdown into Notes by hand; a Shortcut bridge the user installs. Not possible: reading or writing Apple Notes from a website; receiving a share into the PWA on iPhone; a Keep link for personal accounts.

## 4. Collapsible everything

Evidence is thin. The searches returned no user commentary on this feature.

- Notion: toggle blocks and toggle headings fold content. Not verified from user reviews. Reviewers do say mobile is cluttered and complex ([Capterra](https://www.capterra.com/p/186596/Notion/reviews?page=2)).
- TickTick, Any.do: folding of lists and sections is expected but no review evidence found. Not verified.
- iOS Settings style groups: Apple pattern. No user data gathered.
- Take-away: the cluttered-mobile complaint supports folding as a tool, but there is no evidence either way on how users rate it.

## 5. Top 20 features to take (ranked)

Fit means a no-build PWA with device-first storage can copy it. Cost or risk is my judgement.

| Rank | Feature | Plain words | Who has it | Fit | Cost or risk |
|---|---|---|---|---|---|
| 1 | One daily view merging events and tasks | Events and to-dos in one list for today | Twos, Any.do, TickTick, Morgen | High | Low: local data |
| 2 | Calendar sets (saved layer groups) | Save a combination of visible calendars and switch with one tap | Fantastical | High | Low for manual sets; location and time triggers are Low fit in a PWA |
| 3 | Per-person colour | Each family member has a colour | Cozi, TimeTree | High | Low |
| 4 | Works fully offline, no account | Everything on the device | Anytype, Momentum (no account) | High | Core design |
| 5 | Tap a unit to cycle it | Tap "km/h" to go to mph, m/s, kt | Windy (wind) | High | Low; decide whether one tap changes all |
| 6 | Month view with day agenda below | Month grid on top, selected day list below | Apple Calendar, Google Calendar Android | High | Low |
| 7 | Join by link or QR | Scan a code to join a shared piece | TimeTree (link and QR) | Medium | Needs a sync server for live use |
| 8 | Move and resize widgets freely | Not equal-width columns | start.me (complaint), Homarr | Medium | Touch drag on iOS needs care |
| 9 | Plain-text or Markdown export | Get your data out | Twos, Apple Notes (iOS 26) | High | Low |
| 10 | Live updates between members | Changes appear for everyone | TimeTree | Low to Medium | Needs encrypted sync backend |
| 11 | Share out to the phone's apps | Share sheet button | Web Share (iOS 12.2+) | High | Low |
| 12 | Round, branded QR code | Pairing code that matches the look | qr-code-styling | High | Test on real phones |
| 13 | Calm start-of-day focus | One daily focus line | Momentum | High | Low |
| 14 | Fast, light feel | No heavy load | Twos, Any.do praised for speed | High | Needs a size budget |
| 15 | Read-only public link | View without account | Apple Calendar | Medium | Needs hosting for the link |
| 16 | Permission levels | Free/busy, view, edit | Google Calendar, Outlook | Medium | Hard with end-to-end encryption |
| 17 | Templates for layouts | Ready-made card layouts | DAKboard, Notion | High | Low |
| 18 | Meal and chore cards | Cozi and Skylight extras | Cozi, Skylight | High | Scope creep |
| 19 | Folding cards and groups | Fold any section | Notion toggles | High | Low; no user evidence |
| 20 | Time zone display | Second time zone on events | Fantastical | Medium | Moderate |

## 6. What users dislike (things to avoid)

- Paywalled basics: calendar view (TickTick), refresh rate (DAKboard), ad-free (Cozi), widgets of any kind. Sources in the table above.
- Price rises without loyalty credit (Fantastical, via [Morgen's pricing article](https://www.morgen.so/blog-posts/fantastical-pricing), secondhand).
- Slow or heavy mobile apps (Notion, TimeTree).
- Broken widgets (TimeTree).
- Weak offline mode (Notion).
- One-way or failing sync with other calendars (Cozi, TimeTree).
- Hard-to-read calendar layouts when many tasks are on one day (Any.do).
- Weak customising unless paid (Momentum).
- Setup that needs a server or config files (Dashy, MagicMirror).
- Support only by form or slow support (Any.do, TickTick, Proton).
- Shared calendars that the receiver cannot edit (Proton mobile).
- Changing a default day view without a choice (Google Calendar iOS, user report, ESTIMATED).
- No shared premium for a whole family (TimeTree).
- A product pivot that leaves the calendar behind (Amie moved toward AI notes, per [Carly](https://www.usecarly.com/blog/what-happened-to-amie/), vendor-adjacent).

## 7. Do we need more than 20?

No. Nineteen products covered the four groups. Praise and complaints repeat across them, which suggests the main themes are found. The weak spots are evidence quality, not product count.

Worth a further look, in this order:
1. Real Reddit and App Store text for Google Calendar, Apple Calendar and TimeTree layers and sharing. The search tool did not reach Reddit.
2. Hands-on testing of the unit tap (Windy) and the Apple month-plus-agenda behaviour on a phone.
3. Small QR-share apps (Kniot, PearList) for how the receiver sees the shared list.

## 8. Not verified

- Which app (Camera or Watch) reads Apple's pairing animation; its encoding; whether the named patents cover it.
- Apple platform security guide text (PDF not opened).
- App Clip Codes page text (not read).
- Whether any app lets you tap a temperature value to switch units.
- Any fitness or converter app with in-place unit tap.
- Whether a unit tap in Windy changes one spot or everything beyond account-wide storage.
- Apple Calendar and Fantastical current iPhone behaviour when tapping a day in month view.
- Half-hour day grid and zoom animations in any app.
- How Google Calendar groups holiday, birthday and subscribed calendars on the phone.
- Where a Google-shared calendar appears in the receiver's list.
- Any app that shares a chosen subset of calendars under one new name.
- Web Share behaviour specifically from an installed Home Screen web app; Notes as a target for it.
- Web Share Target in any iOS beta or release (bug open, last modified 2026-05-23).
- iOS 26 Markdown export contents; Apple's own page on export steps (page body not read).
- Current status of the Shortcuts bugs for Find Notes and Append to Note.
- Open URLs action page in Apple's Shortcuts guide (not read).
- Keep API for personal accounts today.
- Samsung Notes developer API existence.
- Notion toggle, TickTick and Any.do collapse behaviour user feedback.
- Product prices for Notion, Anytype, Twos, Momentum Plus, start.me, Amie, Outlook; Cozi, Skylight, Fantastical, Morgen prices conflict between sources.
- All Reddit sentiment.
- Pricing and review details are from search summaries of aggregator pages; underlying pages were not fully read.
