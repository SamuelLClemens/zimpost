# Zimpost: competitor sweep (checked 2026-12)

Research only. No code, no product decision. Written for the news and briefing design, so the
news group is the longest. Plan context: `docs/PLAN.md` section 8 (widgets 1 to 9). Rules that
bind every idea here: `CLAUDE.md` (no new data collection, stocks give no advice, AI text is
labelled, legal questions go to Omer Hanegbi or Omri Siri).

## 0. How to read this file

- **Date checked:** every link was looked at in 2026-12 (the sweep ran 2026-12-03).
- **ESTIMATED** means fewer than three independent sources. Almost every row is ESTIMATED,
  because most facts come from one vendor page, one store listing or one search summary. Treat
  every row as "worth testing", not as proof. A row with three sources says so.
- **not verified** means the page could not be read or did not say. It is never filled in from
  memory. The BBC sites blocked the fetch tool and the NPR terms pages timed out (see section 8).
- **Fit** is a judgement about Zimpost: High, Medium or Low. It is not a build decision.
- **Cost or risk** answers: is the data free and keyless, or does it need a server, an AI key,
  a paid plan or a licence?
- Products that no longer exist are marked **SHUT DOWN**.
- Licensing, copyright and terms questions are collected in section 9 as questions only, for
  Omer Hanegbi or Omri Siri. Nothing here answers them.

## 1. The ten-line version (for the owner)

1. The best news apps all do the same few things: label every story with its outlet and time,
   group the same story from many outlets, let you follow topics and places, and let you say
   "less of this".
2. The calmest idea found is **Kagi News**: one briefing a day with a clear end. This matches
   Zimpost's "done for today".
3. The cheapest "more or less like this" is **NewsBlur's**: a thumbs up or down on a source,
   topic word or author. No AI needed. It can live on the phone with no account.
4. The cheapest "place box" next to a story is **Particle's**: a short Wikipedia-based card
   about the person, place or group in the story.
5. Google News needs a Google account for "fewer stories like this". Zimpost can do the same
   on the device with no account.
6. Bias ratings (Ground News) are strong but carry a licensing and fairness risk. Park them.
7. Audio: NPR Up First has a public feed, but its copyright line says "For Personal Use Only".
   Link out, do not rehost, until the legal contacts answer.
8. Read-aloud in the browser works but needs a tap and has few voices on iPhone. Test on the
   real phone first.
9. Budget apps charge for bank connections. A manual log with a currency on every entry is a
   gap in the market, and Zimpost already plans it.
10. Stocks apps show a delayed stamp, colour sparklines and a named data provider. Zimpost can
    copy the look and keep its no-advice rule.

## 2. News aggregators and trusted news apps (the thorough group)

### 2.1 Product cards

Each card: what it is today, then how it handles trust, place, search, personalisation.

**Google News** (exists, free)
- Full Coverage groups related reports, is the same for every user, has timelines, and sorts by
  relevance or date. Source: https://blog.google/products-and-platforms/products/news/new-google-news-ai-meets-human-intelligence/ (2018 post, ESTIMATED).
- Labels such as Local Source, Most Referenced, Opinion and Fact Check were announced in 2017.
  The Fact Check label relied on publisher ClaimReview markup; Google retired ClaimReview rich
  results in Search in June 2025, so the label's current state is not verified.
  Sources: https://blog.google/outreach-initiatives/google-news-initiative/redesigning-google-news-everyone/ and https://developers.google.com/search/blog/2025/06/simplifying-search-results (ESTIMATED).
- Follow topics, places and sources. "Fewer stories like this", "Fewer stories about a topic"
  and "Hide all stories from [source]" need a signed-in Google Account; there is no "more like
  this". Source: https://support.google.com/googlenews/answer/9010862 (ESTIMATED).
- Local news by location; Audio Briefing is Android only. Source: https://support.google.com/googlenews/answer/9005749 (ESTIMATED).
- "Preferred sources" (pick outlets that you want to see more in Top Stories) reached all
  languages worldwide on 2026-04-30; users can pick many outlets and change them at any time.
  Sources (search summaries, not fetched): https://9to5google.com/2026/04/30/google-preferred-sources-global-language-expansion/ and https://www.techlicious.com/blog/google-top-stories-preferred-sources-rolls-out/ (2 sources, ESTIMATED).

**Apple News and Apple News+** (exists)
- Free tier: editor-curated Today feed, the weekday audio briefing Apple News Today, local news
  in "a growing number of cities", personalisation on the device, reading data not shared.
  News+ costs 12.99 USD a month, 500+ titles, narrated audio stories.
  Source: https://www.apple.com/apple-news/ (one vendor page, ESTIMATED).
- Search across channels, topics and stories; follow channels; clear reading history.
  Source: https://support.apple.com/guide/iphone/get-started-with-apple-news-iph5d0d6a0c5/ios (contents page only, ESTIMATED).
- "More or less like this", clustering, source labels, maps: not verified.

**Ground News** (exists, paid tiers)
- Trust method is published: outlet bias is the average of AllSides, Ad Fontes and Media Bias
  Fact Check on a 7-step scale; factuality is the average of Ad Fontes and MBFC; ownership is
  labelled for 2,250+ outlets. Source: https://ground.news/rating-system (ESTIMATED).
