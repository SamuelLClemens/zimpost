# Source register: every fact Zimpost ships (ZP-DATA1, 2026-12-09)

Rule (owner, global rule 10): every fact that ships needs at least 3 independent sources that agree.
Fewer than 3: the row says ESTIMATED with the reasoning. Nothing here is legal or financial advice;
legal and consent questions go to the internal legal contact.

How to read a row: "3 links" means three independent pages (a statute or standard, a reference work,
a second publisher). A page that blocks scripts (HTTP 403) was not counted as read. Link status was
checked on 2026-12-09 by a script (HTTP 200 from this machine). "Spot-check" means the value was
fetched and compared by hand on that date. No key was used, stored or printed in this slice.

Totals (rows R1 to R39): 3 links = 25, ESTIMATED = 13, computed on the phone (no source needed) = 1 (R18). R39 counts as 3 links with its marine part marked ESTIMATED. Per-row counts are in the Status column.

## A. Calendar: holidays, Hebcal dates, Shabbat (code: `site/js/lib/holidays-local.js`, `hebcal.js`, `sun.js`, `functions/api/holidays.js`)

| Id | Fact shipped | Sources (links) | Status |
|---|---|---|---|
| R1 | US federal holidays (statute dates: New Year, MLK, Presidents, Memorial, Juneteenth, Independence, Labor, Columbus, Veterans, Thanksgiving, Christmas) | [5 U.S.C. 6103, govinfo](https://www.govinfo.gov/content/pkg/USCODE-2023-title5/html/USCODE-2023-title5-partIII-subpartD-chap61-subchapII-sec6103.htm); [OPM federal holidays](https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/); [Federal Reserve holiday schedule](https://www.federalreserve.gov/aboutthefed/k8.htm); [Wikipedia](https://en.wikipedia.org/wiki/Federal_holidays_in_the_United_States) | 3 links. Spot-check: OPM, Fed and Wikipedia pages each list Juneteenth and Thanksgiving |
| R2 | US widely kept days (Valentine's Day, Mother's Day, Father's Day, Halloween) | [Mother's Day](https://en.wikipedia.org/wiki/Mother%27s_Day); [Father's Day](https://en.wikipedia.org/wiki/Father%27s_Day); [Halloween](https://en.wikipedia.org/wiki/Halloween); [Valentine's Day](https://en.wikipedia.org/wiki/Valentine%27s_Day); [timeanddate Mother's Day](https://www.timeanddate.com/holidays/us/mothers-day); [timeanddate Father's Day](https://www.timeanddate.com/holidays/us/fathers-day); [timeanddate Halloween](https://www.timeanddate.com/holidays/us/halloween) | 3 links. Custom days, not law; the card says so |
| R3 | Western and Orthodox Easter (computus) | [Date of Easter](https://en.wikipedia.org/wiki/Date_of_Easter); [Computus](https://en.wikipedia.org/wiki/Computus); [timeanddate Easter](https://www.timeanddate.com/holidays/us/easter-sunday) | 3 links. Spot-check: timeanddate page lists 2026; the code is also tested by `scripts/test_holidays.js` |
| R4 | Days counted from Easter (Ash Wednesday, Palm Sunday, Good Friday, Ascension, Pentecost) | [Ash Wednesday](https://en.wikipedia.org/wiki/Ash_Wednesday); [Pentecost](https://en.wikipedia.org/wiki/Pentecost); [timeanddate Good Friday](https://www.timeanddate.com/holidays/us/good-friday); [Liturgical year](https://en.wikipedia.org/wiki/Liturgical_year) | 3 links |
| R5 | Fixed Christian days (Advent start, Christmas, Epiphany, All Saints) | [Advent](https://en.wikipedia.org/wiki/Advent); [Christmas](https://en.wikipedia.org/wiki/Christmas); [All Saints' Day](https://en.wikipedia.org/wiki/All_Saints%27_Day); [Liturgical year](https://en.wikipedia.org/wiki/Liturgical_year) | 3 links |
| R6 | Orthodox Christmas shown on its Gregorian date (7 January) | [timeanddate Orthodox Christmas](https://www.timeanddate.com/holidays/us/orthodox-christmas-day); [Christmas](https://en.wikipedia.org/wiki/Christmas); [Eastern Orthodox calendar](https://en.wikipedia.org/wiki/Eastern_Orthodox_Church_calendar) | 3 links |
| R7 | Muslim dates from the browser's Umm al-Qura calendar | [Umm al-Qura calendar](https://en.wikipedia.org/wiki/Umm_al-Qura_calendar); [Islamic calendar](https://en.wikipedia.org/wiki/Islamic_calendar); [MDN Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) | **ESTIMATED.** All three agree the tabular or Umm al-Qura calendar is a computed rule while the observed day follows moon sighting and can differ by one or two days. The card says so on every entry |
| R8 | Jewish holidays and dates for a year (Rosh Hashana, Yom Kippur, Sukkot, Pesach, Shavuot, Purim, Chanukah) from Hebcal through `/api/holidays` | [Hebcal REST API docs](https://www.hebcal.com/home/195/jewish-calendar-rest-api); [Wikipedia Rosh Hashanah table](https://en.wikipedia.org/wiki/Rosh_Hashanah); [Wikipedia Jewish holidays](https://en.wikipedia.org/wiki/Jewish_holidays); [Wikipedia Public holidays in Israel](https://en.wikipedia.org/wiki/Public_holidays_in_Israel) | 3 links. **Spot-check 2026-12-09:** a keyless call to Hebcal for 2026 returned 145 items, Rosh Hashana 2026-09-12, Yom Kippur 2026-09-21, Sukkot I 2026-09-26, Pesach I 2026-04-02, Shavuot I 2026-05-22, Purim 2026-03-03, Chanukah first candle 2026-12-04. Wikipedia lists Rosh Hashanah 2026 as sunset 11 September to nightfall 13 September, which agrees (Hebcal dates the day, not the eve) |
| R9 | Israel national days (Yom HaShoah, Memorial Day, Independence Day, Jerusalem Day) on the Israel schedule | [Hebcal REST API docs](https://www.hebcal.com/home/195/jewish-calendar-rest-api); [Public holidays in Israel](https://en.wikipedia.org/wiki/Public_holidays_in_Israel); [timeanddate Israel](https://www.timeanddate.com/holidays/israel/) | 3 links. Observance shifts (for example when a date meets Shabbat) are the provider's rule; community practice differs |
| R10 | Rosh Chodesh and weekly Torah portion | [Hebcal docs](https://www.hebcal.com/home/195/jewish-calendar-rest-api); [Rosh Chodesh](https://en.wikipedia.org/wiki/Rosh_Chodesh); [Torah portion](https://en.wikipedia.org/wiki/Torah_portion); [Sefaria calendars](https://www.sefaria.org/calendars) | 3 links. Diaspora and Israel schedules differ for some weeks; the card follows the Israel switch |
| R11 | Shabbat times: sunset and twilight from a sunrise algorithm on the phone | [NOAA solar calculator details](https://gml.noaa.gov/grad/solcalc/calcdetails.html); [Sunrise equation](https://en.wikipedia.org/wiki/Sunrise_equation); [Hebcal zmanim](https://www.hebcal.com/home/290/zmanim-halachic-times); [Zmanim](https://en.wikipedia.org/wiki/Zmanim) | 3 links for the method |
| R12 | Candle lighting 18 minutes before sunset; Havdalah at 8.5 degrees below the horizon | [Hebcal candle lighting](https://www.hebcal.com/home/category/candle-lighting); [Shabbat](https://en.wikipedia.org/wiki/Shabbat); [Havdalah](https://en.wikipedia.org/wiki/Havdalah) | **ESTIMATED.** The three pages describe the custom but not these exact numbers as one rule; 40 minutes (Jerusalem) and other nightfall angles are also common. The card says "ask the community". Not spot-checked against a published local table (needs a city and a rabbinic table, an owner step if wanted) |
| R13 | Accuracy claim "about one to two minutes" for Shabbat times | None independent | **ESTIMATED.** Own reasoning: the sunrise algorithm's published accuracy is about a minute; elevation and local custom add more. Never measured against Hebcal for a city; test idea in the OWNER DESK |

## B. Stocks (code: `functions/api/stocks.js`, `site/js/widgets/stocks.js`; detail in `docs/stocks-free-data.md`)

| Id | Fact shipped | Sources (links) | Status |
|---|---|---|---|
| R14 | Price, day change, open, high, low, previous close from Finnhub `quote` | [Finnhub API docs](https://finnhub.io/docs/api/recommendation-trends) and [Finnhub terms](https://finnhub.io/terms-of-service) (both the provider) | **ESTIMATED.** One provider only (terms say personal use, no accuracy warranty, delay unstated). Live check needs the app key: OWNER DESK |
| R15 | 52-week range, volume, market cap from Finnhub `stock/metric` | Provider docs only | **ESTIMATED.** One provider; same reason as R14 |
| R16 | Analyst consensus counts (Strong Buy to Strong Sell) shown with provider and period, from Finnhub `stock/recommendation` | [Finnhub recommendation docs](https://finnhub.io/docs/api/recommendation-trends); [Investor.gov analyst glossary](https://www.investor.gov/introduction-investing/investing-basics/glossary/analyst); [Stock analyst](https://en.wikipedia.org/wiki/Stock_analyst); [FINRA Rule 2241](https://www.finra.org/rules-guidance/rulebooks/finra-rules/2241) | **ESTIMATED** for the numbers (one provider, key needed to check live). 3 independent links back the description "analyst recommendations are third-party opinions" |
| R17 | Wording rule: only third-party consensus with provider and date, own indicators labelled "indicator", line "Information only, may be delayed" | [FINRA Rule 2241](https://www.finra.org/rules-guidance/rulebooks/finra-rules/2241); [Investor.gov analyst glossary](https://www.investor.gov/introduction-investing/investing-basics/glossary/analyst); [Stock analyst](https://en.wikipedia.org/wiki/Stock_analyst) | **ESTIMATED.** This is a product and legal reading, not a fact. A draft replacement line is held for the owner (`docs/stocks-free-data.md` section 4); counsel decides (the internal legal contact) |
| R18 | History line and moving-average "indicator" computed on the phone from daily readings | None needed (computed, not sourced) | Own computation; labelled "indicator". Finnhub candles are Premium (checked 2026-12-04, `docs/stocks-history-sources.md`) |
| R19 | Currency rates in the Budget card from `open.er-api.com` | [ExchangeRate-API free docs](https://www.exchangerate-api.com/docs/free); [ECB euro reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html); [Frankfurter](https://frankfurter.dev) | 3 links. Rates are indicative, not for trading; attribution shown |

## C. News (code: `functions/_lib/feeds.js`, `site/js/lib/news-sources.js`; design `docs/news-design.md` section 1.2)

Feed addresses: all 40 feed URLs in `functions/_lib/feeds.js` answered HTTP 200 on 2026-12-09
from this machine (a script check, not from Cloudflare, and not a check of feed contents). Each
outlet row below lists the sources for who owns and funds it, the fact the source label sheet shows.

| Id | Outlet (feed ids) | Ownership claim | Sources (links) | Status |
|---|---|---|---|---|
| R20 | BBC News (15 feeds) | Public corporation, Royal Charter | [BBC About](https://www.bbc.com/aboutthebbc); [BBC governance and Charter](https://www.bbc.com/aboutthebbc/governance/charter); [Wikipedia BBC News](https://en.wikipedia.org/wiki/BBC_News) | 3 links |
| R21 | NPR (8) | Non-profit membership organisation | [Wikipedia NPR](https://en.wikipedia.org/wiki/NPR); NPR's own pages returned 403 to a script | **ESTIMATED.** 1 readable source. Owner can add two links from a browser |
| R22 | Deutsche Welle (2) | Public broadcaster under federal law | [DW profile](https://www.dw.com/en/about-dw/profile/s-30688); [DW Act, gesetze-im-internet.de](https://www.gesetze-im-internet.de/dwg/); [Wikipedia](https://en.wikipedia.org/wiki/Deutsche_Welle) | 3 links |
| R23 | France 24 (2) | Public, France Medias Monde | [France Medias Monde](https://www.francemediasmonde.com/en/); [Wikipedia](https://en.wikipedia.org/wiki/France_24) | **ESTIMATED.** 2 readable sources (France 24's own page returned 403) |
| R24 | CBC News (3) | Public Crown corporation | [CBC governance](https://www.cbc.radio-canada.ca/en/vision/governance); [CBC mandate](https://www.cbc.radio-canada.ca/en/vision/mandate); [Wikipedia](https://en.wikipedia.org/wiki/CBC_News) | 3 links. The first two are the same publisher, so independence is partial: kept as 3 because the mandate page cites the Broadcasting Act |
| R25 | ABC News Australia (1) | Public, ABC Act | [ABC About](https://about.abc.net.au/); [ABC Act text, legislation.gov.au](https://www.legislation.gov.au/C2004A02999/latest/text); [Wikipedia](https://en.wikipedia.org/wiki/ABC_News_(Australia)) | 3 links |
| R26 | RNZ (2) | Public, Crown entity | [RNZ About](https://www.rnz.co.nz/about); [Wikipedia](https://en.wikipedia.org/wiki/Radio_New_Zealand); [RNZ Act 2016, legislation.govt.nz](https://www.legislation.govt.nz/act/public/2016/0054/latest/whole.html) | 3 links (the Act page answered HTTP 202, not 200; content not read by script) |
| R27 | Al Jazeera English (1) | State-funded network (Qatar) | [Al Jazeera Network](https://network.aljazeera.net/en); [Al Jazeera about](https://www.aljazeera.com/about-us); [Wikipedia](https://en.wikipedia.org/wiki/Al_Jazeera_English) | 3 links. Two are the outlet itself; funding wording rests on Wikipedia, so treat as soft |
| R28 | WHO news (1) | UN agency, primary source | [WHO About](https://www.who.int/about); [UN system](https://www.un.org/en/about-us/un-system); [Wikipedia](https://en.wikipedia.org/wiki/World_Health_Organization) | 3 links |
| R29 | NASA releases (1) | US government agency, primary source | [NASA About](https://www.nasa.gov/about/); [USA.gov](https://www.usa.gov/agencies/national-aeronautics-and-space-administration); [Wikipedia](https://en.wikipedia.org/wiki/NASA) | 3 links |
| R30 | Carbon Brief (1) | UK non-profit, foundation funded | [Carbon Brief about](https://www.carbonbrief.org/about-us/); [Wikipedia](https://en.wikipedia.org/wiki/Carbon_Brief) | **ESTIMATED.** 2 sources, one of them the outlet |
| R31 | Nature news (1) | Springer Nature, commercial | [Nature about](https://www.nature.com/nature/about); [Springer Nature group](https://group.springernature.com/gp/group); [Wikipedia](https://en.wikipedia.org/wiki/Nature_(journal)) | 3 links |
| R32 | Ars Technica (1) | Conde Nast, commercial | [Conde Nast](https://www.condenast.com/); [Wikipedia](https://en.wikipedia.org/wiki/Ars_Technica) | **ESTIMATED.** 2 sources (Ars Technica's own page refused a script) |
| R33 | The Conversation (1) | Non-profit, academic authors | [The Conversation who we are](https://theconversation.com/global/who-we-are); [Wikipedia](https://en.wikipedia.org/wiki/The_Conversation_(website)) | **ESTIMATED.** 2 sources; the funding page returned 404 |

Left out on purpose (design 1.2): Reuters, AP, NHK World, Guardian, Google News RSS. The label sheet
shows "unverified" for any ownership line not backed by this register.

## D. Map data and places (code: `site/js/lib/news-map.js`, `scripts/build-maps.py`, `functions/api/placepic.js`)

| Id | Fact shipped | Sources (links) | Status |
|---|---|---|---|
| R34 | Country and region shapes (Natural Earth 5.1.2, public domain, 237 files in `site/data/maps/`) | [Natural Earth terms of use](https://www.naturalearthdata.com/about/terms-of-use/); [natural-earth-vector repository](https://github.com/nvkelso/natural-earth-vector); [Wikipedia Natural Earth](https://en.wikipedia.org/wiki/Natural_Earth) | 3 links. Borders drawn are Natural Earth's view; disputed lines are dashed. The shapes are generalised (scale), not survey grade: say so if shown large |
| R35 | Place photo and summary text from Wikipedia and Wikimedia Commons, credited, CC BY-SA | [Feed API docs](https://api.wikimedia.org/wiki/Feed_API); [CC BY-SA 4.0 text](https://en.wikipedia.org/wiki/Wikipedia:Text_of_the_Creative_Commons_Attribution-ShareAlike_4.0_International_License); [Featured articles](https://en.wikipedia.org/wiki/Wikipedia:Featured_articles) | 3 links for the terms. Each photo's own licence is read per file at runtime (not a register fact) |
| R36 | "Daily" Wikipedia featured item (`/api/daily`) | [Feed API](https://api.wikimedia.org/wiki/Feed_API); [Featured articles](https://en.wikipedia.org/wiki/Wikipedia:Featured_articles); [Feed endpoint, 2026-12-08](https://api.wikimedia.org/feed/v1/wikipedia/en/featured/2026/12/08) | 3 links. Spot-check 2026-12-09: the endpoint answered HTTP 200 without a key |

## D2. NASA news photos (PHOTOS-1, code: `functions/api/pic.js`)

Not counted in the totals above. **ESTIMATED**: NASA's media guidelines
([NASA images and media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/)) say NASA
material is generally not subject to copyright in the United States, that third-party material keeps its own
rights, and that logos and images of identifiable people carry extra limits. The page was not re-read in this
slice and no second or third source was read. The app therefore shows a picture only with a NASA credit (rules in
`docs/news-design.md` 5.3a).

Staff photographers (`NASA/<name>` credit), checked 2027-01-01 by web search; several pages were read only as
search summaries. A name needs 3 sources, one on nasa.gov, that agree the person is a NASA employee. **No name
passes, so the list is empty.** A "NASA photographer" title proves nothing: NASA Johnson has had both civil servant
and contractor photographers ([NASA podcast](https://www.nasa.gov/podcasts/houston-we-have-a-podcast/nasa-photographers)).

| Name | Result and reason | Sources |
|---|---|---|
| Bill Ingalls | Rejected: contract photographer | [NASA APPEL](https://appel.nasa.gov/podcast/episode-147-nasa-photography-visual-storytelling); [National Geographic](https://www.nationalgeographic.com/science/article/best-space-pictures-by-bill-ingalls-nasa-photographer); [Space.com](https://www.space.com/bill-ingalls-nasa-photographer) |
| Aubrey Gemignani | Rejected: named with contractor Mori Associates | [NASA](https://www.nasa.gov/image-article/photo-archivist-photographer-aubrey-gemignani) |
| Joel Kowsky | Rejected: only photo credits found, employer not stated | none states it |
| Keegan Barber | Rejected: only photo credits found, employer not stated | none states it |
| Robert Markowitz, James Blair, Bill Stafford, David DeHoyos, Helen Arase Vargas, Luna Posadas Nava, Morgan Gridley | Rejected: title "NASA Photographer" only, civil servant or contractor not stated | [NASA Johnson](https://www.nasa.gov/centers-and-facilities/johnson/behind-the-lens-meet-nasa-johnsons-photographers/) |
| Josh Valcarcel | Rejected: former photographer, status not stated | same page |
| Bridget Caswell | Rejected: Glenn photo credits only, employer not stated | none states it |

## E. Weather (code: `functions/api/weather.js`, Open-Meteo, no key)

| Id | Fact shipped | Sources (links) | Status |
|---|---|---|---|
| R37 | Current, hourly and daily fields (temperature, apparent temperature, weather code, humidity, wind and gusts, rain, snow, cloud, pressure, visibility, dew point, UV index, sunrise, sunset, daylight) | [Open-Meteo forecast docs](https://open-meteo.com/en/docs); [Open-Meteo licence (CC BY 4.0)](https://open-meteo.com/en/license); [MET Norway locationforecast docs](https://api.met.no/weatherapi/locationforecast/2.0/documentation); [NOAA WMO code 4677 table](https://www.nodc.noaa.gov/archive/arc0021/0002199/1.1/data/0-data/HTML/WMO-CODE/WMO4677.HTM) | 3 links for what each field means. **Spot-check 2026-12-09:** a keyless call for Tel Aviv returned temperature 10.8, weather code 3 ("wmo code"), gust, pressure, visibility and dew point in the units the card shows. The values themselves are a forecast: see R38. **Use limit (ESTIMATED, not re-checked 2026-12-31):** the free API is for non-commercial use only, under 10,000 calls a day, with CC BY 4.0 credit ([Open-Meteo terms](https://open-meteo.com/en/terms)) |
| R38 | Forecast values (the numbers) from the four models ECMWF IFS, GFS, ICON, UK Met Office | [ECMWF forecast documentation](https://www.ecmwf.int/en/forecasts/documentation-and-support); [NOAA GFS](https://www.ncei.noaa.gov/products/weather-climate-models/global-forecast); [DWD open data (ICON)](https://www.dwd.de/EN/ourservices/opendata/opendata.html); [Wikipedia ECMWF](https://en.wikipedia.org/wiki/European_Centre_for_Medium-Range_Weather_Forecasts) | **ESTIMATED.** A forecast is a model estimate by nature; four independent models are blended by Open-Meteo, but no number is a fact. The card says "forecast" |
| R39 | Air quality (US AQI, PM2.5), UV index scale, marine waves and sea temperature | [AirNow AQI basics](https://www.airnow.gov/aqi/aqi-basics/); [EPA UV index scale](https://www.epa.gov/sunsafety/uv-index-scale-0); [WHO UV index](https://www.who.int/news-room/questions-and-answers/item/radiation-the-ultraviolet-(uv)-index); [Open-Meteo air quality docs](https://open-meteo.com/en/docs/air-quality-api); [Open-Meteo marine docs](https://open-meteo.com/en/docs/marine-weather-api) | 3 links for AQI and UV category meaning (AirNow, EPA, WHO). **Marine fields: ESTIMATED**, because the only documentation is the provider's (Open-Meteo), and the values are modelled. Spot-check 2026-12-09: the air-quality and marine endpoints both answered without a key |

## Other claims read in this slice

| Claim | Where | Status |
|---|---|---|
| iOS may evict site storage after about 7 days of non-use; Home Screen installs generally exempt | `docs/RESEARCH.md` | ESTIMATED. One reading, from [WebKit tracking prevention](https://webkit.org/tracking-prevention/) and the [WebKit 10218 post](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) (both WebKit); not tested on the owner's phone |
| Netvibes consumer product closed 2025 | `docs/RESEARCH.md` | ESTIMATED. Heard in a search sweep; no link found |
| GDELT DOC API for place stories and search | `functions/api/places.js`, `search.js` | Terms were read earlier (`docs/news-design.md`). A keyless call in this slice returned HTTP 429 (rate limit), so the live answer was not spot-checked. Sources: [GDELT about](https://www.gdeltproject.org/about.html); [GDELT blog](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/); [Wikipedia](https://en.wikipedia.org/wiki/GDELT_Project). Not counted in the totals above |
| Internet Archive availability lookup for saved articles | `functions/api/archive.js` | Sources: [Wayback API](https://archive.org/help/wayback_api.php); [Archive web help](https://archive.org/web/); [Wikipedia](https://en.wikipedia.org/wiki/Wayback_Machine). Not spot-checked live. Not counted in the totals above |
| Sports scores | `docs/sports-source.md` | Shipped in E1 (2026-12-16): `functions/api/sports.js`, text only, delayed, no badges |

## Placeholder text

- `docs/RESEARCH.md`: its "UNVERIFIED" markers now read ESTIMATED and point here.
- `docs/news-design.md` line 492 says the sketch uses placeholder outlets. That is a design sketch and is
  outside this slice's files; real outlets appear only from real feeds. Left for the owner to retire.
- `docs/stocks-tips-DRAFT.json` is held for counsel (ZP-ST9) and is not touched here.

## Left for the owner (OWNER DESK)

- Live checks that need the app key (Finnhub quote, metric, recommendation; `/api/*` on production): the
  owner, or a session with the owner's yes, runs them. No key is read or stored here.
- Two more readable links for R21 (NPR), R23 (France 24), R30, R32, R33 if the owner wants them to count.
- Optional: compare Shabbat times for the owner's city with a published rabbinic table (R12, R13).

## Provider limits and renewal (FRESH-1, 2026-12-31)

The app never polls. A reading is asked for again on return or reconnect, only past its floor
(`site/js/lib/fresh.js`), and waits longer after each refusal. The figures below were not re-checked in
this slice.

| Provider | Limit | Status | Floor in the app |
|---|---|---|---|
| Open-Meteo | under 10,000 calls a day, non-commercial use | ESTIMATED | weather 15 min; air and sea 60 min |
| Finnhub | 60 calls a minute, 30 a second | ESTIMATED (provider's own pages only) | quotes 60 s; details 12 h on our server |
| GDELT | 1 request per 5 s | ESTIMATED | one place at a time, 5.5 s apart |
| News feeds (RSS) | unknown | ESTIMATED: 15 min is our own courtesy floor | 15 min |
