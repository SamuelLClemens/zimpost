// The server side allowlist of news feeds (docs/news-design.md 7.2). A feed id that is not here is
// never fetched. Same ids and URLs as site/js/lib/news-sources.js; scripts/test_news.js checks that.
export const FEEDS = {
  "bbc-world": "https://feeds.bbci.co.uk/news/world/rss.xml",
  "bbc-uk": "https://feeds.bbci.co.uk/news/uk/rss.xml",
  "bbc-asia": "https://feeds.bbci.co.uk/news/world/asia/rss.xml",
  "bbc-mideast": "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml",
  "bbc-europe": "https://feeds.bbci.co.uk/news/world/europe/rss.xml",
  "bbc-africa": "https://feeds.bbci.co.uk/news/world/africa/rss.xml",
  "bbc-usca": "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
  "bbc-latam": "https://feeds.bbci.co.uk/news/world/latin_america/rss.xml",
  "bbc-politics": "https://feeds.bbci.co.uk/news/politics/rss.xml",
  "bbc-business": "https://feeds.bbci.co.uk/news/business/rss.xml",
  "bbc-science": "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
  "bbc-health": "https://feeds.bbci.co.uk/news/health/rss.xml",
  "bbc-tech": "https://feeds.bbci.co.uk/news/technology/rss.xml",
  "bbc-arts": "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml",
  "bbc-sport": "https://feeds.bbci.co.uk/sport/rss.xml",
  "npr-1001": "https://feeds.npr.org/1001/rss.xml",
  "npr-1004": "https://feeds.npr.org/1004/rss.xml",
  "npr-1014": "https://feeds.npr.org/1014/rss.xml",
  "npr-1006": "https://feeds.npr.org/1006/rss.xml",
  "npr-1007": "https://feeds.npr.org/1007/rss.xml",
  "npr-1128": "https://feeds.npr.org/1128/rss.xml",
  "npr-1019": "https://feeds.npr.org/1019/rss.xml",
  "npr-1008": "https://feeds.npr.org/1008/rss.xml",
  "dw-top": "https://rss.dw.com/xml/rss-en-top",
  "dw-world": "https://rss.dw.com/rdf/rss-en-world",
  "f24-top": "https://www.france24.com/en/rss",
  "f24-europe": "https://www.france24.com/en/europe/rss",
  "cbc-top": "https://www.cbc.ca/webfeed/rss/rss-topstories",
  "cbc-world": "https://www.cbc.ca/webfeed/rss/rss-world",
  "cbc-tech": "https://www.cbc.ca/webfeed/rss/rss-technology",
  "abc-top": "https://www.abc.net.au/news/feed/51120/rss.xml",
  "who-news": "https://www.who.int/rss-feeds/news-english.xml",
  "nasa-releases": "https://www.nasa.gov/news-release/feed/",
  "cb-all": "https://www.carbonbrief.org/feed/",
  "nature-news": "https://www.nature.com/nature.rss",
  "ars-all": "https://feeds.arstechnica.com/arstechnica/index",
  "conv-global": "https://theconversation.com/global/articles.atom",
  "noaa-news": "https://www.noaa.gov/rss.xml",
};

// Feeds once built in (owner, 2027-01-01). A phone that has not updated still asks for them, so they are
// answered "retired" and never fetched; a 400 would take that phone's whole batch.
export const RETIRED = ["rnz-world", "rnz-national", "alj-all"];

// Hosts a feed may be fetched from, taken from the URLs above. A redirect to any other host is refused.
export const FEED_HOSTS = new Set(Object.values(FEEDS).map((u) => new URL(u).hostname));

// Registrable domains of the catalogue outlets, for filtering place stories (places.js).
export const CATALOGUE_DOMAINS = ["abc.net.au", "arstechnica.com", "bbc.co.uk", "bbc.com", "carbonbrief.org", "cbc.ca", "dw.com", "france24.com", "nasa.gov", "nature.com", "noaa.gov", "npr.org", "theconversation.com", "who.int"];

// For /api/archive only: a story saved before its outlet was retired keeps its Archive lookup.
export const ARCHIVE_DOMAINS = [...CATALOGUE_DOMAINS, "aljazeera.com", "rnz.co.nz"];