- **Blindspot**: a story mostly covered by one side, with a stated rule (for example fewer than
  10 sources on the Left, Right share at least 33 percent, low-factuality share at most 35
  percent). Weekly Blindspot Report. Sources: https://ground.news/rating-system and https://about.ground.news/blindspot (ESTIMATED).
- Articles on one event are merged into one story with bias, factuality, ownership, location
  and a timeline. A visible "covered by N outlets" count: not verified by a page. Search
  summaries say stories show "dozens" of outlets; one third-party count was 20 sources.
  Source: https://ground.news/frequently-asked-questions (ESTIMATED).
- Price conflicts between two of its own pages (8.33 USD a month billed yearly versus 0.99 a
  month or 9.99 a year). Sources: https://ground.news/subscribe and https://about.ground.news/blindspot (CONFLICT, ESTIMATED).
- A third-party critic says it is unclear how stories are grouped and how summaries are made.
  Source: https://scoott-blog.pages.dev/posts/2024/01/ground (one opinion, ESTIMATED).

**SmartNews** (exists, free with ads)
- Local alerts for the user's town (weather, crime, government, traffic), named publishers,
  a political-spectrum slider, one-tap translation, ad-free in-app purchase.
  Sources: https://www.smartnews.com/en/ and https://apps.apple.com/app/579581125 (ESTIMATED).
- Search, audio, "more or less like this": not verified.

**Particle** (exists, free; Particle+ 2.99 USD a month or 29.99 a year)
- Summaries in styles (for example "Explain Like I'm 5", Who/What/When/Where/Why), an
  "Opposite Sides" view with a spectrum chart, questions about a story, follow people, places,
  publishers and journalists, an audio "Play" feed.
  Source: https://apps.apple.com/us/app/particle-news/id6683283775 (ESTIMATED).
- **Entity pages**: basic facts about a person, place or organisation taken from Wikipedia, next
  to related stories. This is the closest thing found to "place context next to a story".
  Links to outlets are prominent; partners named include Reuters, Fortune and AFP.
  Source: https://techcrunch.com/2025/05/06/particle-brings-its-ai-powered-news-reader-to-the-web (ESTIMATED).

**Yahoo News** (exists, free; runs the former Artifact technology)
- Personalised by interests and publishers; block publishers or keywords; opt-in AI "Key
  Takeaways" bullets; regional publishers for local.
  Sources: https://apps.apple.com/app/id304158842 and https://www.yahooinc.com/press/yahoo-news-app-reimagined-with-next-level-personalization-from-artifact (ESTIMATED).
- Audio: "Your Daily Digest", 6 to 8 minutes, weekdays, US, AI plus editorial curation,
  launched 2025-12-09. Source: https://www.yahooinc.com/press/yahoo-news-launches-personalized-ai-powered-audio-feature-your-daily-digest (ESTIMATED).

**Flipboard** (exists, free)
- Magazines, topics, follow curators and fediverse accounts, local content set in the profile,
  a widget, a "10 for Today" newsletter, 11 languages. Source: https://apps.apple.com/us/app/-/id358801284 (ESTIMATED).
- Surf (a reader for the open social web) was reported in Dec 2024; later 2026 dates conflict.
  Source: https://techcrunch.com/2024/12/18/flipboard-lauches-surf-a-new-app-for-browing-the-open-social-web (ESTIMATED).
- Trust labels, clustering, a bounded end: not verified.

**Artifact** (**SHUT DOWN**, sold)
- The founders, Kevin Systrom and Mike Krieger, announced the wind-down on 2024-01-12 because
  the market opportunity did not justify further investment. Yahoo bought it on 2024-04-02,
  terms undisclosed, and moved the personalisation technology into Yahoo News.
  Sources: https://techcrunch.com/2024/01/12/instagram-co-founders-news-aggregation-startup-artifact-to-shut-down/ and https://techcrunch.com/2024/04/02/yahoo-acquiring-instagram-co-founders-ai-powered-news-artifact/ (2 sources, ESTIMATED).
- Features: personalised feed, AI summaries, AI rewrite of clickbait headlines; Yahoo added
  "flag as clickbait" later. "More like this": not verified.
- Lesson: a good feed with strong personalisation still shut down. Zimpost is a personal
  dashboard first, news second, so it carries no such revenue pressure.

**Kagi News (Kite)** (exists, free, beta)
- One briefing a day at about 12:00 UTC, about 5 minutes, described as a "natural endpoint to
  news consumption". This is the closest model for "done for today".
  Source: https://blog.kagi.com/kagi-news (ESTIMATED).
- Each story has Summary, Highlights, Quotes, Perspectives, Timeline and Historical background
  (context) blocks, in an order the user can change. Sources are public RSS feeds cited inline,
  no scraping. Source: https://help.kagi.com/kagi/news/ (ESTIMATED).
- No account, no ads, web, iOS and Android, a content filter, and "Time Travel" to past days.
  Source: https://apps.apple.com/app/id6748314243 (ESTIMATED).
- Honest caveat: a Nieman Lab review found summaries sometimes drift from the headline.
  Source: https://www.niemanlab.org/2025/10/kagi-news-is-an-ai-powered-app-for-keeping-up-with-the-world/ (ESTIMATED).
