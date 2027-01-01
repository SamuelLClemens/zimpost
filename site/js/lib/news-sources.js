// The news catalogue (PLAN slice 9, docs/news-design.md 1.2): one record per feed. A plain data file,
// no code. The server keeps the same ids and URLs as its allowlist in functions/_lib/feeds.js;
// scripts/test_news.js fails when the two differ. Ownership lines whose "ownershipSource" is empty
// are shown as unverified. A source or corrections link is set only where it answered HTTP 200 in a
// curl check on 2026-12-04; a 200 shows the page exists, not that every claim on it was read.
export const CHECKED = "2026-12-04";

export const OUTLETS = {
  bbc: { outlet: "BBC News", country: "GB", ownership: "Public corporation (Royal Charter)",
    ownershipSource: "https://www.bbc.com/aboutthebbc/governance", correctionsUrl: "https://www.bbc.co.uk/contact/complaints",
    domains: ["bbc.co.uk", "bbc.com"] },
  npr: { outlet: "NPR", country: "US", ownership: "Non-profit membership organisation",
    ownershipSource: "", correctionsUrl: "",
    domains: ["npr.org"] },
  dw: { outlet: "Deutsche Welle", country: "DE", ownership: "Public broadcaster (federal law)",
    ownershipSource: "https://corporate.dw.com/en/about-dw/s-30688", correctionsUrl: "",
    domains: ["dw.com"] },
  f24: { outlet: "France 24", country: "FR", ownership: "Public (France Medias Monde)",
    ownershipSource: "", correctionsUrl: "",
    domains: ["france24.com"] },
  cbc: { outlet: "CBC News", country: "CA", ownership: "Public Crown corporation",
    ownershipSource: "", correctionsUrl: "",
    domains: ["cbc.ca"] },
  abc: { outlet: "ABC News Australia", country: "AU", ownership: "Public (ABC Act)",
    ownershipSource: "https://www.abc.net.au/about", correctionsUrl: "",
    domains: ["abc.net.au"] },
  who: { outlet: "World Health Organization", country: "INT", ownership: "UN agency (primary source)",
    ownershipSource: "https://www.who.int/about", correctionsUrl: "",
    domains: ["who.int"] },
  nasa: { outlet: "NASA", country: "US", ownership: "US government agency (primary source)",
    ownershipSource: "https://www.nasa.gov/about/", correctionsUrl: "",
    domains: ["nasa.gov"] },
  cb: { outlet: "Carbon Brief", country: "GB", ownership: "Non-profit, foundation funded",
    ownershipSource: "https://www.carbonbrief.org/about-us/", correctionsUrl: "",
    domains: ["carbonbrief.org"] },
  nature: { outlet: "Nature", country: "GB", ownership: "Springer Nature (commercial)",
    ownershipSource: "", correctionsUrl: "",
    domains: ["nature.com"] },
  ars: { outlet: "Ars Technica", country: "US", ownership: "Conde Nast (commercial)",
    ownershipSource: "", correctionsUrl: "",
    domains: ["arstechnica.com"] },
  conv: { outlet: "The Conversation", country: "INT", ownership: "Non-profit, academic authors",
    ownershipSource: "https://theconversation.com/us/who-we-are", correctionsUrl: "https://theconversation.com/uk/corrections",
    domains: ["theconversation.com"] },
  // headlinesOnly: the feed's description is a whole page with picture captions and credits, so no summary.
  noaa: { outlet: "NOAA", country: "US", ownership: "US government agency (primary source)",
    ownershipSource: "", correctionsUrl: "", headlinesOnly: true,
    domains: ["noaa.gov"] },
};

