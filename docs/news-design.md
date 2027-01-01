# News design (slices 8b, 9, 9b, 9c, 9d, 15, and rich news ZP-N1 to ZP-N11 in part 14)

Design for PLAN widgets 2, 4, 9 and 10, written before any news code. Docs only.
Date: 2026-12-03. Facts about feeds, Cloudflare, Safari, GDELT and Wikimedia were checked on the
pages listed in section 12 on that date. Anything not stated on those pages is marked
**unverified** or **inference** and has a check in the slice that needs it. Licensing and terms
questions are not answered here: they are listed in section 11 for the internal legal contact.

Revised 2026-12-03 (second round, at the owner's request): saved articles, story threads and
background, compare coverage with trust facts, foreign outlets with machine translation, and
more controls (sections 6a to 6e, slices 9d, 9e, 9f and 10c).

## 0. Summary in short words
- **News card**: calm list of today's stories, like the BBC or NPR apps. Headline, outlet, time,
  one short line. Tap opens the outlet's own page.
- **Same story, many outlets**: when several outlets report the same event, Zimpost shows it
  once with a line such as "Reported by 4: BBC, DW, NPR, CBC". A story only one outlet has
  says "Single source so far".
- **Honest words**: Zimpost never says "true" or "verified". It says how many independent
  outlets report the story, and shows corrections when an outlet publishes them.
- **You choose**: "More like this" and "Less like this" on each story. Those choices move
  stories up or down. "Why am I seeing this?" explains the order in plain words. All of this
  is kept on the phone, with no account and nothing sent to a server.
- **Search**: finds stories already on the phone (last 14 days) and, if the owner allows it,
  searches the wider web of news through GDELT.
- **Places**: a story about a place can open a small sheet with a map, a photo from Wikimedia
  Commons with its credit, and a few facts from Wikipedia.
- **Save for later**: saved stories stay on the phone for good, with your note and a link to an
  Internet Archive copy when one exists (section 6a).
- **The story so far**: stories that continue over days are joined into a thread with a
  timeline, background on the main places, people and organisations, and "may be related"
  links to other threads (section 6b).
- **Compare coverage**: the same story's headlines side by side, with each outlet's country,
  owner and funding, the words and numbers that differ, and plain coverage facts. No trust
  score (section 6c).
- **Many sides**: outlets from the countries in the news, in their own languages, machine
  translated into English with the original one tap away (section 6d).
- **Your controls**: every part can be turned on, off, up or down (section 6e).
- **Daily briefing**: once a day (default 07:00, shown the next time the app opens), the top
  stories as a short written page. A "Listen" button reads it aloud with the phone's own
  voice, which is free. No AI by default.
- **Voice notes**: record a note on the phone. For text, use the keyboard's dictation button.
- **Budget**: a port of Mekonging's budget log (quick add, categories, chart, monthly target).
- **Proposed build order** (after the calendar slices): notes and voice notes, budget, move and
  edit (slice 4, needed to pick news topics and places), news core, verification and search,
  places and maps, daily briefing, stocks. The owner chose this order (PLAN decision 30). The
  second-round slices fit in as: 9, 9b, 9c, 9d (saved), 9e (foreign and translation), 9f
  (compare), 10, 10c (threads and background), 10b.

A news card on the phone (sketch):

```
+-------------------------------------------+
| NEWS                        07:42  [Brief] |
|-------------------------------------------|
| Floods close main road into Nairobi       |
| BBC . 2 h  |  Reported by 4: BBC, DW, ... |
| Heavy rain since Sunday has cut ...       |
|-------------------------------------------|
| Central bank holds rates at 4.5%          |
| NPR . 35 min  |  ( Single source so far ) |
| The decision was expected by most ...     |
|-------------------------------------------|
| [More like this] [Less like this] [Why?]  |
+-------------------------------------------+
```

## 1. Sources and trust (part a)

### 1.1 Summary in short words
- Zimpost reads a fixed list of well known outlets through their public RSS feeds.
- Each outlet has a label sheet: country, owner, when the feed was fetched, and its
  corrections page.
- Headlines are shown exactly as the outlet wrote them, with a short summary and a link out.
  No outlet logos and no outlet photos by default.

### 1.2 Catalogue
Every feed URL below returned HTTP 200 with a feed document (RSS, RDF or Atom) in a curl check
on 2026-12-03. Short BBC paths such as `news/asia/rss.xml`, `news/tech/rss.xml` or
`news/science/rss.xml` returned 404 and are not used; the measured BBC paths are listed in full. The catalogue is a
plain data file in the app, `site/js/lib/news-sources.js`, and the server keeps the same list as
an allowlist in `functions/_lib/feeds.js`. A feed that is not in the allowlist is never fetched.

| Id prefix | Outlet | Country | Ownership (source) | Feeds (ids) |
|---|---|---|---|---|
| `bbc` | BBC News | UK | Public corporation, Royal Charter [F1] | Under `feeds.bbci.co.uk/`: world (`news/world/rss.xml`), uk (`news/uk/rss.xml`), asia (`news/world/asia/rss.xml`), mideast (`news/world/middle_east/rss.xml`), europe (`news/world/europe/rss.xml`), africa (`news/world/africa/rss.xml`), usca (`news/world/us_and_canada/rss.xml`), latam (`news/world/latin_america/rss.xml`), politics (`news/politics/rss.xml`), business (`news/business/rss.xml`), science (`news/science_and_environment/rss.xml`), health (`news/health/rss.xml`), tech (`news/technology/rss.xml`), arts (`news/entertainment_and_arts/rss.xml`), sport (`sport/rss.xml`) |
| `npr` | NPR | US | Non-profit membership organisation [F2] | 1001 news, 1004 world, 1014 politics, 1006 business, 1007 science, 1128 health, 1019 tech, 1008 arts (`feeds.npr.org/<id>/rss.xml`) |
| `dw` | Deutsche Welle | Germany | Public broadcaster, federal law | top (`rss.dw.com/xml/rss-en-top`), world (`rss.dw.com/rdf/rss-en-world`) |
| `f24` | France 24 | France | Public, France Medias Monde | top (`www.france24.com/en/rss`), europe (`/en/europe/rss`) |
| `cbc` | CBC News | Canada | Public Crown corporation | top (`www.cbc.ca/webfeed/rss/rss-topstories`), world (`rss-world`), tech (`rss-technology`) |
| `abc` | ABC News | Australia | Public, ABC Act | top (`www.abc.net.au/news/feed/51120/rss.xml`) |
| `who` | World Health Organization | International | UN agency (primary source) | news (`www.who.int/rss-feeds/news-english.xml`) |
| `nasa` | NASA | US | US government agency (primary source) | releases (`www.nasa.gov/news-release/feed/`) |
| `cb` | Carbon Brief | UK | Non-profit, foundation funded | all (`www.carbonbrief.org/feed/`) |
| `nature` | Nature | UK | Springer Nature, commercial | news (`www.nature.com/nature.rss`) |
| `ars` | Ars Technica | US | Conde Nast, commercial | all (`feeds.arstechnica.com/arstechnica/index`) |
| `conv` | The Conversation | International | Non-profit, academic authors | global (`theconversation.com/global/articles.atom`) |
| `noaa` | NOAA | US | US government agency (primary source) | news (`www.noaa.gov/rss.xml`), headlines only |

Changed 2027-01-01 (owner): RNZ (`rnz-world`, `rnz-national`) and Al Jazeera (`alj-all`) are no longer built in.
Their ids are on the server's `RETIRED` list, answered `status: "retired"` and never fetched, for phones that have
not updated. The Archive lookup still accepts their links, so saved stories keep working. A saved feed list equal
to the old default, or with no feed left, shows the new default; storage is not rewritten. NOAA's feed description
is a whole page with picture credits, so its stories carry no summary and no picture.

Ownership lines other than BBC and NPR are from general knowledge and are marked **unverified**
until slice 9 fills `ownershipSource` with a link to each outlet's own "about" page.

Catalogue record (one per feed):

```js
{ id: "bbc-world", outlet: "BBC News", country: "GB",
  ownership: "Public corporation (Royal Charter)",
  ownershipSource: "https://www.bbc.com/aboutthebbc/...", checked: "2026-12-03",
  topics: ["world"], regions: ["*"],
  url: "https://feeds.bbci.co.uk/news/world/rss.xml",
  correctionsUrl: "https://www.bbc.co.uk/contact/complaints/corrections-and-clarifications" }
```

Left out, with reasons:
- **Reuters**: no public RSS since 2020 [F3]. Third-party mirrors are not used.
- **AP**: `apnews.com/rss` and the hub feed answered 403 on 2026-12-03 [F4].
- **NHK World**: the English feed URL answered 404 on 2026-12-03.
- **The Guardian**: has RSS and an Open Platform API, but the free developer key is for
  non-commercial use, 1 call per second, 500 per day [F5]. Kept as an optional later source
  after the legal question in section 11.
- **Google News RSS**: excluded by PLAN decision 24 (no scraped aggregator).
- **GDELT** is not an outlet. It is used for place stories and live search (sections 4 and 5),
  and its results are filtered to catalogue domains by default.

### 1.3 Source label sheet
Tapping the outlet name opens a small sheet:
- Outlet name and country.
- Owner, with a link to where that fact came from and the date it was checked.
- Funding (public, state controlled, state funded, commercial, non-profit, primary source),
  with its source link or **unverified** (6c.3).
- Language, and whether it is an in-country outlet or an international service (6d.2).
- "Feed fetched 07:31" (the time this copy was taken).
- "Corrections page" link, when the outlet has one.
- "Hide this source" (section 3).

### 1.4 Safe default display (pending legal)
- Headline verbatim, a summary trimmed to about 200 characters, the time, and a link to the
  outlet's page. The full article is never copied into Zimpost.
- No outlet logos. BBC's RSS terms ask for attribution and do not allow use of the logo [F1];
  the other outlets are treated the same way until legal answers.
- Publisher images (`media:thumbnail`, `socialimage`) are **off** by default (owner choice 4).
  One exception (PHOTOS-1, 2026-12-31): NASA's own photo with a NASA story, under the rules of 5.3a. No
  other outlet's picture and no logo is shown.

## 2. Verification (part b)

### 2.1 Summary in short words
- Stories from different outlets about the same event are grouped on the phone.
- The group shows how many outlets report it. One outlet means "Single source so far".
- If an outlet changes a headline or posts a correction, Zimpost says so.
- Zimpost never gives a "truth" score or a bias score.

### 2.2 Grouping on the phone
Inputs: the stories from every fetched feed (title, summary, link, time, outlet).
1. Normalise: lower case, strip punctuation, drop common words, keep words of 3 or more
   letters, keep numbers.
2. Find names and places: capitalised word runs in the original title, and matches against the
   place list (section 5).
3. Join two stories into one group when all hold:
   - they share at least one place or name, and
   - word overlap (Jaccard on title plus summary words) is 0.3 or more, and
   - they were published within 36 hours of each other.
4. The lead story of a group is the newest story from the outlet with the highest learned
   weight (section 3); ties go to the earliest publisher.
5. Count **outlets**, not feeds: BBC world and BBC Africa carrying the same story count once.

The thresholds (0.3, 36 h) are a starting point. Slice 9b tunes them on a saved fixture of real
feeds and records the hit and miss counts in the PR.

### 2.3 Labels
| Label | When | Meaning shown on tap |
|---|---|---|
| Reported by N: A, B, C | N of 2 or more different outlets in the group | "N independent outlets in your list report this story." Outlets that likely carry the same wire report count once (6c.3). |
| Single source so far | Only one outlet | "Only one outlet in your list reports this so far. Others may follow." |
| Updated | The same link comes back with a different headline | Shows old and new wording, with times. |
| Correction | The outlet's corrections feed or page lists this link (NPR has a corrections feed [F2]) | Link to the outlet's correction. |
| Analysis | The feed marks the item as analysis or opinion (category or URL path) | "This is analysis, not straight news." |

### 2.4 What "verified" can and cannot mean
- It **can** mean: several independent outlets with their own newsrooms report it.
- It **cannot** mean: Zimpost checked the facts. Outlets copy wire copy, so "Reported by 4" may
  still trace to one wire report. The tap text says so.
- No bias or reliability scores. Services such as Ground News average third-party ratings
  (AllSides, Ad Fontes, MBFC) [C2]; using those ratings is a licensing question (section 11)
  and a judgement the owner has not asked for. The owner confirmed on 2026-12-03: own facts, no
  score (section 6c).

## 3. Ranking and personalisation (part c)

### 3.1 Summary in short words
- Newer stories and stories many outlets report come first.
- Stories about your places and topics get a boost.
- "More like this" and "Less like this" teach Zimpost what you want, like Google News.
- "Why am I seeing this?" tells you the reasons in plain words.
- Everything is worked out on the phone. Nothing about what you read leaves it.

### 3.2 Score
For each group (the lead story represents it):

```
score = freshness + coverage + match + learned
freshness = 6 * 0.5 ^ (age_hours / 8)          (halves every 8 hours)
coverage  = min(outlets - 1, 4)                  (0 to 4)
match     = 3 if a saved place matches, else 2 if a saved topic matches, else 0
learned   = sum of weights for source, topic, place and keywords, each kept in [-3, +3]
```

- "More like this" adds 1 to the weight of the story's source, topic, places and its two
  strongest keywords. "Less like this" subtracts 1. Weights stay between -3 and +3.
- "Hide this source" removes the outlet until the owner unhides it.
- Weights live in a private piece `news.prefs` (kind `doc`, sharing `none`), saved through the
  normal piece storage. A "Manage" list shows every learned weight with a reset button.
- The card shows about 20 groups, then a "You are done for today" line. No endless scroll.

### 3.3 "Why am I seeing this?"
```
Why this story
- Reported by 4 outlets
- About Nairobi, one of your places
- You asked for more from: Africa, Climate
- Published 2 hours ago
[Less like this]   [Manage]
```

## 4. Search (part d)

### 4.1 Summary in short words
- Search first looks through the stories already on the phone (last 14 days). Fast, private.
- "Search all news" asks GDELT, a free news index, for more. The search words go to GDELT;
  the screen says so before the first live search.
- Filters: topic, place, date range, source.

### 4.2 On the phone
- Keep 14 days of stories, about 3,000 items (title, summary, link, time, outlet, topics,
  places). Older items are dropped first. Saved stories (6a) and the thread index (6b) are
  kept apart and never dropped by this limit.
- A small word index (word to story ids) built after each fetch.
- Filters for topic, place, date (today, 3 days, 14 days) and source.
- Recent searches are kept on the phone only and can be cleared.

### 4.3 Live search
- `POST /api/search` with body `{ q, topic, place, days }`. The query never goes in a URL to
  Zimpost.
- The server calls the GDELT DOC 2.0 API in `artlist` mode with JSON output, limited by default
  to catalogue domains (`domain:` terms). Fields used: `url`, `title`, `seendate`, `domain`,
  `language`, `sourcecountry`; `socialimage` is ignored while publisher images are off [F6].
- GDELT asks for at most one call every 5 seconds [F6]. The server caches answers for 5
  minutes and returns a plain "Too many searches, try again in a few seconds" when the limit
  is hit.
- The server must send the query to GDELT in its URL (GDELT has no POST). This is the one place
  a search term leaves Zimpost; the first-use note says so (threat T3).
- The Guardian API is a later option (section 1.2).

### 4.4 Later: search everything
A later step can add a `search(query)` hook to the widget contract so one search box looks in
news, notes and calendar together. Not part of these slices.

## 5. Place context (part e)

### 5.1 Summary in short words
- When a story names a place, the place name becomes a link.
- The link opens a sheet with a small map, a photo with its credit, and a few facts.
- It reuses the place context card planned in PLAN widget 4.

### 5.2 Finding places in stories
- A place list: the owner's saved places plus a gazetteer of countries and large cities from
  Wikidata (CC0 [P12], to confirm at slice 10).
- Whole-word, case-sensitive match on the original headline and summary.
- GDELT `sourcecountry` is where the outlet is based, not where the story happens, so it is not
  used for places.

### 5.3a NASA photos (PHOTOS-1)
- The phone sends `POST /api/pic` with the story link only, never a picture address. The server finds the story in
  the NASA feed it parsed and picks the picture and the credit there.
- Fail closed. A picture needs its own credit to be exactly "NASA", "NASA/<NASA centre>" or "NASA/<staff
  photographer>" from the checked list in `pic.js` (empty until a name is proven, `docs/sources-register.md` D2),
  with no partner, company or copyright marker in the caption or alternative text. "JPL-Caltech" is refused. No credit, no photo. The credit shown is the feed's own text.
- Skipped: APOD, award stories, portraits, tables and charts. First qualifying landscape JPEG only.
- Exact hosts `assets.science.nasa.gov`, `www.nasa.gov`, `images-assets.nasa.gov`; https; every redirect checked;
  at most 600 KB; kept at the edge for 24 hours under a digest of the address, refusals too.
- On the phone: shares the queue of place photos (10 a screen, two at once, stop on 429), shown as a data URL, the
  CSP unchanged. Any failure shows the place photo, map or drawing in the same box. Text-only asks for nothing.
- Expect few qualifying photos (1 of 10 in the feed read on 2026-12-31).
- Any other "NASA/Name" is refused, so an outside or contractor photographer credited that way gets no picture.
  Residual risk: a picture by another party that the feed credits only "NASA" cannot be told apart.

### 5.3 The sheet
Superseded on 2026-12-08 by part 14: the map is drawn by Zimpost from Natural Earth shapes and
photos come through the server. The phone loads nothing from the OSM tile host or
`upload.wikimedia.org`. The sheet layout below still applies.
```
+-------------------------------------------+
| Nairobi, Kenya                       [x]  |
| [ small map, pin on Nairobi             ] |
| (c) OpenStreetMap contributors            |
| [ photo 16:9                            ] |
| Photo: J. Doe, CC BY-SA 4.0, Wikimedia    |
| Capital and largest city of Kenya ...     |
| Population 4.4 million (Wikidata, 2019)   |
| Wikipedia ->                              |
+-------------------------------------------+
```
- **Map**: Leaflet with OpenStreetMap standard tiles, attribution always visible, the app's
  Referer sent, no bulk or offline prefetch [P10]. Tiles load directly from the OSM tile host
  (the policy expects real browser requests with a Referer, so they are not proxied). Esri keyless tiles are a legal item
  (section 11). When tiles fail: "Map unavailable" and the coordinates.
- **Photo**: the page thumbnail from the Wikipedia REST summary [P11], with author and licence
  read from Wikimedia Commons `extmetadata` [P13]. If no licence is found, no photo is shown.
  The image file loads directly from `upload.wikimedia.org`; `context.js` returns only JSON.
- **Who sees what**: the OSM tile host and Wikimedia see the phone's address and which map area
  or photo was opened, as with any website. The sheet's credit line names both. No outlet host
  is contacted from the phone.
- **Facts**: the Wikipedia summary extract and Wikidata population with its date.
- Data comes through `POST /api/context` with body `{ place }`. The server sends a descriptive
  User-Agent as Wikimedia asks [P14], caches on the edge for 1 day, and the phone keeps a copy
  for 30 days.

## 6. Daily briefing (part f)

### 6.1 Summary in short words
- Once a day Zimpost prepares a short page: the top stories, each in one or two lines, with
  their outlets.
- "Listen" reads it aloud with the phone's own voice. It costs nothing and nothing leaves
  the phone.
- Images come from Wikimedia Commons with credits, never from the outlets (by default).
- AI text is off. If the owner turns it on later, it is labelled "AI note, may be wrong".

### 6.2 When
- Default 07:00 local time (owner choice 8). A PWA cannot wake itself to build it, so the
  briefing is built the first time the app opens after 07:00. No push notification.

### 6.3 Writing (no AI)
- Built from the top 5 to 8 groups after ranking: headline (verbatim, lead outlet),
  "Reported by N", one summary line, and a place link when there is one.
- Ends with a fixed line "That is today's briefing" and the time it was built (the same calm
  end as Kagi News [C5]).

### 6.4 Audio options
| Option | What | Cost | Notes |
|---|---|---|---|
| **A. Phone voice** (recommended) | `speechSynthesis` reads the written briefing | 0 | Supported in Safari on iOS since 7 [P1]. Must start from a tap. Behaviour in a Home Screen app and with the screen locked is **unverified**; slice 10b tests it on the owner's iPhone. |
| B. Outlet audio link | Links to NPR News Now [F7] and Up First | 0 | Link out only. The Up First feed says "For Personal Use Only"; playing it inside Zimpost is a legal item. |
| C. Workers AI voice | `POST /api/tts` using MeloTTS or Aura-1 on Workers AI | about 0 | 10,000 free neurons a day [P5]. MeloTTS is $0.0002 per audio minute; Aura-1 about $0.015 per 1,000 characters, roughly 6,136 neurons for a 4,500 character briefing (**inference** from the pricing page). Needs an `AI` binding in Pages. Background audio in a Home Screen app has open WebKit bugs [P2][P3]. |
| D. Paid voice service | A provider such as Amazon Polly or Google Cloud TTS | $0.54 to $4.05 a month for about 135,000 characters a month [P6][P7] | Key as a Cloudflare Pages secret the owner sets. Text goes to that provider. |
| E. AI note add-on | One AI paragraph on top of the briefing | Workers AI free tier | Off by default. Always labelled "AI note, may be wrong". |

Recommended default: **A plus B links**. No AI key, no cost, nothing leaves the phone.

### 6.5 Images
- Only Wikimedia Commons images with author and licence shown under the image (section 5.3).

## 6a. Saved articles (slice 9d)

### 6a.1 Summary in short words
- Every story has a "Save" button. Saved stories stay on the phone for good, until you remove
  them.
- Each saved story keeps the headline, outlet, date, the short summary, your own note and the
  link (owner choice, 2026-12-03). No full article text is copied.
- Zimpost looks for a copy at the Internet Archive, so the story can still be read if the outlet
  moves or deletes it.
- Asking the Internet Archive to make a new copy is a separate button, because that copy is
  public.

```
+-------------------------------------------+
| SAVED (23)             [Search] [Export]  |
|-------------------------------------------|
| Floods close main road into Nairobi       |
| Outlet A . 3 Dec 2026 . Thread: floods    |
| Heavy rain since Sunday has cut ...       |
| Your note: check before the trip          |
| [Open] [Archive copy] [Note] [Remove]     |
|-------------------------------------------|
| Central bank holds rates at 4.5%          |
| Outlet B . 2 Dec 2026 . No archive copy   |
| [Open] [Ask the Archive to save] [Note]   |
+-------------------------------------------+
```

### 6a.2 Record and storage
Saved items live in a private piece `news.saved` (kind `log`, sharing `none`). Saving, notes,
tags and removal are operations in the log, so edits on two devices merge without loss once sync
exists (PLAN 9.4).

```js
{ id: "sv-...", url: "https://...", feed: "bbc-africa", outlet: "BBC News", lang: "en",
  published: "2026-12-03T05:10:00Z", saved: "2026-12-03T07:42:00Z",
  title: "...",            // verbatim, in the original language
  summary: "...",          // the same ~200 characters the card showed
  titleEn: null, summaryEn: null, translatedBy: null,   // kept when translated (6d)
  thread: "th-...", tags: [], note: "",
  archive: { state: "unchecked", url: null, at: null, checked: null } }
```

- `archive.state` is `unchecked`, `found` (a Wayback copy exists), `none` (no copy when checked)
  or `off` (lookup turned off).
- The 14 day story limit (4.2) never removes a saved item. Only the owner's tap removes one, with
  an Undo for 10 seconds.
- Storage changes are additive only; an update never drops or rewrites saved items.
- On the first save the app asks for persistent storage (`navigator.storage.persist()`), and
  Settings shows whether it was granted.
- "Export saved" writes a Markdown file and a JSON file; "Import" reads the JSON back. Safari can
  still clear site data (T10), so the export is the backup until sync (slice 17).

### 6a.3 Internet Archive copy
- **Lookup (default on, owner choice 11)**: on save, the phone sends `POST /api/archive` with
  body `{ url }`. The Function calls the Wayback availability API
  (`archive.org/wayback/available?url=`), which answers with the closest copy
  (`archived_snapshots.closest` with `url`, `timestamp`, `status`) or an empty object [A1]. The
  phone stores the copy's address. An item marked `none` is checked once more after 24 hours,
  then only on a tap.
- **Who learns what**: the Internet Archive sees the article address coming from Cloudflare, not
  from the phone. It still learns that someone checked that page, so the first save shows a
  one-time note, and the lookup can be turned off (T16). The address never goes in a Zimpost URL
  or a log.
- **Ask the Archive to save (explicit tap only)**: opens `https://web.archive.org/save/<url>`,
  the Archive's own page, in Safari. Before it opens, a sheet says: "This asks the Internet
  Archive to keep a public copy of this page. Anyone can see that it was saved." Zimpost never
  calls Save Page Now from its server: whether it works without an account, and its limits, could
  not be confirmed on 2026-12-03 (the API document did not load) [A2]. The next lookup picks up
  the new copy.
- The outlet's own page is always the first link; the archive copy is the second.

## 6b. Story threads, timelines and background (slice 10c)

### 6b.1 Summary in short words
- A **thread** is one story that goes on for days or weeks, such as a war, an election or a
  trial. Today's group (section 2) is one step in it.
- Open a thread to see a **timeline**: each step, oldest first, with how many outlets reported
  it.
- **Connected stories** are other threads that name the same places, people or organisations.
  The shared names are shown as the reason. Zimpost says "may be related", never "caused by".
- **Background** explains what you need to know: short Wikipedia summaries of the main places,
  people and organisations, dated facts from Wikidata, and the thread's own earlier steps.
- **Follow** a thread to keep it near the top and keep its timeline for longer.

```
+-------------------------------------------+
| Thread: Kenya floods            [Follow]  |
| 9 days . 14 outlets . 4 countries         |
|-------------------------------------------|
| TIMELINE                                  |
| 25 Nov  Heavy rain warning issued    (2)  |
| 28 Nov  Rivers burst banks in west   (5)  |
| 01 Dec  Government declares disaster (7)  |
| 03 Dec  Main road into Nairobi shut  (4)  |
|-------------------------------------------|
| BACKGROUND                                |
| Kenya: country in East Africa ...         |
|   From Wikipedia, CC BY-SA ->             |
| Key dates (Wikidata): ...                 |
|-------------------------------------------|
| CONNECTED (may be related)                |
| Somalia drought aid                       |
|   shares: Kenya, World Food Programme     |
+-------------------------------------------+
```

### 6b.2 Building threads on the phone
- Inputs: the groups from 2.2 with their names, places and English words (the translated text
  for foreign stories, 6d).
- A group joins a thread when it shares at least two names or places with the thread's steps of
  the last 7 days, and word overlap is 0.15 or more. This is looser than grouping (0.3 within
  36 hours) on purpose. Slice 10c tunes both numbers on a saved 14 day fixture and records the
  hits and misses in the PR.
- A group belongs to at most one thread. The thread title is the headline of its first group;
  the owner can rename it.
- The thread index keeps one small row per step (date, lead headline, outlet count, link, group
  id) for 90 days, and for good for followed threads and threads that hold a saved story. Full
  stories still go after 14 days (4.2).
- Storage: the thread index in the cache; followed, muted and renamed threads in the private
  piece `news.prefs`.

### 6b.3 Connections
- Two threads are shown as connected when they share at least two names or places, or one name
  that is not a country (a country alone is too broad).
- The line always shows the shared names ("shares: Sudan, UN Security Council"). No connection
  is shown without its reason.
- At most 3 connections per thread, the ones with the most shared names first.

### 6b.4 Background
- Names come from the place list (section 5) plus the capitalised name runs of the thread. Only
  the top 3 names of a thread are looked up, and only when the owner opens Background.
- `POST /api/context` grows from `{ place }` to `{ name, kind }`. The Function finds the name in
  Wikidata (`wbsearchentities`), reads the English Wikipedia summary, and returns the
  description, the extract, the link and up to 5 dated Wikidata facts (for example inception,
  start of an event, office holder) with their dates. Same caches as 5.3 (1 day edge, 30 days
  phone).
- The Wikipedia description is shown so a wrong match is easy to spot, with a "Not this" button
  that hides it for that thread.
- Credit line: "From Wikipedia, CC BY-SA" with the article link. Wikidata facts are CC0 (to
  confirm, [P12]).
- No AI text by default (decision 31). An "AI note, may be wrong" stays a later owner choice
  (PLAN widget 4).

## 6c. Compare coverage and trust facts (slice 9f)

### 6c.1 Summary in short words
- No trust score (owner choice, 2026-12-03). Zimpost shows the facts and you judge.
- **Compare**: every outlet's headline side by side, with its country, owner and funding.
- **Words only some outlets use** are marked, for example "militants" against "fighters", or
  "killed" against "died".
- **Numbers that differ** are listed with their outlets, for example "12 killed" and
  "15 killed".
- **Coverage facts**: how many outlets and countries, which kinds of funding, who reported first,
  and whether several outlets seem to carry the same wire report.

The sketch uses placeholder outlets; real outlets and words appear only from real feeds.

```
+-------------------------------------------+
| [Story] [Compare] [Timeline] [Background] |
|-------------------------------------------|
| 5 outlets . 4 countries . 2 translated    |
| Funding: 2 public, 1 state controlled,    |
|          2 commercial                     |
| First: Outlet C at 06:10                  |
| 2 of these likely carry one wire report   |
|-------------------------------------------|
| HOW OUTLETS DESCRIBE IT                   |
| Outlet A (UK, public)                     |
|   Strike kills 12 in city centre          |
| Outlet C (Qatar, state funded)            |
|   [Massacre] kills 15 in city centre      |
| Outlet D (country X, state controlled)    |
|   translated . [Original]                 |
|   Forces [neutralise] armed [cell]        |
|-------------------------------------------|
| NUMBERS THAT DIFFER                       |
|   12 killed: A, B . 15 killed: C          |
| ONLY SOME OUTLETS MENTION                 |
|   "ceasefire": A, B                       |
+-------------------------------------------+
```

### 6c.2 How it is worked out (on the phone, no AI)
- **Side by side**: every story in the group, lead first, each with outlet, country, owner,
  funding and time from the label sheet. Translated headlines show the English text with the
  original one tap away (6d).
- **Words only some outlets use**: after normalising (2.2 step 1), a content word or two-word
  phrase in one headline that no other headline in the group uses is marked, at most 3 per
  headline. Stop words are dropped per language. The tap text says: "Only this outlet used this
  word in its headline. It may be a choice of words, or a detail the others left out."
- **Numbers that differ**: a number with the word after it ("12 killed", "4.5%", "$2 billion")
  is read from the headline and summary. When the same word comes with different numbers in
  different outlets, the list shows each number with its outlets.
- **Only some outlets mention**: names (2.2 step 2) and quoted phrases that appear in fewer than
  half of the outlets of a group of 3 or more.
- Feeds give only the headline and about 200 characters, so the view always says: "Based on
  headlines and summaries only. Read the full articles for the whole picture."
- Wording rules: the screen never says "spin", "bias", "false", "true" or "verified". The
  section title is "How outlets describe it". A guard in slice 9f fails the build if those words
  appear in news widget strings.

### 6c.3 Coverage facts
| Fact | Worked out from |
|---|---|
| Outlets and countries | Group members (2.2), counted by outlet; country from the catalogue |
| Funding mix | Catalogue `funding`: public, state controlled, state funded, commercial, non-profit, primary source |
| First report | Earliest publish time in the group |
| Likely one wire report | Two summaries with word overlap of 0.8 or more, or both crediting the same agency (Reuters, AP, AFP, dpa) in their text |
| Updates and corrections | Labels from 2.3 |
| Languages | Catalogue `lang`, for example "3 languages, 2 translated" |

- The label sheet (1.3) gains `funding` and `fundingSource` (a link and the date checked). Until
  a link is found the field says **unverified**.
- "Reported by N" counts independent reports: outlets that likely carry the same wire report
  count once. The tap text says how many were merged.

## 6d. Many sides: foreign sources and translation (slice 9e)

### 6d.1 Summary in short words
- Zimpost adds outlets from the countries in the news, in their own languages, so you see how
  each side reports a story.
- Their headlines and summaries are machine translated into English. The original is always one
  tap away.
- Every translated line says so: "Translated from Hebrew by machine".
- Outlets run by a government can be included, labelled "State controlled", so you see the
  official line without mistaking it for independent reporting (owner choice 10).
- You choose the languages and the outlets.

```
+-------------------------------------------+
| Floods close main road into Nairobi       |
| Outlet E (Israel) . 2 h                   |
| Translated from Hebrew by machine         |
|                 [English] [Original] [Both]|
| Heavy rain since Sunday has cut ...       |
|-------------------------------------------|
| [Both] adds the Hebrew headline under the |
| English one, right to left, with lang=he  |
+-------------------------------------------+
```

### 6d.2 Two kinds of foreign voices
- **In-country outlets** publish in the country they report on, in its language. These are the
  "other side" voices.
- **International services in other languages**, such as BBC Persian or DW Arabic, are UK and
  German public broadcasters writing for a foreign audience. Useful, but not the local view. The
  label sheet says "International service of BBC (UK)".

### 6d.3 Candidate feeds
Each feed below answered HTTP 200 with an RSS root in a curl check on 2026-12-03. Funding is from
general knowledge and is **unverified** until slice 9e adds a source link for each, as in 1.2.

| Id prefix | Outlet | Country | Lang | Kind | Funding (unverified) | Feed |
|---|---|---|---|---|---|---|
| `lemonde` | Le Monde | France | fr | in-country | commercial | `www.lemonde.fr/rss/une.xml` |
| `spiegel` | Der Spiegel | Germany | de | in-country | commercial | `www.spiegel.de/schlagzeilen/index.rss` |
| `tsch` | Tagesschau (ARD) | Germany | de | in-country | public | `www.tagesschau.de/xml/rss2` |
| `elpais` | El Pais | Spain | es | in-country | commercial | `feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada` |
| `ynet` | Ynet | Israel | he | in-country | commercial | `www.ynet.co.il/Integration/StoryRss2.xml` |
| `haaretz` | Haaretz | Israel | he | in-country | commercial | `www.haaretz.co.il/srv/htz---all-articles` |
| `ajar` | Al Jazeera Arabic | Qatar | ar | regional | state funded | `www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9` |
| `upravda` | Ukrainska Pravda | Ukraine | uk | in-country | commercial | `www.pravda.com.ua/rss/` |
| `meduza` | Meduza | Latvia (Russian, in exile) | ru | independent, in exile | unverified | `meduza.io/rss/all` |
| `tass` | TASS | Russia | ru | in-country | state controlled | `tass.ru/rss/v2.xml` |
| `xinhua` | Xinhua | China | zh | in-country | state controlled | `www.xinhuanet.com/politics/news_politics.xml` |
| `irna` | IRNA | Iran | fa | in-country | state controlled | `www.irna.ir/rss` |
| `aa` | Anadolu Agency | Turkey | tr | in-country | state run | `www.aa.com.tr/tr/rss/default?cat=guncel` |
| `nhk` | NHK | Japan | ja | in-country | public | `www3.nhk.or.jp/rss/news/cat0.xml` |
| `bbcfa`, `bbcar`, `bbcru`, `bbcuk`, `bbctr`, `bbces`, `bbczh` | BBC Persian, Arabic, Russian, Ukrainian, Turkce, Mundo, Chinese | UK | fa, ar, ru, uk, tr, es, zh | international service | public | `feeds.bbci.co.uk/{persian,arabic,russian,ukrainian,turkce,mundo,zhongwen/simp}/rss.xml` |
| `dwru`, `dwar`, `dwde` | DW Russian, Arabic, German | Germany | ru, ar, de | international service | public | `rss.dw.com/xml/rss-{ru,ar,de}-all` |
| `f24fr`, `f24ar`, `f24es` | France 24 French, Arabic, Spanish | France | fr, ar, es | international service | public | `www.france24.com/{fr,ar,es}/rss` |
| `rfi` | RFI | France | fr | international service | public | `www.rfi.fr/fr/rss` |

Not usable on 2026-12-03: Kan (Israel's public broadcaster) answered 403; TRT World answered
404; DW Ukrainian answered 200 but no feed root was seen, so it is **unconfirmed**. RFE/RL
answered with RSS, but its language and section were not checked, so it is not listed.

- Some outlets have paywalls (Haaretz is one). The label sheet says "Paywall" once that is
  checked for each outlet.
- The default set stays small: for each of the owner's places, up to 2 in-country outlets,
  picked in Settings. Every feed goes through the same allowlist (`functions/_lib/feeds.js`),
  now with a `lang` field.

### 6d.4 Translation options (researched 2026-12-03)
Need: the headline and the ~200 character summary of every foreign story, because grouping
(2.2), places and search run on English words. Volume: about 200 items a day at about 300
characters, so about 1.8 million characters a month (**estimate**). The facts below come from
the pages in section 12 ([X1] to [X12]) as read on 2026-12-03; each slice re-checks the one it
uses.

| Option | Free allowance | Account or card | Runs where | Quality and languages | Fit |
|---|---|---|---|---|---|
| A. Cloudflare Workers AI `m2m100-1.2b` | 10,000 neurons a day; 31,050 neurons per million tokens in, the same out [X1]. About 37,000 to 56,000 neurons a month for 1.8M characters (**inference**), against about 300,000 | The Cloudflare account Zimpost already has, plus an `AI` binding | Server (Pages Function), so every phone | Fair: a 2020 model, weaker than DeepL or Google. Cloudflare's page does not list languages; he, fa, uk **unverified** (the upstream model covers 100 languages) [X2] | Covers the volume; no new company |
| B. Azure AI Translator F0 | 2,000,000 characters a month [X3] | Azure account with phone and a card at sign-up [X3] | Server, key as a Pages secret | Strong; he and fa **unverified** on its language page | Covers the volume, only just; a new company |
| C. DeepL API Free | 500,000 characters a month [X4] | Card **unverified** | Server, key as a Pages secret | Best quality here; he, tr, uk confirmed; fa **unverified** | Too small for everything; fits headlines only |
| D. Google Cloud Translation | 500,000 characters a month as a credit, then $20 per million [X5] | Billing account | Server | Strong | Too small; bills above the credit |
| E. Amazon Translate | 2,000,000 a month, first 12 months only [X6] | AWS account | Server | Good | Free for one year only |
| F. Chrome Translator API | Free, on the device | None | Desktop Chrome 138 and later; not on phones; no Persian [X7] | Good | Not on the iPhone |
| G. On-device WASM (Bergamot, Firefox Translations) | Free | None | Phone, in theory | Good; about 21 to 35 MB per language pair and direction [X8]; iPhone memory and speed **unverified** | Later, as an offline option |
| H. MyMemory | 5,000 characters a day; 50,000 with an email in each request [X9] | None | Server | Uneven | Too small; the email would be personal data in a URL |
| I. LibreTranslate | Hosted service needs a key; self-hosting needs a server [X10] | Key or a server | Not on Pages Functions | Fair | Needs a server Zimpost does not have |
| J. Unofficial Google or Lingva endpoints | None stated | None | Server | Good | Terms risk; not used (legal item 14) |
| K. GDELT | Free | None | Server | GDELT translates 65 languages for its own search; no translated title field is documented [F6] [X11]. Whether `title` comes back in English was not tested (rate limited on 2026-12-03) | Search, not translation |

Also free and outside Zimpost: when the owner opens a foreign outlet's page, Safari's own
Translate (address bar menu) can translate the whole page. The link sheet mentions it. Safari itself offers no translation API to web pages, and WebKit has
given no public signal on one [X12] (**unverified** on WebKit's own status page).

**Chosen (owner choice 9, decided 2026-12-04)**: A, Workers AI `m2m100-1.2b`. It is the
only free option that covers the volume, works on the iPhone through the server, adds no new
company, and sends only public news text. Quality is the risk, so the **first step of slice 9e**
is a test: 20 real headlines per language, and the owner marks 10 of them per language as
"understandable" or not. A language under 7 of 10 moves to option C (DeepL Free, headlines
only, if it needs no card) or shows the original only, with the Safari Translate hint. The
provider sits behind one module, `functions/_lib/translate.js`, so a later change touches one
file.

### 6d.5 How translation runs
- `POST /api/translate` with body `{ feed, ids }`, at most 40 ids. The Function reads that feed
  from its own 15 minute cache (the same fetch as `news.js`), finds the items by id (a hash of
  link and title), and translates only their headline and trimmed summary. It never translates
  text sent by the phone (T14).
- Each translation is cached at the edge (Cache API, a synthetic key per provider, model and
  item hash) for 7 days, and on the phone with the story. Saved items keep their translation for
  good (6a.2). No KV is needed.
- Answer per item: `{ id, titleEn, summaryEn, provider, model, from }`.
- Grouping, places, threads and search use `titleEn` and `summaryEn`. The screen shows them
  labelled, with the original one tap away. Original text carries its `lang` attribute and
  `dir="auto"`, so Hebrew, Arabic and Persian read right to left.
- If translation fails, or the day's free allowance is used up, the story shows in its own
  language with "Not translated today" and still links out. It is not grouped with English
  stories that day.
- On translated headlines, "words only some outlets use" (6c) are marked on the English text,
  and the tap text adds "in the translation", since the machine may choose other words than the
  outlet did (T15).

## 6e. Your controls

### 6e.1 Summary in short words
- Every part of the news card can be turned on or off, or made bigger or smaller.
- A story opens as a sheet with tabs: Story, Compare, Timeline, Background.
- Your choices stay on the phone, in `news.prefs`.

```
+-------------------------------------------+
| Floods close main road into Nairobi  [x]  |
| [Story] [Compare] [Timeline] [Background] |
|-------------------------------------------|
| Reported by 4 in 3 countries . 1 transl.  |
| Heavy rain since Sunday has cut ...       |
| Part of thread: Kenya floods (day 9) ->   |
|-------------------------------------------|
| [Save] [Follow] [More] [Less] [Why?]      |
+-------------------------------------------+
```

| Control | Where | Choices (default first) |
|---|---|---|
| Depth | Card settings | Headlines and summary; Headlines only; Story mode (tabs open by default) |
| Amount | Card settings | 20 stories before "done for today"; 10; 40 |
| Story tabs | Card settings | Compare, Timeline, Background, Connected: each on or off |
| Sources | Settings, Sources | Each outlet on or off, grouped by country; "Add outlets from my places" |
| Languages | Settings, Sources | Each language on or off; show English, Original or Both |
| State controlled outlets | Settings, Sources | Shown with the label (owner choice 10); hidden |
| Topics and places | Story sheet | More, Less, Hide source (section 3) |
| Threads | Thread view | Follow, rename, mute |
| Archive lookup | Settings, Saved | On (owner choice 11); off |
| Saved | Saved view | Search; filter by outlet, thread or tag; sort by date saved or published; export, import |

## 7. Server (part g)

### 7.1 Summary in short words
- A few small server functions fetch feeds and look things up for the phone.
- They only talk to sites on a fixed list, only answer Zimpost (app key), and keep no record of
  what was asked.
- Stories are grouped on the phone, not on the server. This needs no extra Cloudflare service.

### 7.2 Functions
All use the shared guard in `functions/_lib/guard.js`: POST only, `X-App-Key` checked against
`env.APP_KEY`, host allowlist, response capped at 1 MB, 8 second upstream timeout, and no
logging of request or response bodies.

| Function | Body | Upstream | Edge cache |
|---|---|---|---|
| `functions/api/news.js` | `{ feeds: [ids] }`, at most 12 ids | Catalogue feeds only (`functions/_lib/feeds.js`) | 15 min per feed, Cache API with a synthetic key URL per feed id [P8] |
| `functions/api/places.js` | `{ place, days }` | GDELT DOC 2.0 | 15 min |
| `functions/api/search.js` | `{ q, topic, place, days }` | GDELT DOC 2.0 | 5 min |
| `functions/api/context.js` | `{ place }`, or `{ name, kind }` for Background (6b.4) | Wikipedia REST, Wikidata, Commons | 1 day |
| `functions/api/translate.js` | `{ feed, ids }`, at most 40 ids; items the server fetched itself, never text from the phone (6d.5) | Provider behind `functions/_lib/translate.js` (owner choice 9) | 7 days per item, Cache API |
| `functions/api/archive.js` | `{ url }`, the link of a catalogue story the owner saved (6a.3) | Wayback availability API only | 1 day |
| `functions/api/tts.js` | `{ text }` | Workers AI or a paid provider | none; only if option C or D is chosen |
| `functions/api/fx.js` | `{ base }` | open.er-api.com | 12 h |

`news.js` answers `[{ id, fetchedAt, status, xml }]`. The phone parses the XML with
`DOMParser`, reads text with `textContent`, and never inserts feed HTML.

### 7.3 Where grouping runs
| Option | How | Cost and limits | Verdict |
|---|---|---|---|
| **A. On the phone** | Phone fetches feeds through `news.js`, groups and ranks locally | No extra service. CPU on the iPhone. | **Recommended** |
| B. Cron Worker plus KV | A separate Worker runs every 15 minutes, groups, writes to KV | Pages Functions have no Cron Triggers, so a second Worker is needed [P9]. 96 KV writes a day is within the free 1,000 [P4]. The free 10 ms CPU per request is likely too little for 400 stories, which may force Workers Paid ($5 a month) [P9]. | Later, only if A is too slow |
| C. On every request at the edge | `news.js` groups before answering | Same CPU limit as B, repeated per request | Not recommended |

Target for option A: grouping 400 stories in under 300 ms on the owner's iPhone, measured in
slice 9b. If it fails, slice 9b records the number and option B becomes an owner decision.

## 8. Look (part h)

### 8.1 Summary in short words
- Calm and plain, like the BBC and NPR apps: lots of white space, clear headlines, small grey
  details.
- Uses the Zimpost logo colours. Red is never the main colour.

### 8.2 Rules
- The news group uses the "world" colour from the logo palette (sky blue, PLAN decision 29).
- Headlines in `ui-serif` at 17 px (owner choice 5); details in the system sans at 13 px with
  tabular numerals for times and counts.
- The outlet and time line sits above the summary so the source is read first.
- "Single source so far" is an outlined pill; "Reported by N" is plain text.
- No red. A "New" chip is neutral grey. Orange is used only for the Play button.
- Images 16:9 with the credit line under the image, never on top of it.
- Contrast at least 4.5:1, tap targets at least 44 px, and no motion when the phone asks for
  reduced motion.

## 9. Threats and guards (part i)

### 9.1 Summary in short words
- The list below is what could go wrong and what stops it.

| # | Threat | Guard |
|---|---|---|
| T1 | The server is used as an open proxy | Feed id allowlist, host allowlist, app key, POST only, size cap |
| T2 | Personal values (places, searches) in URLs or logs | POST bodies only to Zimpost; no body logging; check.py secrets guard |
| T3 | Search terms reach GDELT | Only on "Search all news"; first-use note; owner choice 7 can turn it off |
| T4 | Hostile feed content (script, tracking pixels, bad links) | `DOMParser`, `textContent` only, no `innerHTML`; links must be https and on the outlet's own domain. NASA photos are picked on the server with a regular expression, exact hosts and a fail-closed credit check (5.3a) |
| T5 | A fake feed pretends to be an outlet | Feeds come only from the catalogue URLs; the label sheet shows the feed URL host |
| T6 | "Reported by N" read as "true" | Wording in 2.4; no "verified" word anywhere; wire copies count once (6c.3) |
| T7 | AI text read as fact | AI off by default; label "AI note, may be wrong" |
| T8 | Rights of outlets and photographers | Safe default (1.4); credits on every image; section 11 |
| T9 | Third-party tracking through images or audio | Publisher images off (NASA photos come through the server, 5.3a); no outlet scripts. Superseded 2026-12-08: nothing loads from a third-party host (14.4, T20) |
| T13 | A future Content Security Policy blocks maps or photos | Superseded 2026-12-08: the CSP in `site/_headers` exists and stays strict; maps are self-drawn and photos arrive as data URLs (14.4) |
| T10 | Stories, saved items and preferences lost when Safari clears storage | Stories are re-fetchable; saved items are not, so: `navigator.storage.persist()` on the first save, "Export saved" (Markdown and JSON) with import, additive storage changes only, never lost by an update (6a.2); `news.prefs`, `news.saved` and `news.threads` are normal pieces under the PLAN 9.4 storage and sync rules; Safari eviction risk per [P15] |
| T11 | Voice note audio leaves the phone | Recording stays in the piece; keyboard dictation is the owner's iOS setting |
| T12 | Upstream rate limits (GDELT 1 per 5 s, Wikimedia etiquette) | Edge caches in 7.2; plain "try again" messages |
| T14 | `translate.js` used as a free translation proxy for any text | Only catalogue feed ids; only items the server fetched itself, found by id; at most 40 per call; app key; no text field in the body |
| T15 | A machine translation read as the outlet's own words | "Translated from X by machine" on every translated line; original one tap away; word marks on translations say "in the translation" (6d.5) |
| T16 | The archive lookup shows what the owner reads | Only saved links, only by POST through `archive.js`, so the Archive sees Cloudflare, not the phone; first-use note; can be turned off; "Ask the Archive to save" is a separate tap with a public-copy warning (6a.3) |
| T17 | "Connected" or a thread read as cause and effect, or a wrong Wikipedia match | "May be related" wording, shared names always shown (6b.3); Wikipedia description shown with "Not this" (6b.4) |
| T18 | A funding or "state controlled" label is wrong or out of date | Every label carries its source link and checked date, or says **unverified**; the label sheet links the source (1.3, 6c.3) |
| T19 | "Compare" read as a verdict on an outlet | No "spin", "bias", "true" or "false" words, guarded in slice 9f; "based on headlines and summaries only" line (6c.2) |

## 10. Voice notes and budget

### 10.1 Voice notes (slice 8b)
Summary in short words: a microphone button in Notes records a short note. It plays back on
the phone. For text, use the keyboard's dictation button.

- Recording with `MediaRecorder`. Safari records `audio/mp4` (AAC) [P16]; `audio/webm` is
  reported from iOS 18.4 (**unverified**). Pick the type with `MediaRecorder.isTypeSupported`.
- The audio Blob is stored in the note piece. Cap: 10 minutes per recording.
- In a Home Screen app the microphone permission is asked again on each launch (WebKit bug
  215884 [P3]), and a forum thread reports recording failing after the app is reopened
  (Apple forum 797987). **First step of slice 8b**: on the owner's iPhone, record, stop, close
  the app, reopen, record again. If it fails, the slice stops and reports.
- Transcription options:
  - **Keyboard dictation** (recommended): the owner taps the iOS keyboard microphone in the
    note's text field. No code. Whether audio goes to Apple depends on the owner's iOS
    settings (**inference**; a legal item in section 11).
  - `webkitSpeechRecognition`: partial support in Safari from iOS 14.5 [P1]; **unverified** in
    a Home Screen app; a legal item.
  - On-device Whisper (tiny model about 41 MB): later, only if the owner asks.

### 10.2 Budget (slice 15, port from Mekonging)
Summary in short words: the same budget log as Mekonging, without the travel parts.

Read in Mekonging (file list and entry points only):
- `js/budget-ui.js` (315 lines): `EXP_CATS`, custom categories (up to 6), `expCatPicker`,
  `frequentExpenseTitles`, `expTitlePicker`, `expenseAddCard`, `budgetTarget`, `fmtLogDate`,
  `budgetLogRow`.
- `js/screens/budget.js` (489 lines): `budgetSummaryCard` (donut), `budgetFxCard`,
  `budgetTrendCard`, the target editor, withdrawals, `expensesScreen`.
- `js/currency.js` (160 lines): rates from open.er-api.com, `convert`.
- `js/recap-spend.js` (30 lines).

Port: quick add, categories with custom ones, frequent titles, donut, trend, monthly or daily
target, currency choice and convert.
Leave out: trip span, cash withdrawals and ATM fees, country defaults, price annotations.
Server: `POST /api/fx` with a 12 hour edge cache. Storage: a `log` piece with amounts in integer
minor units (cents). Not a bank connection and not financial advice.

## 10a. Done criteria per slice (part j)
Summary in short words: each slice is done only when it is seen working on the owner's iPhone
and the checks are green. The full entries are in PLAN section 10.

| Slice | Done when |
|---|---|
| 8b Voice notes | Record, stop, reopen the app, record again works on the owner's iPhone; playback works; a 10 minute cap stops recording |
| 9 News core | The card shows stories from at least 3 outlets through `news.js`; each chosen place shows real headlines through `places.js`; a feed id outside the allowlist gets 400; no request body in logs; label sheet shows owner and corrections link |
| 9b Verification and ranking | On the saved fixture, grouping hits and misses are recorded; "Reported by N" and "Single source so far" show; More, Less and Why work and survive a reload; 400 stories group in under 300 ms on the iPhone (or the number is recorded) |
| 9c Search | Phone search returns results in under 100 ms on 3,000 items; filters work; live search goes by POST and shows the GDELT note once; rate limit message shows |
| 10 Place context and maps | A place link opens the sheet with map, credited photo and facts; no licence means no photo; "Map unavailable" shows when tiles fail |
| 10b Daily briefing | Built on the first open after 07:00; "Listen" reads it with the phone voice from a tap, tested in the Home Screen app; no AI text unless the owner turned it on, and then labelled |
| 9d Saved articles | Save, note, remove with Undo, search and export work; a saved item survives the 14 day limit, a reload and an app update; persistent storage is requested and its state shown; the archive lookup goes by POST, stores `found` or `none`, and can be turned off; "Ask the Archive to save" opens only after the public-copy sheet |
| 9e Foreign sources and translation | The 20 headline test per language is recorded in the PR with the owner's marks; foreign stories show English with "Translated from X by machine" and the original, right to left where needed; `translate.js` refuses text, unknown feeds and more than 40 ids; a repeat call is served from cache; with translation failing, stories show in the original with "Not translated today"; every new feed's funding has a source link or says unverified |
| 9f Compare coverage | Compare shows each outlet's headline with country, owner and funding; word marks, differing numbers and coverage facts match a saved fixture; wire copies count once; the word guard fails the build on "spin", "bias", "true", "false" or "verified" in news strings |
| 10c Threads and background | Thread joins on the 14 day fixture are recorded in the PR; the timeline shows dated steps oldest first; connections show their shared names; Background loads only on tap, shows the Wikipedia description and credit, and "Not this" hides a wrong match; Follow keeps a thread past 90 days |
| 15 Budget | Quick add, categories, donut, trend and target work; amounts are stored as integers; `fx.js` cached 12 h; values survive a reload |

## 11. Legal questions (for the internal legal contact)
Not answered here. Each item blocks only the feature named.
1. Showing headline, a short summary and a link from each catalogue outlet's RSS (slice 9).
2. Showing publisher images from feeds (owner choice 4).
3. Playing outlet audio (NPR News Now, Up First) inside the app instead of linking out (10b).
4. Reading outlet headlines and summaries aloud with the phone voice or a server voice (10b).
5. The Guardian Open Platform non-commercial key (later source).
6. Esri keyless map tiles versus OpenStreetMap only (slice 10). Moot since 2026-12-08: no tiles
   are used (14.2 W2).
7. GDELT terms for showing search results (slice 9c).
8. Using third-party bias or reliability ratings (not planned).
9. Voice audio sent to Apple by keyboard dictation or `webkitSpeechRecognition` (slice 8b).
10. Keeping saved headlines, summaries and translations on the phone for good, and exporting them (9d).
11. Looking up Internet Archive copies of saved links, and the "Ask the Archive to save" link (9d).
12. Terms of each foreign feed in 6d.3, including state-run outlets (9e).
13. Machine translating outlet headlines and summaries and showing the translation, and the
    chosen provider's terms for that use (9e).
14. Unofficial Google Translate or Lingva endpoints (not planned; listed so nobody adds them).
15. Wikipedia text and Wikidata facts in the thread Background, with credit (10c).

## 12. Sources
Checked 2026-12-03. Method note: some BBC pages blocked automated reading and some NPR pages
timed out; facts from those outlets rest on the linked pages and are marked where they matter.

Feeds and outlets:
- [F1] BBC sharing terms: https://www.bbc.co.uk/usingthebbc/terms/can-i-share-things-from-the-bbc/ ;
  BBC feeds list: https://www.bbc.com/news/10628494 ; corrections:
  https://www.bbc.co.uk/contact/complaints/corrections-and-clarifications
- [F2] NPR terms: https://www.npr.org/about-npr/179876898/terms-of-use ; rights:
  https://www.npr.org/about-npr/179881519/rights-and-permissions-information ; corrections
  feed: https://feeds.npr.org/corrections/rss.xml
- [F3] Reuters RSS removed: https://tildes.net/~tech/pwe/reuters_removes_rss_feeds
- [F4] AP RSS (403 on the check date): https://apnews.com/rss
- [F5] Guardian Open Platform access: https://open-platform.theguardian.com/access/
- [F6] GDELT DOC 2.0 API: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
- [F7] NPR News Now: https://www.npr.org/series/500005/npr-news-now
- [F8] CBC feeds: https://www.cbc.ca/rss/
- [F9] DW: https://rss.dw.com/xml/rss-en-top
- [F10] France 24: https://www.france24.com/en/rss
- [F11] WHO: https://www.who.int/rss-feeds/news-english.xml
- [F12] The Conversation: https://theconversation.com/global/articles.atom

Comparable apps (patterns only):
- [C1] Google News Full Coverage: https://blog.google/products/news/get-full-news-story-full-coverage-search/ ;
  stories like this: https://support.google.com/googlenews/answer/9005749
- [C2] Ground News rating system: https://ground.news/rating-system
- [C3] Apple News: https://www.apple.com/apple-news/
- [C4] Particle: https://techcrunch.com/2024/11/12/particle-launches-an-ai-news-app-to-help-publishers-instead-of-just-stealing-their-work
- [C5] Kagi News: https://blog.kagi.com/kagi-news
- [C6] NewsBlur intelligence trainer: https://newsblur.com/features/intelligence-training
- [C7] BBC News app: https://apps.apple.com/gb/app/bbc-news/id377382255
- [C8] NPR app (NPR One folded into the NPR app): https://www.npr.org/about-npr/1218775096/npr-unifies-mobile-app-experience-for-listeners-sunsets-npr-one-app

Platform:
- [P1] speechSynthesis support: https://caniuse.com/speech-synthesis ; speech recognition:
  https://caniuse.com/speech-recognition
- [P2] WebKit bug 198277 (audio in Home Screen apps): https://bugs.webkit.org/show_bug.cgi?id=198277
- [P3] WebKit bugs 295518 and 215884: https://bugs.webkit.org/show_bug.cgi?id=295518 ,
  https://bugs.webkit.org/show_bug.cgi?id=215884
- [P4] Workers KV limits: https://developers.cloudflare.com/kv/platform/limits/
- [P5] Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- [P6] Amazon Polly pricing: https://aws.amazon.com/polly/pricing/
- [P7] Google Cloud TTS pricing: https://cloud.google.com/text-to-speech/pricing
- [P8] Workers Cache API: https://developers.cloudflare.com/workers/runtime-apis/cache/
- [P9] Workers limits: https://developers.cloudflare.com/workers/platform/limits/ ; Pages
  Functions: https://developers.cloudflare.com/pages/functions/
- [P10] OSM tile policy: https://operations.osmfoundation.org/policies/tiles/
- [P11] Wikipedia REST API: https://en.wikipedia.org/api/rest_v1/
- [P12] Wikidata data licence (CC0): to confirm at slice 10
- [P13] Commons API: https://commons.wikimedia.org/w/api.php
- [P14] Wikimedia User-Agent policy: https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy
- [P15] WebKit storage policy: https://webkit.org/blog/14403/updates-to-storage-policy/
- [P16] WebKit MediaRecorder: https://webkit.org/blog/11353/mediarecorder-api/

Translation (checked 2026-12-03):
- [X1] Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- [X2] Workers AI m2m100-1.2b: https://developers.cloudflare.com/workers-ai/models/m2m100-1.2b/
- [X3] Azure AI Translator pricing: https://azure.microsoft.com/en-us/pricing/details/translator/
- [X4] DeepL API Free: https://support.deepl.com/hc/en-us/articles/360021200939-DeepL-API-Free
- [X5] Google Cloud Translation pricing: https://cloud.google.com/translate/pricing
- [X6] Amazon Translate pricing: https://aws.amazon.com/translate/pricing/
- [X7] Chrome Translator API: https://developer.chrome.com/docs/ai/translator-api
- [X8] Firefox Translations (Bergamot): https://firefox-source-docs.mozilla.org/toolkit/components/translations/resources/01_overview.html ;
  models: https://github.com/mozilla/firefox-translations-models
- [X9] MyMemory limits: https://mymemory.translated.net/doc/usagelimits.php
- [X10] LibreTranslate: https://docs.libretranslate.com/
- [X11] GDELT results translation: https://blog.gdeltproject.org/automatic-results-translation-added-to-fulltext-search-api/
- [X12] blink-dev thread on the Translator API (WebKit position): https://groups.google.com/a/chromium.org/g/blink-dev/c/eCE8jIW2auo

Internet Archive (checked 2026-12-03):
- [A1] Wayback availability API: https://archive.org/help/wayback_api.php
- [A2] Using the Wayback Machine (Save Page Now): https://help.archive.org/help/using-the-wayback-machine/ .
  The Save Page Now API document and web.archive.org did not load for automated reading, so its
  limits and sign-in needs are **unverified**.

## 13. Owner choices
The rich news choices of 2026-12-08 are in 14.8.
Decided by the owner on 2026-12-03: the recommended option for every item below (PLAN decisions
30 and 31). The options are kept for the record.
1. **Build order**: the proposed order after the calendar slices (notes and voice notes,
   budget, move and edit, news core, verification and search, places and maps, briefing,
   stocks) or the current PLAN order (decision 28).
   Recommended: proposed. You decide.
2. **Read-aloud voice**: phone voice (free), Workers AI (about free, needs a binding) or a paid
   service. Recommended: phone voice. You decide.
3. **AI note in the briefing**: off or on (labelled). Recommended: off. You decide.
4. **Publisher photos**: off or on (after legal). Recommended: off. You decide.
5. **Headline font**: serif or sans. Recommended: serif. You decide.
6. **Voice to text**: keyboard dictation, in-app recognition, or none. Recommended: keyboard
   dictation. You decide.
7. **Live search through GDELT**: on or off. Recommended: on. You decide.
8. **Briefing time**: 07:00 or another time. Recommended: 07:00. You decide.

### 13.1 Second round (2026-12-03)
Decided by the owner (PLAN decision 32):
- **Trust**: own facts, no score. Outlet and country counts, owner, funding and country,
  headlines side by side, and what only some outlets say (section 6c).
- **Saved articles**: link, summary and archive. Headline, outlet, date, summary, own note and
  an Internet Archive link, kept on the phone for good. No full text (section 6a).
- **Where**: designed after slice 14, in a docs PR.

Decided by the owner on 2026-12-04 (the recommended option for each; the other options are kept
for the record):
9. **Translation provider**: A Workers AI `m2m100-1.2b` (free, no new company, quality fair),
   B Azure F0 (better, needs an Azure account with a card), C DeepL Free for headlines only
   (best quality, 500,000 characters a month), or no translation (originals with the Safari
   Translate hint). Chosen: A, kept only for languages that pass the 20 headline test,
   with C as the fallback for the rest.
10. **State-run outlets** (TASS, Xinhua, IRNA, Anadolu; Al Jazeera is state funded): shown with
    the label, or hidden. Chosen: shown with the label, off until the owner turns on
    "Add outlets from my places".
11. **Archive lookup for saved stories**: on (the Archive sees the saved link, coming from
    Cloudflare) or off. Chosen: on, with the first-use note.
12. **AI framing note in Compare**: off, or on with the label "AI note, may be wrong".
    Chosen: off (decision 31 keeps AI off by default).

## 14. Rich news (slice ZP-NEWS, 2026-12-08)

Design only, written before any code. Owner decisions L1 and L2 (`docs/IDEAS.md`, 2026-12-08,
not reviewed by a lawyer): the owner wants the news "the most thorough way", and every extra is
built for the owner's own use only. Nothing here is offered to other people before the legal
consultation at the end (14.5). Facts about outside products carry their sources; a fact with
fewer than three independent sources says **ESTIMATED**, and terms that could not be read on the
provider's own page say **UNCONFIRMED**. Terms quotes were read on the linked page on 2026-12-08.

### 14.0 Summary in short words
- A **News screen** (route `#news`) with sections, a lead story, a picture or a map on every
  story, one big **Listen** button, and a clear "That is today's news" end.
- Every story page has tabs: **Story, Map, Context, Compare, Slant**.
- **Maps are drawn by Zimpost** from public domain country shapes kept in the app. No map tiles
  from any company.
- A **war situation map** shows only what named sources publish, each with the date of its data.
- **Slant** is shown as signals Zimpost works out itself, each with its method and how sure it
  is. No left or right score, no "true" or "false".
- **The phone talks only to Zimpost.** Pictures, text and counts come through Zimpost's own
  server, so no outside company sees the phone.
- Build order: ZP-N1 to ZP-N11 (14.7). Five choices for the owner, N-1 to N-5 (14.8).

Superseded by this part (kept above for the record):
- 5.3 map and photo loading straight from the OpenStreetMap tile host and `upload.wikimedia.org`:
  maps are self-drawn (14.2 W2) and photos come through the server as `placepic.js` does today.
- T9 and T13 in section 9: the CSP exists (`site/_headers`) and stays strict (14.4).
- Legal item 6 (Esri keyless tiles versus OpenStreetMap): no tiles are used.
- The PLAN entries for slices 9e, 9f, 10, 10b and 10c: their detail now lives in 14.7 as ZP-N9,
  ZP-N8, ZP-N2 and ZP-N4, ZP-N3, and ZP-N6. Sections 5, 6, 6b, 6c and 6d still hold the method.
- The new ids ZP-N1 onward are unrelated to the old N1 (PR 65) and N2 (PR 66) of slice 9c.

### 14.1 Leaders: what they do and what Zimpost takes
Some leader pages could not be read by automated tools on 2026-12-08 (bbc.com blocked, cnn.com
answered HTTP 451, text.npr.org timed out). Features that no source confirmed are left out:
a "key points" box on BBC live pages, a CNN "What we know" box, and "Listen to this article" on
BBC, CNN or NPR were searched for and not found [L13].

| Leader | What it does (sources) | What Zimpost takes |
|---|---|---|
| BBC | "Ukraine in maps" colours areas of Russian control, names its data sources (ISW, UK Ministry of Defence, BBC research) and carries a standing line that fast-moving events may not yet show [L1]. One BBC article seen in three copies: **ESTIMATED** as a general BBC practice. Live tag with clock times on running stories: **ESTIMATED** (2 archive sources) [L2]. | Every map names its sources and the date of its data, with a "may be out of date" line. A Live tag and clock time on running stories. |
| CNN | 5 Things, a short daily audio digest that also explains the war in Ukraine [L3]. A text-only site launched in 2017: **ESTIMATED** (1 source) [L4]. | A short spoken edition. A text-only mode. |
| NPR | text.npr.org: a no-images, no-ads text page, running since 2005 [L4] [L5]. News Now: an hourly five-minute bulletin [L6]. Since December 2023 one big play button in the app starts a continuous stream [L7]. | One big Listen button for the whole edition. A text-only mode of a few kilobytes. |
| Ground News | Rates each outlet, not each article, by averaging up to three outside raters (AllSides, Ad Fontes Media, Media Bias/Fact Check), and shows a left, centre and right bar of sources per story with a "Blindspot" flag [L8]. CJR reports a dispute over using those ratings without permission [L9]. | Say plainly that an outlet label is about the outlet, not the article. A "covered mostly by one kind of outlet" flag. Do not copy outside ratings (14.3, 14.5). |
| AllSides | Headline roundups put three framings of one story side by side and rotate their order so one side is not always first; five categories from a -6 to +6 scale; methods are blind surveys and editorial panels [L10]. | A "how outlets describe it" card in rotated order. The method one tap away from any label. |
| Google News Full Coverage | One page per story with a timeline, explainers, fact checks and card labels (Local Source, Most Referenced, Opinion, Fact Check); everyone sees the same page [L11]. | Story page with Timeline and Context. Type labels on cards where the feed gives them. The same page for everyone: no hidden personal ranking on that page. |
| Kagi News | One edition a day as a deliberate end, clustered stories with their source list, no tracking [L12]. | "That is today's news" end. Every summary line names its outlet. |

Independence: a product's own pages count as one source, and copies of one article count once.
By that test only the Google News row has three independent sources [L11]. Every other row is
**ESTIMATED**: the product's own pages plus one or two outside reports (CNN 5 Things: two podcast
directories [L3]; text.npr.org: Poynter and NiemanLab [L4] [L5]; News Now and the NPR app: NPR's
own pages and its store listing [L6] [L7]; Ground News, AllSides and Kagi: their own pages plus
Wikipedia, CJR or NiemanLab). Zimpost takes patterns from them, not facts it shows on screen.

### 14.2 The wishes one by one
For each wish: what it does, free sources and their terms, cost, limits and the fallback.
Cost is free for everything chosen. Nothing here needs an account unless it says so.

**W1. A picture for every story**
- What: each story shows a picture. The picture is of the place or the subject, not of the
  event, and says so: "Photo of Kharkiv (2019), not of this event".
- Sources, in order:
  1. Wikimedia Commons, through the existing proxy pattern of `functions/api/placepic.js`
     (open licence or public domain, author and licence kept, no licence means no picture).
     Terms: "If the license requires you to link to or provide a copy of the license, do this."
     [R1]
  2. NASA images for space stories. NASA says its images "generally are not subject to copyright
     in the United States", with credit to NASA and a check for third-party credit on each image
     [R2].
  3. The country map from W2, always available.
- Publisher photos from the feeds stay **off** (section 13 choice 4, 2026-12-03), except NASA's own (5.3a). If the owner
  picks N-4 B after legal item 16, they come through the server too, never straight to the phone.
- Rejected:
  - Unsplash requires that "image URLs returned by the API to be directly used or embedded",
    which means the phone would call Unsplash [R3];
  - Openverse says it "cannot make any claims about the accuracy of license information" [R4];
  - hotlinking BBC or NPR feed images breaks the "phone talks only to Zimpost" rule.
- Limits: a Commons search can match the wrong place. A missing licence drops the picture. The
  picture is a place, not news.
- Fallback: the country map.

**W2. A map of the country**
- What: a small outline of the country with the named regions shaded, drawn by Zimpost as SVG.
  No tiles.
- Source: Natural Earth country (Admin 0) and region (Admin 1) shapes. Terms: "All versions of
  Natural Earth raster + vector map data found on this website are in the public domain." [R5]
- Ready-made TopoJSON (world-atlas, ISC licence) has countries only, at 1:110m (107,761 bytes)
  and 1:50m, frozen at Natural Earth 4.1.0 since the repository was archived in 2023 [R6]. So
  the slice converts Natural Earth 5 itself, once, offline (mapshaper or the topojson tools),
  into one small JSON per country under `site/data/maps/`, loaded only when a story needs it
  (global rule: data is JSON loaded lazily). The size target is under 60 KB per country:
  **ESTIMATED**, measured in the slice.
- geoBoundaries is an alternative for regions under CC BY 4.0 or ODbL with "Attribution to
  geoBoundaries is required" [R7]; only if Natural Earth lacks a region level.
- OpenStreetMap tiles are out: the tile policy says "We generally do not recommend putting your
  own caching proxy in front of tile.openstreetmap.org" [R8], and loading them straight from the
  phone breaks the rule in 14.4.
- Disputed areas: Natural Earth draws "political boundaries according to their de facto status"
  and marks disputed lines [R9]. Zimpost draws a disputed line dashed with the word "disputed".
  The slice checks which outline the current release draws for Crimea and Donbas, and whether a
  Ukraine viewpoint file exists; the result goes in the PR.
- Place matching: the gazetteer from section 5.2 (Natural Earth names plus Wikidata, CC0
  [P12]).
- Limits: borders are simplified, and small islands may vanish at 1:50m.
- Fallback: the country name and its flag colours as a plain block, never a broken map.

**W3. A current situation map for a war, with the date of its data**
- What: the country map from W2 with layers from named sources. Each layer shows its source and
  the date of its data. The screen always says that the map shows what the named sources
  publish, that lines move daily and sources disagree, and that it is not Zimpost's own claim.
  This is the BBC practice in 14.1.
- Layers and their terms:

| Layer | Terms | Fresh | Use |
|---|---|---|---|
| UCDP Candidate Events (violent events, monthly) | "All datasets are free of charge and licensed under CC BY 4.0", cite the listed publications [R10] | "monthly releases ... with not more than a month's lag globally" [R10] | Default event dots, "as of" month shown |
| GDELT events and article locations | Free for any use; "any use or redistribution of the data must include a citation to the GDELT Project and a link to this website" [R11] | Every 15 minutes [R12] | Optional dots labelled "news reports of events, not checked"; noisy automatic geocoding |
| ACLED (dated events) | Needs a myACLED account [R13]. The EULA allows non-commercial publishing (section 3.1) but bars giving "direct access" to the licensed content and requires attribution [R14] | Tier dependent, **UNCONFIRMED** | Only on choice N-2 B (the owner makes an account) and after legal item 17 |
| ISW and Critical Threats control maps | **UNCONFIRMED** (terms page answered HTTP 403) | Daily, **UNCONFIRMED** | Link out only |
| DeepStateMap | **UNCONFIRMED** (site did not render; only an unofficial API wrapper found) | **UNCONFIRMED** | Link out only |
| Liveuamap | **UNCONFIRMED** (no terms page found) | Continuous, **UNCONFIRMED** | Link out only |
| Air raid alerts (alerts.in.ua, Ukraine Alarm) | Token needed; terms **UNCONFIRMED** | Near real time | Not planned; kept in `docs/IDEAS.md` |

- Control areas (where the front line is): no source with confirmed open terms was found. So
  the open-only version draws **no control areas**. It shows UCDP event dots by month, optional
  GDELT report dots, and a "See the ISW map" link out with its name. This is a gap, and the
  screen says so in plain words rather than drawing a line Zimpost cannot source.
- Limits: UCDP lags up to a month; GDELT places are machine guesses. A wrong dot is possible, so
  each dot opens its source record.
- Fallback: the plain country map with "Situation data unavailable today" and the link out.

**W4. Headline and summary**
- What: the headline and the outlet's own summary from its feed, as today (slice 9). The story
  page lists "Key points", which are the outlets' own summary lines, each with its outlet and
  time, newest first. No AI text (decision 31) unless the owner picks N-5 B.
- Terms: as section 11 item 1 (headline, short summary and link).
- Fallback: the headline alone with "Open the original".

**W5. Listen to or read the article**
- Listen:
  - The phone voice (`speechSynthesis`, supported in iOS Safari since version 7 [R15]) reads
    headlines and summaries. One big Listen button reads the whole edition in order (the NPR
    pattern); each story has its own Listen too. Nothing is sent anywhere.
  - Outlet audio (NPR News Now, CNN 5 Things, BBC podcasts) is a link out. The CSP allows
    `media-src 'self' blob:` only, so outlet audio does not play inside the app. Re-hosting it
    is legal item 3.
  - Server voices are not planned: Workers AI MeloTTS is marked deprecated as of 2026-11-20
    [R16], and Deepgram Aura costs about $0.015 per 1,000 characters beyond the free daily
    allocation [R16].
- Read:
  - Default: "Original" opens the outlet's page in Safari, outside the app.
  - In the app, a clean reader view only for text under an open licence that allows it:
    - Global Voices: "is published under a Creative Commons Attribution-Only license"; its
      footer says CC BY 3.0, so the version is checked in the slice [R17];
    - Wikinews: text after 16 December 2024 "is licensed under the terms of the Creative
      Commons Attribution 4.0 License", and images vary per file [R18].
  - Link out only:
    - The Conversation (CC BY-ND) asks republishers to include its page-view pixel, which
      conflicts with "no tracking" [R19];
    - ProPublica bars bulk or automated republication and asks for a tracking tag [R20].
  - The Guardian Open Platform gives a free non-commercial developer key. Its terms page could
    not be read (**UNCONFIRMED**), so it is choice N-3 B and legal item 18 [R21].
  - Text-only mode (NPR and CNN pattern): the News screen without pictures or maps, for a weak
    connection.
- Fallback: link out.

**W6. Organisation, search and navigation**
- News screen sections:
  - Top;
  - World, by region;
  - My places;
  - Topics;
  - Followed threads;
  - Saved.
- Search is built (slice 9c). Saved with own notes and the Internet Archive copy are built
  (9d).
- Type labels (Opinion, Analysis, Live) only where the feed's own category says so. How many
  feeds give a category is **ESTIMATED** and counted in ZP-N1.
- A clear end of the edition: "That is today's news. Updated 07:42" (Kagi pattern).
- Desktop: three columns (14.6 E).

**W7. Context: background, timeline and key terms**
- Background: the Wikipedia summary and Wikidata facts through `POST /api/context` (section
  6b.4, sources [P11] to [P14]), with credit and "Not this" for a wrong match.
- Timeline: Zimpost's own thread history (section 6b), oldest first, each step with its
  outlets.
- Key terms: the names in the story (places, people, groups), each with the one-line Wikipedia
  description, on tap.
- Fallback: "No background found" and the search link.

**W8. How many organisations carry the story**
- Two numbers, never mixed:
  1. **In Zimpost**: outlets in Zimpost's own catalogue that carry it. Exact; wire copies count
     once (6c.3).
  2. **Worldwide**: GDELT's article count for the story's key words over the last day
     (`TimelineVolRaw` mode [R22]). It counts only the outlets GDELT watches, so it is shown as
     "about N articles in GDELT's sample" with a method link, never as "N outlets".
- Limits:
  - GDELT asks for at most one request every 5 seconds: **ESTIMATED** (third-party pages only)
    [R23]. So the server caches each count for at least 1 hour.
  - The window is 3 months [R22]; older counts are kept on the phone.
- Fallback: show only the In Zimpost number.

**W9. Slant**: method in 14.3.

**W2 result (ZP-N2, built 2026-12-09)**
- Data: Natural Earth 5.1.2 (tag v5.1.2 of nvkelso/natural-earth-vector), 1:50m countries and disputed areas, 1:10m
  regions (the 1:50m region file covers only a few countries). 237 countries, 2.58 MB in all, largest `gb.json` 54,010
  bytes (limit 60,000, measured), `index.json` 223,459 bytes. Far-off parts (Alaska, Hawaii, overseas territories) are left
  off the outline and the caption says so.
- Crimea and Donbas check, on the data of the release: the country file draws Crimea and Sevastopol inside Russia (de facto,
  "Admin. by Russia; Claimed by Ukraine"); Donetsk and Luhansk are inside Ukraine. Natural Earth marks these as breakaway or
  disputed areas ("Crimea" and two "Ukraine" areas, "Self admin.; Claimed by Ukraine"). Zimpost draws them dashed with the
  word "disputed" in the Ukraine and Russia files. A separate Ukraine viewpoint file does not exist at v5.1.2 (404).
  The wording "Zimpost takes no side" is for the legal contacts to confirm (owner desk).
- Place matcher (`news-map.js`, runs on the phone, headline and summary only): a country named in the text wins; otherwise a
  region that belongs to one country only. Stoplists keep "Washington", "Georgia", "Chad", "Jordan" and similar from drawing a
  wrong map. Cities are not matched yet; the gazetteer of ZP-N4 adds them.

### 14.3 Grouping, counts and slant: the method
**Grouping** stays on the phone (section 2.2). The ZP-N7 improvement:
- word vectors (TF-IDF) of headline and summary;
- cosine similarity within a 48 to 72 hour window;
- a new story joins the closest group above a threshold, or starts its own.

This is the open method used in research [R24]. The window and threshold are Zimpost's own
starting guess (**ESTIMATED**), tuned on a saved fixture. A weak match is labelled "Possibly the
same story", and a "Not the same story" tap splits it.

**What slant means here.** Slant is how a story is told, not whether it is true. Zimpost shows
signals it can count and explain. It never says an outlet or a story is biased, true or false.

What Zimpost will not do, and why:
- **No left or right score from outside raters.**
  - AllSides ratings are licensed CC BY-NC (**UNCONFIRMED** wording; pages answered HTTP 403).
  - Ad Fontes asks users not to "distribute copies without permission or purchasing a license".
  - Media Bias/Fact Check sells data access.
  - CJR reports a dispute over Ground News using such ratings [R25] [L9].
- **No single left to right line.** A US left to right scale does not transfer to other
  countries [R26]. Measured slant varies by story and topic, not only by outlet [R27].
- **No verdict on one article.** Outlet labels describe the outlet, and the screen says so.

Signals Zimpost shows (each with a "How this is worked out" line):

| Signal | Method in plain words | Confidence shown |
|---|---|---|
| Word choice | Words only some outlets use for the same thing, from headlines and summaries (6c.2) | Low: "from headlines and summaries only" |
| Numbers that differ | Different counts or figures, each with its outlets (6c.2) | Medium: exact text match, but context unknown |
| Who covers it | Share of the story's outlets by funding (public, commercial, state funded, state controlled) and by country, from Zimpost's own labels, each with its source link (1.3, 6c.3) | High for the count; each label as sure as its source |
| Covered mostly by one kind | Flag when 3 or more of 4 outlets share one funding type or one country (Ground News "Blindspot" idea, by funding and country instead of left and right) | Medium: Zimpost's catalogue is small |
| Tone (optional) | GDELT's machine tone score for the story's articles [R22] | Low: "machine score, not a judgement" |

Confidence rules: **High** is an exact count from Zimpost's own data, **Medium** is a count from
an outside sample or a text match, and **Low** is anything read from headlines alone or from a
machine score. A signal with fewer than 3 outlets is not shown.

**Owner decisions this touches.** Decision 32 (no trust score) stays. The 9f word guard bans
"bias" and "spin". Showing a tab named "Slant" needs choice N-1 A (14.8). The guard keeps
banning "biased", "spin", "true", "false" and "verified" in news strings whatever the choice.

### 14.4 Privacy and security
- **The phone talks only to Zimpost.**
  - News adds no host to the CSP. `img-src 'self' data: blob:` stays, so every outside picture
    arrives as a data URL from the server (the `placepic.js` pattern). `connect-src` gains
    nothing.
  - The Open-Meteo hosts leave when ZP-WXPROXY ships (owner's yes pending).
- **Outside content only through `/api/*`**, under the existing guard: POST only, app key,
  host allowlist, 1 MB cap, no body logging.
  - New allowlisted hosts by slice: `commons.wikimedia.org`, `upload.wikimedia.org`,
    `en.wikipedia.org`, `www.wikidata.org` (ZP-N4, ZP-N5); `ucdp.uu.se` (ZP-N11);
    `content.guardianapis.com` only on choice N-3 B (ZP-N10).
  - Map shapes are static files in `site/data/maps/`.
- **No new data collection.**
  - No analytics or tracking pixels: this is why The Conversation and ProPublica stay link-out.
  - Search words and places travel in POST bodies.
  - Edge caches hold public data only: feeds, counts by story key words, shapes, licence data.
  - Followed threads and Listen position live on the device.
- **No secrets in the client.** A Guardian key or an ACLED token would be a Pages secret
  (`env.*`), used only by the server. `scripts/check.py` already fails on key patterns.
- **Outside text is untrusted.**
  - The server turns feed and API text into plain text (tags removed, length capped).
  - The phone renders it only with `textContent` or `esc()`, never `innerHTML` (as
    `news-ui.js` does today).
  - Links must be https and on the outlet's own domain (T4).
- **Reader view (ZP-N10).** The server parses the article with `HTMLRewriter` and keeps only an
  allowlist: p, h2, h3, blockquote, ul, ol, li, and a with an https href.
  - Every other element is removed with its content, and every attribute except `href`.
  - It returns JSON blocks such as `{ "t": "p", "text": "..." }`, never HTML.
  - The phone builds nodes from those blocks.
  - The CSP guard already bans `style=`, `on...=` and `<style`.
  - An Opus review checks the sanitiser before merge.
- **Outside pictures are untrusted.** The server:
  - fetches only from allowlisted hosts;
  - accepts only JPEG, PNG and WebP, checking both the type header and the first bytes (no SVG,
    since SVG can carry script);
  - caps the size at 400 KB, an **ESTIMATED** value checked in ZP-N5;
  - returns a data URL with author and licence, and no licence means no picture.
- **Map data.**
  - Shapes are Zimpost's own files.
  - Outside coordinates (UCDP, GDELT, ACLED) must be numbers within valid latitude and
    longitude, or they are dropped.
  - The SVG is built from numbers with `createElementNS`; no outside SVG is ever inserted.

New threats (continuing section 9):

| # | Threat | Guard |
|---|---|---|
| T20 | A picture or audio file makes the phone call an outside company | CSP stays `img-src 'self' data: blob:` and `media-src 'self' blob:`; pictures come as data URLs from the server; outlet audio is a link out |
| T21 | Hostile HTML in a reader-view article | Server allowlist to JSON blocks; phone builds nodes; no `innerHTML`; Opus review of the sanitiser |
| T22 | A hostile or huge image through the proxy | Host allowlist, type and first-bytes check, no SVG, size cap, data URL only |
| T23 | The situation map read as Zimpost's own claim, or as current when it is old | Source and data date on every layer; "Not Zimpost's own claim"; no control areas without a sourced layer; stale data over 35 days greyed with its date |
| T24 | A slant signal read as a verdict | Method and confidence on every signal; no outside ratings; the word guard; "about the outlet, not the article" line |
| T25 | The GDELT count read as "how many outlets in the world" | Wording "articles in GDELT's sample"; method link; shown apart from the In Zimpost number |
| T26 | A wrong picture (a different place with the same name) | Place from the gazetteer with its country; "Photo of X, not of this event"; "Not this place" hides it |
| T27 | A licence term met by tracking (pixels) | Sources that require a tracking pixel are link-out only |
| T28 | A key or token reaches the phone | Pages secrets only; `check.py` secrets guard; the phone never receives a key in any response |

### 14.5 Rights: list for the legal consultation at the end
Neutral list, not legal advice, for the internal legal contact. Scope for every item: the owner's
own personal use (decision L2, not reviewed by a lawyer). Sharing with the household or anyone
else reopens every item. Numbering continues section 11. Each item has an open-only version
that works without an answer.

| # | Question | Blocks | Open-only version |
|---|---|---|---|
| 16 | Showing publisher photos from the outlets' feeds through Zimpost's server (section 13 choice 4; N-4 B) | W1 publisher photos | Commons and NASA place pictures with their licence, or the country map |
| 17 | Using ACLED data in a personal app under its EULA, and whether showing it on the owner's own screen counts as "direct access" | W3 ACLED layer | UCDP (CC BY 4.0) and GDELT (citation) dots, with a link out to ISW |
| 18 | Showing full article text in the app: the Guardian Open Platform developer terms, The Conversation's pixel condition, ProPublica's no-automation rule | W5 read in app | Global Voices and Wikinews in the reader view with credit; all others link out |
| 19 | Reading article text aloud with the phone voice, for licences that forbid changes (ND) | W5 listen to full text | Read aloud headlines, outlet summaries, CC BY text and Zimpost's own text only |
| 20 | Outside bias ratings (AllSides CC BY-NC, Ad Fontes licence, Media Bias/Fact Check data terms); extends item 8 | W9 outside ratings | Zimpost's own signals (14.3), no outside ratings |
| 21 | Showing ISW, DeepStateMap or Liveuamap layers inside the app | W3 control areas | No control areas; a named link out to each map |
| 22 | Keeping GDELT counts and tone on the phone past the 3-month window, with citation | W8 history | Show only the current count; keep no history |

Already listed in section 11 and still open: items 1 to 5, 7 and 9 to 15. Item 6 is moot
(14.0).

### 14.6 Screens (375 px and desktop)

The look is the same as today (PLAN section 7):
- cream by day and ink by night;
- the sky-blue "world" stripe for news;
- serif headlines at 17 px and system sans details at 13 px;
- orange only for the one main action (Listen), and no red;
- 44 px targets.

The Home card stays small. The new things live on the News screen, which the card's "Open
News" button opens.

**A. News screen, 375 px**
```
+-------------------------------------+
| < Home      NEWS        [Search]    |
| [Top][World][My places][Topics][Saved]
|-------------------------------------|
| [ picture 16:9, or the country map ]|
| Photo of Geneva (2021), not of this |
| event. Author, CC BY-SA, Commons    |
| Ceasefire talks resume in Geneva    |
| BBC . 40 min . Reported by 9        |
| Delegations met for a second day... |
| [ Listen to today (12 min) ]        |
|-------------------------------------|
| WORLD                               |
| [map] Floods close road into ...    |
|       DW . 2 h . Reported by 4      |
| [map] Central bank holds rates ...  |
|       NPR . 35 min . Single source  |
|-------------------------------------|
| FOLLOWED: UKRAINE                   |
| [situation map] Events to Nov       |
| (UCDP) . 6 new stories today        |
|-------------------------------------|
| That is today's news. Updated 07:42 |
+-------------------------------------+
```

**B. Story page, 375 px**
```
+-------------------------------------+
| < News                    [Save]    |
| [ picture or country map          ] |
| Ceasefire talks resume in Geneva    |
| BBC . 40 min . Reported by 9        |
| [Listen 1:10]  [Read]  [Original]   |
|-------------------------------------|
| [Story][Map][Context][Compare][Slant]|
|-------------------------------------|
| KEY POINTS (the outlets' own        |
| summaries, newest first)            |
| - BBC 07:10: Delegations met ...    |
| - DW 06:55: Talks centre on ...     |
|-------------------------------------|
| WHERE                               |
| [ outline, named regions shaded ]   |
| Places named: Kharkiv, Donetsk      |
| Map: Natural Earth, public domain   |
+-------------------------------------+
```
"Read" shows only for open-licence text (W5); otherwise only "Original".

**C. Situation map, 375 px**
```
+-------------------------------------+
| < Story     UKRAINE: SITUATION      |
| [ country outline                 ] |
| [ dots: violent events, by month  ] |
| Events: UCDP, data to 30 Nov        |
| Reports: GDELT, 1 to 7 Dec, not     |
|   checked (off)                     |
| Front line: not shown. No source    |
|   with open terms. See ISW map ->   |
| [Layers]  [This month | 3 months]   |
| This map shows what the named       |
| sources publish. Lines move daily   |
| and sources disagree. Not Zimpost's |
| own claim.                          |
+-------------------------------------+
```

**D. Compare and Slant tabs, 375 px**
```
+-------------------------------------+
| COVERAGE                            |
| In Zimpost: 9 outlets, 7 countries  |
| Worldwide: about 640 articles in    |
|   GDELT's sample today (method ->)  |
| First: DW 06:10 . 2 likely one wire |
|-------------------------------------|
| HOW OUTLETS DESCRIBE IT (rotated)   |
| BBC (UK, public)                    |
|   Ceasefire talks resume ...        |
| Outlet X (state controlled)         |
|   translated . [Original]           |
|   [Negotiations] forced by ...      |
|-------------------------------------|
| SLANT SIGNALS                       |
| Word choice: 3 outlets say "truce", |
|   2 say "pause". Low: headlines     |
|   and summaries only.               |
| Who covers it: 6 public, 2 state,   |
|   1 commercial. High: our labels.   |
| About the outlets, not this article.|
| [How this is worked out]            |
+-------------------------------------+
```

**E. Desktop (900 px and up)**: the News screen becomes three columns:
- left: the sections (Top, World, My places, Topics, Followed, Saved);
- middle: the story list;
- right: the open story with its tabs.

The situation map takes the right column at full height. Text-only mode removes pictures and
maps at every width.

### 14.7 Build slices ZP-N1 onward
Smallest safe slice first. Model and effort from the owner's table: Sonnet (medium) builds a
planned slice; Opus (high) designs or reviews. Every slice:
- bumps the manifest (`scripts/build-manifest.py`);
- runs `scripts/check.py`;
- is verified at 375 px and desktop in headless Chrome.

Planned extras folded in:
- live search, saved stories with notes and Internet Archive copies: already built in 9c and 9d;
- Wikipedia text with credit: ZP-N4;
- foreign feeds and translation: ZP-N9;
- audio and read aloud: ZP-N3;
- the Guardian: ZP-N10;
- the IDEAS "news country map": ZP-N2.

| Id | Model | Goal and files | Done when |
|---|---|---|---|
| ZP-N1 | Sonnet | News screen shell: route `#news`, sections, text-only mode, type labels, "That is today's news" end, desktop three columns. `js/screens/news.js`, CSS. No new host. | `#news` shows sections and the end line at 375 px and 1280 px; text-only mode removes pictures; guards green |
| ZP-N2 | Sonnet | Country map (was the map part of 10; IDEAS "news country map"): Natural Earth 5 converted once to `site/data/maps/<iso>.json`, SVG renderer `js/lib/news-map.js`, place matcher. | A story naming a region shows its shaded country outline with "Natural Earth, public domain"; disputed lines dashed and labelled; the Crimea and Donbas check recorded in the PR; largest file size recorded |
| ZP-N3 | Sonnet | Listen (was 10b): one Listen button for the edition and one per story with `speechSynthesis`; outlet audio as a link out. `js/lib/speak.js`. | The edition is read in order from a tap in the owner's Home Screen app; pause and next work; nothing leaves the phone (network log in the PR) |
| ZP-N4 | Sonnet | Context and place sheet (rest of 10, plus 6b.4 background): `functions/api/context.js`, key terms on tap, the map from ZP-N2 instead of tiles. | Context tab shows Wikipedia description with credit and "Not this"; a repeat view comes from cache; no request leaves the phone except to Zimpost |
| ZP-N5 | Sonnet | Picture per story: Commons and NASA through the proxy, "Photo of X, not of this event", the map as fallback; publisher photos only on choice N-4 B. | Every story shows a credited picture or its map; no licence means no picture; type and size checks refuse an SVG and an oversize file in a test |
| ZP-N6 | Sonnet | Threads and timeline (was 10c, design 6b). `js/lib/news-threads.js`, 14 day fixture. | As the old 10c done line (6b): thread joins recorded, timeline oldest first, "may be related", Follow keeps a thread past 90 days |
| ZP-N7 | Sonnet | Coverage counts and better grouping: In Zimpost and GDELT worldwide counts, TF-IDF grouping with "Possibly the same story" and a split tap. | Both numbers show with their method link; the fixture's group joins are recorded; GDELT is called at most once per story per hour (cache test) |
| ZP-N8 | Sonnet, then Opus review of wording | Compare and Slant (was 9f plus 14.3): `js/lib/news-compare.js`, rotated order, signals with method and confidence, the word guard as choice N-1 decides. | Signals match the fixture; each shows its method and confidence; the guard fails on "biased", "spin", "true", "false" and "verified"; Opus review notes in the PR |
| ZP-N9 | Sonnet | Foreign sources and translation (was 9e, design 6d): first step the 20 headline test per language. | As the old 9e done line (6d): "Translated from X by machine", original one tap away, refusals tested, "Not translated today" fallback |
| ZP-N10 | Sonnet, then Opus review of the sanitiser | Read in the app: reader view for Global Voices and Wikinews; the Guardian only on choice N-3 B. `functions/api/article.js`. | Reader view shows allowlisted blocks only; a fixture with script, iframe, style and event attributes comes out clean; all other outlets link out |
| ZP-N11 | Opus design check, then Sonnet | War situation map: UCDP layer, optional GDELT layer, ACLED only on choice N-2 B, link out to ISW. | Every layer shows its source and data date; "Not Zimpost's own claim" line; old data greyed; no control areas without a sourced layer |

The old done criteria for 9e, 9f, 10, 10b and 10c (section 10a) stay valid inside ZP-N9,
ZP-N8, ZP-N2 and ZP-N4, ZP-N3, and ZP-N6. Where they say "OpenStreetMap", read "the
self-drawn map".

### 14.8 Choices for the owner (also on the owner desk, 2026-12-08)
These are N-1 to N-5, apart from the numbers 1 to 12 in section 13. On the owner desk the options
A, B, C and D are numbered 1, 2, 3 and 4.
N-1. **Slant tab**:
   - A: a "Slant" tab with Zimpost's own signals, method and confidence; "slant" allowed as a
     heading only (Recommended);
   - B: no Slant tab, only Compare (decision 32 as it is);
   - C: add outside bias ratings (licence terms per rater, legal item 20);
   - You decide.
N-2. **War map data**:
   - A: open data only (UCDP and GDELT dots) plus a link to the ISW map (Recommended);
   - B: also ACLED, after the owner makes a free myACLED account and legal item 17;
   - C: link out only;
   - You decide.
N-3. **Reading whole articles in the app**:
   - A: open-licence sources in the app, all others open the outlet's page (Recommended);
   - B: also the Guardian, after the owner gets a free developer key and legal item 18;
   - C: always open the outlet's page;
   - You decide.
N-4. **Story pictures**:
   - A: open-licence place pictures and the country map (Recommended);
   - B: also the outlets' own photos through Zimpost's server, after legal item 16;
   - C: maps only;
   - You decide.
N-5. **AI summary of a story**:
   - A: off, outlets' own summaries only (Recommended; decision 31);
   - B: on, labelled "AI note, may be wrong", each line linked to its outlets;
   - You decide.

### 14.9 Sources for part 14 (read 2026-12-08)
Leaders:
- [L1] BBC "Ukraine in maps": https://bbc.in/3L2RFGU ; copies:
  https://www.aol.com/articles/ukraine-maps-tracking-war-russia-164913853.html ;
  https://www.newssniffer.co.uk/articles/2270675/diff/137/138
- [L2] BBC archives: https://www.dracos.co.uk/work/bbc-news-archive/2024/01/11/ ;
  https://huggingface.co/datasets/RealTimeData/bbc_news_june_2023/viewer/default/train
- [L3] CNN 5 Things: https://playpodcasts.com/podcasts/cnn-5-things/the-war-in-ukraine-one-year-on ;
  https://playpodcasts.com/podcasts/cnn-5-things/one-thing-can-ukraine-beat-russia-on-a-budget ;
  https://www.everand.com/podcast/711684098/The-War-in-Ukraine-One-Year-On
- [L4] Poynter on text-only sites: https://poynter.org/?p=491158
- [L5] NiemanLab: https://www.niemanlab.org/2024/10/with-hurricane-milton-looming-npr-stations-got-a-lower-bandwidth-way-to-reach-residents ;
  https://www.niemanlab.org/readingtag/text-only-site/
- [L6] NPR News Now: https://npr.org/newsnow ; https://www.npr.org/podcasts/500005/npr-live-radio ;
  https://www.npr.org/podcasts/500005/npr-s-up-first
- [L7] NPR app: https://www.npr.org/about-npr/1218775096/npr-unifies-mobile-app-experience-for-listeners-sunsets-npr-one-app ;
  https://apps.apple.com/us/app/id324906251 ;
  https://www.npr.org/about-npr/1150995250/major-improvements-are-coming-to-the-npr-android-app
- [L8] Ground News: https://ground.news/about-bias-ratings ; https://help.ground.news/en/articles/485057 ;
  https://en.wikipedia.org/wiki/Ground_News . Its two pages describe Blindspot differently
  (a threshold rule on about-bias-ratings, a daily mean and spread on
  https://about.ground.news/blindspot); the threshold page is cited.
- [L9] CJR: https://www.cjr.org/analysis/the-business-of-balance-ground-news.php (1 source, **ESTIMATED**)
- [L10] AllSides: https://www.allsides.com/node/92890 ; https://www.allsides.com/node/120662 ;
  https://www.allsides.com/blog/how-does-allsides-create-balanced-news ;
  https://www.allsides.com/media-bias/media-bias-rating-methods ; https://en.wikipedia.org/wiki/AllSides .
  Its rated-outlet count differs between AllSides (about 2,400) and Wikipedia (about 1,400), so
  no count is used.
- [L11] Google News Full Coverage: https://blog.google/products-and-platforms/products/news/get-full-news-story-full-coverage-search/ ;
  https://blog.google/products/news/building-google-news-everyone-retrospective ;
  https://www.engadget.com/2018/05/11/google-news-app-perspectives ;
  https://uxdesign.cc/google-news-the-full-coverage-feature-d83a9e92b714
- [L12] Kagi News: https://blog.kagi.com/kagi-news ; https://help.kagi.com/kagi/news/ ;
  https://www.niemanlab.org/2025/10/kagi-news-is-an-ai-powered-app-for-keeping-up-with-the-world/
- [L13] Searches with no confirming source (2026-12-08): BBC live key points box, CNN "What we
  know" box ("What We Know with Max Foster" is a TV show:
  https://transcripts.cnn.com/show/wwkmf/date/2025-12-04/segment/01), "Listen to this article"
  on BBC, CNN or NPR.

Data, terms and methods:
- [R1] Commons reuse: https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia
- [R2] NASA images: https://www.nasa.gov/nasa-brand-center/images-and-media/
- [R3] Unsplash guidelines: https://unsplash.com/documentation#guidelines--crediting
- [R4] Openverse: https://docs.openverse.org/api/reference/made_with_ov.html (terms page answered 403)
- [R5] Natural Earth terms: https://www.naturalearthdata.com/about/terms-of-use/
- [R6] world-atlas: https://github.com/topojson/world-atlas ; sizes:
  https://data.jsdelivr.com/v1/package/npm/world-atlas@2.0.2/flat
- [R7] geoBoundaries: https://www.geoboundaries.org/
- [R8] OSM tile policy: https://operations.osmfoundation.org/policies/tiles/
- [R9] Natural Earth disputed boundaries: https://www.naturalearthdata.com/about/disputed-boundaries-policy/
- [R10] UCDP downloads: https://ucdp.uu.se/downloads/ ; API: https://ucdp.uu.se/apidocs/
- [R11] GDELT terms: https://www.gdeltproject.org/about.html
- [R12] GDELT data: https://www.gdeltproject.org/data.html
- [R13] ACLED API: https://acleddata.com/api-documentation/getting-started
- [R14] ACLED EULA: https://acleddata.com/eula/
- [R15] speechSynthesis: https://caniuse.com/speech-synthesis ;
  https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService
- [R16] Workers AI pricing and MeloTTS: https://developers.cloudflare.com/workers-ai/platform/pricing/ ;
  https://developers.cloudflare.com/workers-ai/models/melotts/
- [R17] Global Voices: https://globalvoices.org/about/global-voices-attribution-policy/
- [R18] Wikinews: https://en.wikinews.org/wiki/Wikinews:Copyright
- [R19] The Conversation: https://theconversation.com/republishing-guidelines
- [R20] ProPublica: https://www.propublica.org/steal-our-stories/
- [R21] Guardian Open Platform: https://open-platform.theguardian.com/access/ ;
  https://open-platform.theguardian.com/legal/terms/ (neither could be read; **UNCONFIRMED**)
- [R22] GDELT DOC 2.0: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
- [R23] GDELT rate limit (third-party): https://jentic.com/apis/api.gdeltproject.org/gdelt.md ;
  https://apify.com/glitchbound/gdelt-scraper ; GDELT's advice when limited:
  https://blog.gdeltproject.org/?p=15416
- [R24] Story clustering: https://arxiv.org/pdf/1910.02028 ; https://arxiv.org/pdf/1807.03675 ;
  https://arxiv.org/pdf/1811.05063
- [R25] Rating terms: AllSides https://www.allsides.com/media-bias/media-bias-ratings (403,
  **UNCONFIRMED**); Ad Fontes https://adfontesmedia.com/copyright-and-usage-info/ ;
  Media Bias/Fact Check https://mediabiasfactcheck.com/mbfcs-data-api
- [R26] Poynter on bias charts: https://poynter.org/?p=855558
- [R27] Budak, Goel and Rao 2016: https://www.5harad.com/papers/mediabias.pdf ; Gentzkow and
  Shapiro 2010: https://www.nber.org/papers/w12707

### 14.10 Old PLAN entries for 9e, 9f, 10, 10c and 10b (moved here 2026-12-08)
Kept word for word for their files, owner steps and checks; read them as ZP-N9, ZP-N8, ZP-N2 and
ZP-N4, ZP-N6 and ZP-N3. Where they say "OpenStreetMap", read "the self-drawn map" (14.2 W2).

**Slice 9e: foreign sources and translation (Sonnet; design section 6d)**
- Goal: in-country and international outlets in their own languages, translated into English.
- First step: the 20 headline test per language with the chosen provider (owner choice 9); the
  owner marks 10 per language; record the marks in the PR. Also check the provider's language
  list (he, fa, uk), the free allowance against real volume, and whether GDELT titles come back
  in English.
- Files: `functions/_lib/feeds.js` (new feeds, `lang`), `functions/_lib/translate.js`,
  `functions/api/translate.js`, `js/lib/news-sources.js`, `js/widgets/news.js`.
- Owner step: add the `AI` binding; a DeepL Free key as a Pages secret only if a language falls back.
- Done: foreign stories show English with "Translated from X by machine" and the original
  (right to left where needed); `translate.js` refuses text, unknown feeds and more than 40 ids;
  a repeat call is served from cache; with translation down, stories show in the original with
  "Not translated today"; every new outlet's funding has a source link or says unverified;
  state-run outlets follow owner choice 10.
- Verify: guards, preview deploy, curl tests for the refusals, 375px screenshot with Hebrew.

**Slice 9f: compare coverage (Sonnet; design section 6c)**
- Goal: headlines side by side with country, owner and funding; differing words and numbers;
  coverage facts; wire copies counted once. No score.
- Files: `js/lib/news-compare.js`, `js/widgets/news.js`, a word guard in `scripts/check.py`,
  a fixture under `scripts/fixtures/`.
- Done: word marks, differing numbers and coverage facts match the fixture; "Reported by N"
  counts wire copies once; the guard fails the build on "spin", "bias", "true", "false" or
  "verified" in news strings; the "headlines and summaries only" line shows.
- Verify: guards, fixture test, 375px screenshot.

**Slice 10: place context and maps (Sonnet; design section 5)**
- Goal: Wikipedia and Wikidata summaries for places, and a story place sheet with map, credited
  Commons photo and facts; optional labelled AI note; cached.
- Files: `functions/api/context.js`, `js/widgets/place.js`, `js/lib/places.js` (gazetteer).
- Owner step: add the `AI` binding if the AI note is wanted.
- Done: a place link in a story opens the sheet; the map shows OpenStreetMap attribution; the
  photo shows author and licence, and no licence means no photo; "Map unavailable" shows when
  tiles fail; a repeat view is served from cache (1 day edge, 30 days phone).
- Verify: guards, preview deploy, cache header check, 375px screenshot.

**Slice 10c: threads, timeline and background (Sonnet; design section 6b)**
- Goal: join groups into threads across days, show a timeline, connected threads with their
  shared names, and background for the top 3 names on tap.
- Files: `js/lib/news-threads.js`, `functions/api/context.js` (`{ name, kind }`),
  `js/widgets/news.js`, a 14 day fixture under `scripts/fixtures/`.
- Done: thread joins on the fixture are recorded in the PR; the timeline lists dated steps
  oldest first; connections show their shared names and say "may be related"; Background loads
  only on tap with the Wikipedia description and credit, and "Not this" hides a wrong match;
  Follow keeps a thread past 90 days; no AI text.
- Verify: guards, fixture test, cache check, 375px screenshot.

**Slice 10b: daily briefing (PARTLY: the glance spoken brief, PR 63; Sonnet; design section 6)**
- Goal: a short written briefing from the top groups, read aloud with the phone voice.
- Files: `js/widgets/briefing.js`, `js/lib/speak.js`; `functions/api/tts.js` only if the owner
  picks voice option C or D.
- Done: built on the first open after the briefing time (default 07:00); "Listen" reads it with
  `speechSynthesis` from a tap, tested in the owner's Home Screen app; outlet audio is a link
  out; no AI text unless the owner turned it on, and then labelled "AI note, may be wrong".
- Verify: guards, iPhone listening test, 375px screenshot.