- The data file is licensed CC BY-NC 4.0 and the code MIT; commercial use needs a licence.
  Source: https://github.com/kagisearch/kite-public (ESTIMATED). Question in section 9.

**Feedly** (exists, paid for the useful parts)
- Mute filters hide items by keyword, author, topic or site, optionally for a time. Pro+ and
  Enterprise only. Source: https://docs.feedly.com/ (fetched, ESTIMATED).
- "Leo" AI priorities and "Less Like This" are described by search summaries only; the
  mechanism is not described. The AI runs in the cloud, so it cannot be copied on the device.

**Inoreader** (exists, free and paid)
- Rules and filters (hide, star, tag by keyword), search across feeds, folders and tags,
  newsletters in the reader, text-to-speech in 50+ languages with a free daily quota.
  Sources (search summaries, store listing): https://www.inoreader.com/features/consume and https://apps.apple.com/us/app/id892355414 (ESTIMATED). Exact quotas not verified.

**NewsBlur** (exists, free per feed; paid for wider scopes)
- **Intelligence Trainer**: rules, no machine learning. A thumbs up or down on an author, tag,
  title word or publisher. Stories sort into Focus, Unread or Hidden. Liked stories show green,
  disliked ones fade, a "Manage Training" list shows every rule and each can be removed.
  Sources: https://blog.newsblur.com/2026/01/22/intelligence-trainer-overhaul/ and https://newsblur.com/features/intelligence-training (2 pages, fetched, ESTIMATED).
- Free: per feed. Paid: folder or global scope, full text, regex. 2026 additions (super
  dislike, plain-language classifiers) are from search summaries only.

**BBC News app** (exists, free; BBC pages blocked for the fetch tool)
- Follow topics ("My News"), local stories and weather from a UK postcode, live radio and
  podcasts. Reviews say My News is limited in some regional versions, so the state is unclear.
  Source: https://apps.apple.com/us/app/-/id364147881 (store listing, ESTIMATED).
- **BBC Verify**: a team of 60+ journalists who fact-check, verify video and analyse data. Each
  story it publishes carries a BBC Verify logo. Sources: https://pressgazette.co.uk/news/bbc-verify/ and https://unherd.com/2024/11/who-verifies-bbc-verify (press and a critical opinion; official page not verified; ESTIMATED).
- A Loughborough University release title says Verify largely fact-checks international
  stories, not UK politics. Source: https://www.lboro.ac.uk/media-centre/press-releases/2025/july/bbc-verify-factchecking-uk-politics/ (title only, ESTIMATED).
- Corrections: the Trust Project summary says the BBC acknowledges serious errors, corrects
  them clearly, says what was wrong and is open about changes. A public Corrections and
  Clarifications page lists apologies and significant corrections. Source: https://network.thetrustproject.org/partner/bbc-news (search summary; official wording not verified; ESTIMATED).
- No separate "verified" badge was found other than the Verify logo.

**NPR app** (exists, free)
- Merged with NPR One in Dec 2023; the NPR One iOS app was shut down on 2024-02-29 (**SHUT
  DOWN**, replaced). Live radio from the local station, podcast library.
  Source: https://www.npr.org/about-npr/1218775096/npr-unifies-mobile-app-experience-for-listeners-sunsets-npr-one-app (search result only, ESTIMATED).

**AP News and Reuters** (exist)
- AP: follow topics, alerts, curated hubs, local stories from partner papers and broadcasters.
  Source: https://apps.apple.com/us/app/ap-news/id364677107 (ESTIMATED).
- Reuters: Today hub, personalised feed, save, watchlists, a 60-minute video briefing; sign-in or
  subscription needed in some places. Source: https://apps.apple.com/app/id602660809 (ESTIMATED).
- AP Fact Check, "Ask AP" and Reuters "verified by" and Fact Check: not verified.

### 2.2 News features table