// id, outlet key, topic, feed URL.
const ROWS = [
  ["bbc-world", "bbc", "world", "https://feeds.bbci.co.uk/news/world/rss.xml"],
  ["bbc-uk", "bbc", "uk", "https://feeds.bbci.co.uk/news/uk/rss.xml"],
  ["bbc-asia", "bbc", "asia", "https://feeds.bbci.co.uk/news/world/asia/rss.xml"],
  ["bbc-mideast", "bbc", "middle east", "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml"],
  ["bbc-europe", "bbc", "europe", "https://feeds.bbci.co.uk/news/world/europe/rss.xml"],
  ["bbc-africa", "bbc", "africa", "https://feeds.bbci.co.uk/news/world/africa/rss.xml"],
  ["bbc-usca", "bbc", "us and canada", "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml"],
  ["bbc-latam", "bbc", "latin america", "https://feeds.bbci.co.uk/news/world/latin_america/rss.xml"],
  ["bbc-politics", "bbc", "politics", "https://feeds.bbci.co.uk/news/politics/rss.xml"],
  ["bbc-business", "bbc", "business", "https://feeds.bbci.co.uk/news/business/rss.xml"],
  ["bbc-science", "bbc", "science", "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml"],
  ["bbc-health", "bbc", "health", "https://feeds.bbci.co.uk/news/health/rss.xml"],
  ["bbc-tech", "bbc", "technology", "https://feeds.bbci.co.uk/news/technology/rss.xml"],
  ["bbc-arts", "bbc", "arts", "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml"],
  ["bbc-sport", "bbc", "sport", "https://feeds.bbci.co.uk/sport/rss.xml"],
  ["npr-1001", "npr", "news", "https://feeds.npr.org/1001/rss.xml"],
  ["npr-1004", "npr", "world", "https://feeds.npr.org/1004/rss.xml"],
  ["npr-1014", "npr", "politics", "https://feeds.npr.org/1014/rss.xml"],
  ["npr-1006", "npr", "business", "https://feeds.npr.org/1006/rss.xml"],
  ["npr-1007", "npr", "science", "https://feeds.npr.org/1007/rss.xml"],
  ["npr-1128", "npr", "health", "https://feeds.npr.org/1128/rss.xml"],
  ["npr-1019", "npr", "technology", "https://feeds.npr.org/1019/rss.xml"],
  ["npr-1008", "npr", "arts", "https://feeds.npr.org/1008/rss.xml"],
  ["dw-top", "dw", "top", "https://rss.dw.com/xml/rss-en-top"],
  ["dw-world", "dw", "world", "https://rss.dw.com/rdf/rss-en-world"],
  ["f24-top", "f24", "top", "https://www.france24.com/en/rss"],
  ["f24-europe", "f24", "europe", "https://www.france24.com/en/europe/rss"],
  ["cbc-top", "cbc", "top", "https://www.cbc.ca/webfeed/rss/rss-topstories"],
  ["cbc-world", "cbc", "world", "https://www.cbc.ca/webfeed/rss/rss-world"],
  ["cbc-tech", "cbc", "technology", "https://www.cbc.ca/webfeed/rss/rss-technology"],
  ["abc-top", "abc", "top", "https://www.abc.net.au/news/feed/51120/rss.xml"],
  ["who-news", "who", "health", "https://www.who.int/rss-feeds/news-english.xml"],
  ["nasa-releases", "nasa", "science", "https://www.nasa.gov/news-release/feed/"],
  ["cb-all", "cb", "climate", "https://www.carbonbrief.org/feed/"],
  ["nature-news", "nature", "science", "https://www.nature.com/nature.rss"],
  ["ars-all", "ars", "technology", "https://feeds.arstechnica.com/arstechnica/index"],
  ["conv-global", "conv", "analysis", "https://theconversation.com/global/articles.atom"],
  ["noaa-news", "noaa", "climate", "https://www.noaa.gov/rss.xml"],
];

export const FEEDS = ROWS.map(([id, key, topic, url]) => ({ id, key, topic, url, ...OUTLETS[key] }));

export const byId = (id) => FEEDS.find((f) => f.id === id) || null;

// The feeds a new card starts with: six outlets, five countries.
export const DEFAULT_FEEDS = ["bbc-world", "npr-1004", "dw-top", "cbc-world", "abc-top", "noaa-news"];
// The list a card started with before 2027-01-01. A saved copy of it was never a choice of the person's own.
const OLD_DEFAULT_FEEDS = ["bbc-world", "npr-1004", "dw-top", "cbc-world", "abc-top", "alj-all"];

// The feeds to show for a saved list, for the card and the screen alike. Storage is not rewritten here.
export function chosenFeeds(saved) {
  if (!Array.isArray(saved)) return DEFAULT_FEEDS;
  const old = saved.length === OLD_DEFAULT_FEEDS.length && OLD_DEFAULT_FEEDS.every((id) => saved.includes(id));
  const alive = saved.filter((id) => byId(id));
  return old || !alive.length ? DEFAULT_FEEDS : alive;
}

// Outlets no longer built in: their names stay for a hidden-source list made earlier.
const RETIRED_OUTLETS = { rnz: "RNZ", alj: "Al Jazeera English" };
export const outletName = (key) => (OUTLETS[key] ? OUTLETS[key].outlet : RETIRED_OUTLETS[key] || key);

// Place and search results kept on the phone or in an old answer: only outlets still built in.
export const liveArticles = (list) => (Array.isArray(list) ? list : []).filter((a) => {
  const host = String((a && a.host) || "").toLowerCase();
  return Object.values(OUTLETS).some((o) => o.domains.some((d) => host === d || host.endsWith(`.${d}`)));
});

// The stored { placeId: { at, articles } }. An entry that lost stories is asked again (at 0); one that lost
// all of them is forgotten, so it does not read as "no stories".
export function livePlaceCache(cache) {
  const out = {};
  for (const [id, c] of Object.entries(cache || {})) {
    const all = c && Array.isArray(c.articles) ? c.articles : [];
    const articles = liveArticles(all);
    if (articles.length === all.length) out[id] = c;
    else if (articles.length) out[id] = { at: 0, articles };
  }
  return out;
}