| Feature | Who does it | Why it is good | Fit for Zimpost | Cost or risk | Source link |
|---|---|---|---|---|---|
| Daily briefing with a clear end ("you are done") | Kagi News | Calm, no endless scroll, easy to focus | High | Free to copy as a pattern. Zimpost already plans a bounded list of about 20 | https://blog.kagi.com/kagi-news (ESTIMATED) |
| Outlet name and time on every story | BBC, NPR, AP, Reuters, Apple, Particle | The simplest trust signal | High | Free. Already in PLAN widget 2 | https://apps.apple.com/us/app/ap-news/id364677107 (ESTIMATED) |
| Published source list and method ("where stories come from") | Kagi (public RSS, cited inline), Ground News (rating method page) | Trust comes from showing the method | High | Free. Zimpost writes its own short page | https://help.kagi.com/kagi/news/ (ESTIMATED) |
| Group the same story, "also reported by" other outlets | Google Full Coverage, Ground News | Shows one event from many sides | High | Needs a grouping step (title and time match) on the server. No key if the data is GDELT or RSS | https://ground.news/frequently-asked-questions (ESTIMATED) |
| "Covered by N outlets" count | Ground News (not verified as a count), Google "Most Referenced" label | A quick check that more than one outlet agrees | Medium | Free if it comes from the grouping step. Wording must not claim "verified" | https://blog.google/outreach-initiatives/google-news-initiative/redesigning-google-news-everyone/ (ESTIMATED) |
| Thumbs up or down on source, topic word or author, stored on the phone | NewsBlur, Google ("fewer like this"), Yahoo (block source or word) | "See more of this" with no AI and no account. Reversible | High | Free. Local score table, a "why shown" line and a reset. No data leaves the phone | https://newsblur.com/features/intelligence-training (ESTIMATED) |
| Pick preferred sources, topics and places | Google (Follow, Preferred sources), Apple, Particle, Flipboard | The owner chooses the mix | High | Free. A list on the device | https://9to5google.com/2026/04/30/google-preferred-sources-global-language-expansion/ (ESTIMATED) |
| "Why am I seeing this" and a "Manage training" list | NewsBlur | Control and trust. No black box | High | Free | https://blog.newsblur.com/2026/01/22/intelligence-trainer-overhaul/ (ESTIMATED) |
| Search across stories, with filters for place, topic and source | Apple News, Inoreader, Google News | The owner asked for strong search | High | GDELT search is keyless but rate limited and loose (section 2.3). Search inside already loaded stories is free | https://www.inoreader.com/features/consume (ESTIMATED) |
| Local news by place the owner chose | Google, Apple, SmartNews, BBC, Flipboard | Matches "news by chosen places" | High | GDELT place queries are free but quality is loose. Local RSS per place is manual work | https://support.google.com/googlenews/answer/9005749 (ESTIMATED) |
| Place box next to a story (Wikipedia facts) | Particle entity pages | Gives context, builds trust, matches PLAN widget 4 | High | Wikipedia REST is keyless. Keep CC BY-SA attribution | https://techcrunch.com/2025/05/06/particle-brings-its-ai-powered-news-reader-to-the-web (ESTIMATED) |
| Timeline and background block per story | Kagi News | Answers "what led to this" | Medium | A timeline from grouped stories is free. A written background needs an AI key and the "AI note, may be wrong" label | https://help.kagi.com/kagi/news/ (ESTIMATED) |
| Opposite sides or perspectives view | Particle, Ground News, Kagi | Fair framing, helps trust | Medium | Needs AI or rating data. Rating reuse is a licensing question | https://apps.apple.com/us/app/particle-news/id6683283775 (ESTIMATED) |
| Bias and factuality ratings, Blindspot feed | Ground News | Strong trust signal for some readers | Low | Ratings come from AllSides, Ad Fontes and MBFC. Reuse terms unknown. Zimpost labelling outlets itself is an editorial risk | https://ground.news/rating-system (ESTIMATED) |
| Fact Check label on a story | Google News (2017 design) | Quick check | Low | Google retired the markup behind it in 2025. Nothing to copy reliably | https://developers.google.com/search/blog/2025/06/simplifying-search-results (ESTIMATED) |
| Verify logo and a public corrections page | BBC Verify and BBC Corrections | Shows the outlet stands behind its work | Medium | Zimpost can link to each outlet's own corrections page. It must not claim to verify anything itself | https://pressgazette.co.uk/news/bbc-verify/ (ESTIMATED) |
| Block a source or keyword | Yahoo News, Feedly mute (paid), Inoreader rules | Removes noise fast | High | Free. Local rule list | https://apps.apple.com/app/id304158842 (ESTIMATED) |
| Opt-in AI "key takeaways" bullets | Yahoo News, Kagi, Particle | Quick read for a poor reader | Medium | Needs an AI key or Workers AI. Summaries can drift from the headline. Always label | https://www.niemanlab.org/2025/10/kagi-news-is-an-ai-powered-app-for-keeping-up-with-the-world/ (ESTIMATED) |
| Clear reading history | Apple News | Privacy and control | High | Free. "Read" marks already planned | https://www.apple.com/apple-news/ (ESTIMATED) |
| Maps and images with a story | Ground News (location on story), Flipboard, most apps (images) | Understood at a glance | Medium | GDELT `socialimage` is a publisher image. Hotlinking and caching is a legal question. Keyless map tiles exist (Esri, used by sibling projects) | https://ground.news/frequently-asked-questions (ESTIMATED) |
| Audio briefing: weekday morning, 6 to 14 minutes | NPR Up First, Apple News Today, Yahoo Daily Digest, BBC Global News Podcast | Hands-free start of day | Medium | Up First feed is public but says "For Personal Use Only". Link out first; rehosting needs the legal contacts | https://feeds.npr.org/510318/podcast.xml (fetched, ESTIMATED) |
| Read the story aloud | Inoreader TTS, ElevenReader, Apple News+ narration | Helps a poor reader | High | Browser `speechSynthesis` is free but iPhone needs a tap and has few voices. Test on the phone. Cloud voices cost money | https://developer.apple.com/forums/thread/764438 (forum, ESTIMATED) |
| Daily briefing generated for you (AI audio, images, text) | Spotify personal podcasts, Yahoo Daily Digest, ElevenReader | Matches the owner's "daily briefing" goal | Low for now | Needs an AI key, a voice service and a server. Costly and not keyless. Park until the plain list works | https://newsroom.spotify.com/tag/personal-podcasts/ (search summary, ESTIMATED) |
| Newsletter-style "10 for today" | Flipboard | A bounded digest | Medium | Free if it is built in the app, no email | https://apps.apple.com/us/app/-/id358801284 (ESTIMATED) |
| Political-spectrum slider | SmartNews | Balance by choice | Low | Needs ratings. Same risk as Ground News | https://www.smartnews.com/en/ (ESTIMATED) |

### 2.3 News data, what the sweep tested

- **GDELT DOC 2.0** (`api.gdeltproject.org/api/v2/doc/doc`), the planned source in PLAN widget 2.
  Keyless in practice: a live call returned article objects with the fields `url`, `url_mobile`
  (empty), `title`, `seendate`, `socialimage`, `domain`, `language`, `sourcecountry`. Up to 250
  records, a window down to 15 minutes, formats JSON, CSV, RSS, CORS open.
  Source: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/ and a live call on 2026-12-03 (ESTIMATED).
- One live call returned HTTP 429 and the next worked. A third party quotes one request every 5
  seconds; no official figure was found (ESTIMATED). Plan on edge caching (already in PLAN).
- **Quality is loose**: one sample returned a university-press book page for a climate query.
  Conclusion: an outlet allowlist and an image check are needed before anything shows as
  "trusted". This matters for the BBC and NPR feel the owner asked for.
- **NPR Up First feed** `https://feeds.npr.org/510318/podcast.xml`: last build 2026-12-02,
  weekday episodes about 12 minutes, audio/mpeg. Its copyright line reads "For Personal Use
  Only" (fetched, ESTIMATED).
- **Browser read-aloud**: iPhone Safari needs the first `speak()` from a tap, lists a fixed
  small voice set, and some better voices are reported missing since iOS 18; iOS 26 not
  verified. Sources: https://bugs.webkit.org/show_bug.cgi?id=290497 and https://developer.apple.com/forums/thread/764438 (forum and bug tracker, ESTIMATED). Needs a real-phone test.
- **BBC RSS and NPR terms**: not verified (section 8).

## 3. Daily dashboards and start pages

| Feature | Who does it | Why it is good | Fit for Zimpost | Cost or risk | Source link |
|---|---|---|---|---|---|
| One glance line (temperature, rain soon, next event) | Pixel At a Glance, Samsung Now Brief | Everything useful in one look. Matches a folded card | High | Free. Uses data Zimpost already has (Open-Meteo, calendar) | https://support.google.com/android/answer/14883154 (2 sources, ESTIMATED) |
| Each info type switched on or off | Pixel At a Glance | Owner controls noise. Matches minimize and edit sheet | High | Free | https://www.androidcentral.com/apps-software/pixel-at-a-glance-widget-big-redesign (ESTIMATED) |
| Rain in the next hour, by the minute | Apple Weather | The most useful weather fact for a day out | High | Open-Meteo has minutely rain for some areas (not verified here). Check coverage first | https://apps.apple.com/app/id1057030968 (ESTIMATED) |
| Hourly strip with rain graph | Apple Weather (iOS 27 adds a horizontal precipitation graph) | A picture, not numbers | High | Free. Already in the Mekonging weather port | https://macrumors.com/2026/06/11/ios-27-weather-app-forecast-views (ESTIMATED) |
| Visual timeline of the day, soft colour and an icon per item | Tiimo, Structured | Built for ADHD, glanceable | High | Free as a pattern. Paid apps, so do not copy their layout (question in section 9) | https://www.tiimoapp.com/ (ESTIMATED) |
| Hide chosen calendars per widget, all-day items on or off | Notion Calendar | Matches "colour per source" in PLAN widget 7 | High | Free | https://www.notion.com/sv/help/notion-calendar-apps (2 sources, ESTIMATED) |
| Resize small, medium, large and drag to reorder | Windows Widgets board | Matches the card shell | Medium | Already planned in the core | https://support.microsoft.com/en-US/Windows/Experience/Personalization/stay-up-to-date-with-widgets-in-windows (ESTIMATED) |
| Time-of-day summary (morning, afternoon, evening) | Samsung Now Brief | Content follows the day | Medium | Free. Reviews are mixed ("glorified news and weather app") | https://www.sammobile.com/opinion/now-brief-borderline-useless-something-i-use-every-day/ (ESTIMATED) |
| Planned versus actual, time boxing, shutdown ritual | Sunsama | Strong planning habit | Low | 17 to 22 USD a month. Heavier than Zimpost needs | https://www.sunsama.com/pricing (ESTIMATED) |
| Live Activities and lock screen widgets | Tiimo, Structured, Notion Calendar | Info without opening the app | Low | A PWA cannot make iOS widgets. Not possible without a native app | https://structured.app/ (ESTIMATED) |

Not verified: Apple StandBy and Smart Stack behaviour (the guide fetch returned only a contents
page), the Microsoft Start mobile app, and Notion as a dashboard (it has none; only Notion
Calendar has widgets).

## 4. Budget and expense trackers

**What Mekonging already has** (file names only, contents not read): `budget-ui.js`,
`currency.js`, `recap-spend.js`, `recap-charts.js`, `screens/budget.js`, `screens/exchange.js`
in `/Users/zim/Claude Code/Mekong/js`. By name that is a budget screen, currency handling, an
exchange screen and a spending recap with charts. PLAN widget 9 is a port in spirit: one-tap
entry, minor units with an ISO currency, monthly category totals, CSV export. A later session
that builds it should read those modules first.

| Feature | Who does it | Why it is good | Fit for Zimpost | Cost or risk | Source link |
|---|---|---|---|---|---|
| No bank connection, manual first | Cashew, Goodbudget free, Spendee free | Private, no third party holds data. Bank sync is the paid, riskier part everywhere | High | Free. Matches the rules ("not a bank connection") | https://github.com/jameskokoska/Cashew (ESTIMATED) |
| One-tap quick entry | Cashew, Spendee, Copilot (manual cash entries) | Logging stays a habit | High | Free | https://www.spendee.com/ (ESTIMATED) |
| A currency on each entry | Rare. YNAB allows one currency per plan; Cashew converts across accounts | Good for a traveller. A market gap | High | Needs a rates source (the sibling project has `currency.js`). Check rate-data terms | https://www.ynab.com/pricing (ESTIMATED) |
| Category colour and emoji | Copilot | Glanceable bars | High | Free | https://www.copilot.money/pricing (ESTIMATED) |
| Envelope view (a limit per category, what is left) | Goodbudget, YNAB | A picture of "how much is left" | Medium | Free. Goes past PLAN widget 9, so an owner decision | https://goodbudget.com/subscribe-for-more/ (ESTIMATED) |
| Monthly totals by category | All of them | The core view | High | Free. Already planned | https://www.ynab.com/pricing (ESTIMATED) |
| CSV export | YNAB (web, one-way), Monarch, Copilot | The owner keeps their data | High | Free. Already planned | https://support.ynab.com/en_us/how-to-export-plan-data-Sy_CouWA9 (ESTIMATED) |
| Shared household budget | YNAB (up to 6 people on one subscription), Copilot (3), Goodbudget (device sync), Spendee (paid) | A free shared budget is uncommon | Medium | Matches slice 16 sharing. Child and household data duties go to Omer Hanegbi or Omri Siri | https://www.copilot.money/pricing (ESTIMATED) |
| Goals and budget history | Cashew | Motivation | Low | Beyond PLAN. Park | https://github.com/jameskokoska/Cashew (ESTIMATED) |
| Biometric lock | Cashew | Privacy on a shared phone | Low | A PWA has no native biometrics. Not feasible as is | https://github.com/jameskokoska/Cashew (ESTIMATED) |

Prices seen (US store, vary by region, ESTIMATED): YNAB 109 USD a year; Monarch 99.99 a year;
Copilot 109 a year; Spendee free, Plus 27.99, Premium 35.99 a year; Goodbudget free, Premium
80 a year; Wallet price sources conflict; Cashew free and open source (GPL-3.0). Not verified:
multi-currency and widgets for Monarch, Copilot, Spendee and Wallet; export for Wallet, Spendee
and Goodbudget.

## 5. Notes and voice notes

| Feature | Who does it | Why it is good | Fit for Zimpost | Cost or risk | Source link |
|---|---|---|---|---|---|
| One-tap new note, keyboard up | Apple Notes (Control Center and lock screen control), Google Keep widget | Capture in seconds, matches PLAN widget 5 | High | Free in the app. A PWA cannot add lock screen controls; the Home Screen icon opens straight to the note box | https://support.apple.com/guide/iphone/export-notes-iph8b0a0b3b2/ios (ESTIMATED) |
| Export as Markdown | Apple Notes (iOS 26) | The owner keeps their notes | High | Free. Already planned. 3 sources agree | https://www.macrumors.com/how-to/ios-import-export-markdown-apple-notes/ (3 sources: MacRumors, AppleInsider, Podfeet) |
| Tags and search | Apple Notes, Bear | Find a note again | High | Free | https://bear.app/faq/ (ESTIMATED) |
| Local-first notes with no account | Bear (free tier) | Privacy | High | Free. Matches device-first storage | https://bear.app/faq/ (ESTIMATED) |
| Record a voice note | Just Press Record, Apple Notes, Keep | Fastest capture for a poor reader or writer | Medium | `MediaRecorder` works in Safari (MP4 audio) but an installed Home Screen app was reported to fail on later launches (Aug 2025 forum). Needs a real-phone test | https://developer.apple.com/forums/thread/797987 (ESTIMATED) |
| Transcribe the voice note | Apple Notes (on device per one source), Keep (cloud per one low source), Otter (cloud), Whisper Memos (cloud) | Turns talk into searchable text | Low for now | Browser speech recognition is reported unavailable in Home Screen web apps (WebKit bug, 2021, no later test found). On-device Whisper in the browser needs about 41 MB (tiny) to 77 MB (base) of model; iPhone speed not verified. Cloud services cost money and move audio off the phone | https://bugs.webkit.org/show_bug.cgi?id=225298 (ESTIMATED) |
| Summary of a voice note | Apple Notes (needs Apple Intelligence), Whisper Memos, AudioPen | Short version of a long ramble | Low | Needs an AI model. Label "AI note, may be wrong" | https://appleinsider.com/articles/24/06/13/record-summarize-and-transcribe-audio-with-apple-notes-on-ios-18 (ESTIMATED) |
| Checklists | Keep, Apple Notes | Lists without a separate app | Medium | Overlaps PLAN widget 6. Checklist details not verified | https://apps.apple.com/us/app/google-keep-notes-and-lists/id1029207872 (ESTIMATED) |
| Time or place reminders | Google Keep | Notes that act | Low | Needs notifications and location. Both are owner decisions | https://apps.apple.com/us/app/google-keep-notes-and-lists/id1029207872 (ESTIMATED) |
| Private mode that deletes the transcript after delivery | Whisper Memos | Privacy by design | Medium | Concept only. Zimpost would keep audio on the device | https://whispermemos.com (ESTIMATED) |

Free allowances seen: Otter 300 minutes a month, 30 minutes a conversation (ESTIMATED, https://otter.ai/pricing).

## 6. Stocks watchlists (presentation only, no advice)

| Feature | Who does it | Why it is good | Fit for Zimpost | Cost or risk | Source link |
|---|---|---|---|---|---|
| Watchlist rows with a colour sparkline, price and change | Apple Stocks | A glance shows the day | High | Free to draw (self-drawn SVG in PLAN). Colour must not rely on red and green alone | https://apps.apple.com/us/app/id1069512882 (ESTIMATED) |
| Tap the change to cycle price, percent, market cap | Apple Stocks | One control, more info | Medium | Free | https://support.apple.com/guide/stocks/stc4cfc704df/mac (ESTIMATED) |
| Chart ranges 1D, 1M, 1Y (and more) | Yahoo (1D to All), Apple (1D to 10Y) | Matches PLAN widget 3 | High | Free to draw. The data is the cost (below) | https://finance.yahoo.com/quote/AAPL/ (ESTIMATED) |
| "At close" and "delayed" stamp with the exchange | Yahoo Finance | Honest about timing. Required by CLAUDE.md | High | Free. Wording from the provider | https://help.yahoo.com/kb/SLN2310.html (ESTIMATED) |
| Provider named on each data block | Simply Wall St ("provided by S&P Global Market Intelligence"), Yahoo | Matches the rule to name the provider | High | Free | https://simplywall.st/ (ESTIMATED) |
| Analyst consensus block with the firm's name | Yahoo | Matches the allowed "third-party consensus" | Medium | Data source and display terms unknown. Wording must pass `check_advice.py`. The Yahoo page uses "Strong Buy to Sell" words, which the guard would block outside a quoted provider field | https://finance.yahoo.com/quote/AAPL/ (ESTIMATED) |
| Disclaimer line ("general advice only") | Simply Wall St | Standard framing | High | Zimpost line is already fixed: "Information only, may be delayed". Wording review goes to Omer Hanegbi or Omri Siri | https://simplywall.st/ (ESTIMATED) |
| News per ticker | Yahoo, Apple Stocks | Context | Low | Tickers must never go in a URL or log. A per-ticker news search leaks them. Park | https://apps.apple.com/us/app/id1069512882 (ESTIMATED) |
| Custom columns and shared watchlists | Koyfin (free: 2 watchlists) | Power use | Low | Beyond a personal dashboard | https://www.koyfin.com/features/watchlists/ (ESTIMATED) |
| Valuation graphics ("Snowflake", fair value) | Simply Wall St | Visual | Low | Reads as a recommendation. Conflicts with the no-advice rule | https://simplywall.st/ (ESTIMATED) |

Free quote data (what each page says, no legal reading): Finnhub free 60 calls a minute,
coverage statements conflict; Alpha Vantage free 25 requests a day, delayed and real-time US
data are premium; Twelve Data Basic 8 credits a minute and 800 a day, but its page says Basic is
"internal non-display usage"; Stooq CSV, terms not fetched; Yahoo has no official market-data
API. Sources: https://finnhub.io/pricing , https://www.alphavantage.co/support/ , https://twelvedata.com/pricing , https://stooq.com , https://legal.yahoo.com/us/en/yahoo/terms/product-atos/apiforydn/index.html (all ESTIMATED).
Display terms are a question in section 9; PLAN already says to verify before any build.

## 7. Top 15 features Zimpost should take

Ranked for a non-technical, visual owner. Plain words first, then who has it. Ten are about
news and the briefing, because that is the owner's priority and the biggest gap.

| # | Take this | In plain words | Seen in |
|---|---|---|---|
| 1 | "Done for today" end | The news has an end. About 20 stories, then a calm "you are caught up" | Kagi News |
| 2 | Source and time on every story | A small outlet name and time on each story, so you know who said it | BBC, NPR, AP, Reuters, Apple |
| 3 | More or less like this, kept on the phone | Tap a thumb on a story. The phone remembers a source or a topic. No account, no AI | NewsBlur, Google, Yahoo |
| 4 | "Why am I seeing this" and a reset | One line says why, one button clears what the phone learned | NewsBlur |
| 5 | Pick your own sources, topics and places | You choose the trusted outlets and the places. Block any you do not want | Google, Apple, Particle, Yahoo |
| 6 | Same story, many outlets | One story card, with "also reported by" the other outlets | Google Full Coverage, Ground News |
| 7 | A place box next to a story | A short, labelled card about the place, with a small map and an image | Particle (Wikipedia based) |
| 8 | A "how we pick sources" page and corrections links | One short page that lists the outlets and the method, and a link to each outlet's own corrections page | Kagi, Ground News, BBC |
| 9 | Search that really works | Type a word, place or outlet. Filter by place, topic and source | Apple News, Inoreader, Google |
| 10 | Read it aloud | A play button on a story, and a "play the briefing" button for the day | Inoreader, ElevenReader, Apple News+ |
| 11 | One glance line on top | "14 degrees, rain at 3, dentist at 4" in one line | Pixel At a Glance |
| 12 | Rain-in-the-next-hour and an hourly picture | A small bar picture of rain by minute and a strip by hour | Apple Weather |
| 13 | Calendar colours per source, hide per calendar | Each calendar has a colour, and you can hide one per card | Notion Calendar, Tiimo |
| 14 | One-tap expense with its own currency | Amount, category, done. Each entry keeps its currency. Totals as coloured bars | Copilot, Cashew, YNAB |
| 15 | One-tap note, export as text | Open straight to a note box with the keyboard up. Export to Markdown at any time | Apple Notes, Bear, Keep |

Just outside the top 15 (kept for the news design): stock sparkline rows with an "as of,
delayed" stamp (Apple Stocks, Yahoo); a daily audio briefing that links to NPR Up First and the
BBC Global News Podcast; timeline and background per story (Kagi); an envelope view
(Goodbudget); voice notes with on-device transcription (needs a real iPhone test).

What to avoid or park: bias ratings and a spectrum slider (licensing and fairness risk); AI
generated briefings and summaries until an AI key and the label are decided; per-ticker news
(leaks tickers); buy and sell wording anywhere; bank connections; anything that needs a native
app (lock screen widgets, Live Activities, biometrics).

## 8. Gaps and what to test next

- **BBC and NPR pages were not readable.** bbc.co.uk, bbc.com and feeds.bbci.co.uk blocked the
  fetch tool; the NPR terms pages timed out. BBC Verify, the BBC corrections page, BBC and NPR
  RSS terms, AP Fact Check and Reuters Fact Check are therefore **not verified** from the
  source. A later session should read them in a normal browser before writing any trust wording.
- **GDELT rate limit** has no official figure. Measure it from the real function with caching.
- **Real iPhone tests needed** (Home Screen app, iOS 26 or later): `speechSynthesis` voices and
  tap rule; `MediaRecorder` on repeat launches; speech recognition availability; on-device
  Whisper speed and memory. Reports found were old or anecdotal.
- **Not verified for any product:** "covered by N outlets" as an actual count on Ground News,
  bounded endings other than Kagi, which products work without an account, maps in news apps.
- **Rain by minute:** check Open-Meteo coverage for the owner's places before promising it.
- **Prices** are US store prices seen in 2026-12 and conflict for Ground News, Tiimo, Structured,
  Bear and Wallet.

## 9. Licensing, copyright and terms questions

Questions only. None is answered here. All go to **Omer Hanegbi or Omri Siri**.

News and audio
1. May headlines, snippets or images from publisher RSS feeds be re-shown in a public static
   PWA, and under which terms for each publisher?
2. Does the NPR content-feed clause allow an app with many users to show NPR headlines and
   links? Is a "For Personal Use Only" feed legend compatible with fetching the feed on each
   user's device? Does NPR's clause on AI use cover on-device read-aloud or ranking of NPR
   headlines? Is NPR's permissions coordinator the right contact for any wider use?
3. May BBC RSS headlines, summaries or thumbnails appear in a third-party app, and with what
   attribution? (Current BBC terms were not readable.)
4. May images from feeds or from GDELT (`socialimage`) be shown, hotlinked or cached?
5. May Up First or the BBC Global News Podcast audio be played inside the app, or only linked
   out to the publisher?
6. Do the publishers of linked articles allow text-to-speech of their article text in our app?
7. What are the display and caching terms of GDELT, Wikipedia, Wikidata, Wikimedia Commons and
   any map tile source? Does GDELT need attribution?
8. Does Kagi's Kite data licence (CC BY-NC 4.0) allow use in a free non-commercial PWA, and what
   counts as commercial?
9. Are AllSides, Ad Fontes and Media Bias Fact Check ratings reusable, and under what terms?
10. Does showing "trusted" or "verified" on an outlet create a claim Zimpost must be able to
    support? What wording is safe?
11. Does scraping any outlet page conflict with its robots file or terms?
12. Do consent, privacy or children's-data rules apply to on-device personalisation of news?

Dashboard, budget, notes
13. May we imitate the layout of Tiimo, Structured or Notion Calendar, or only the underlying
    idea? Are competitor screenshots allowed in our own docs?
14. Which weather source and icon set may a PWA use with attribution, and may forecasts be
    cached on the device?
15. Do any currency-rate or icon sources restrict redistribution?
16. Does a shareable household budget create data-protection duties?
17. If voice recordings ever leave the device, what consent and storage rules apply? Does
    browser speech recognition need a disclosure when Apple's service is used?

Stocks
18. Does any free quote plan allow showing quotes in a personal PWA used only by the owner, and
    does one device count as "internal non-display" (Twelve Data Basic)?
19. Do unofficial Yahoo endpoints fall under the Yahoo API terms, and is personal use allowed?
20. Which provider needs on-screen attribution, and what wording? Is a client-side key in a
    static PWA acceptable under each provider's key rules?
21. Does showing third-party consensus or analyst ratings count as a recommendation under
    advice rules in the owner's country, and which disclaimer wording is adequate?
