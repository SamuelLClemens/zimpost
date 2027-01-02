// Runs with: jsc -m scripts/test_public_facts.js. Public facts: every outside host our server code names has
// its service named on the privacy page, the footer link uses a host that exists, and /tales/ links its own
// privacy text.
let failed = 0;
function ok(label, cond) {
  if (!cond) failed++;
  print(cond ? "ok  " : "FAIL", label);
}

const en = JSON.parse(read("site/strings/en.json"));
const screen = read("site/js/screens/privacy.js");
const shown = Object.keys(en).filter((k) => k.startsWith("privacy.") && screen.includes(`"${k}"`)).map((k) => en[k]).join("\n");

// Host name, as written in functions/, and the name a person reads. A new outside call needs a line in both.
const SERVICES = {
  "open-meteo.com": "Open-Meteo", "calendar.google.com": "Google Calendar", "outlook.office365.com": "Microsoft Outlook",
  "outlook.live.com": "Microsoft Outlook", "www.hebcal.com": "Hebcal", "open.er-api.com": "ExchangeRate-API",
  "finnhub.io": "Finnhub", "www.thesportsdb.com": "TheSportsDB", "api.gdeltproject.org": "GDELT",
  "api.wikimedia.org": "Wikimedia", "upload.wikimedia.org": "Wikimedia", "thumb.wikimedia.org": "Wikimedia",
  "commons.wikimedia.org": "Wikimedia Commons", "archive.org": "Internet Archive", "www.nasa.gov": "NASA",
  "assets.science.nasa.gov": "NASA", "images-assets.nasa.gov": "NASA", "feeds.bbci.co.uk": "BBC", "bbc.co.uk": "BBC", "bbc.com": "BBC", "feeds.npr.org": "NPR",
  "rss.dw.com": "DW", "www.france24.com": "France 24", "www.cbc.ca": "CBC", "www.abc.net.au": "ABC (Australia)",
  "www.who.int": "WHO", "www.carbonbrief.org": "Carbon Brief", "www.nature.com": "Nature",
  "feeds.arstechnica.com": "Ars Technica", "theconversation.com": "The Conversation", "www.noaa.gov": "NOAA",
};
for (const [host, name] of Object.entries(SERVICES)) ok(`privacy page names ${name} (${host})`, shown.includes(name));
for (const name of ["Cloudflare", "Google sign-in", "web.archive.org"]) ok(`privacy page names ${name}`, shown.includes(name));

const FILES = ["_lib/feeds.js", "_lib/ics.js", "_lib/upstream.js", "_lib/guard.js", "_lib/open-guard.js"]
  .concat(["archive", "calendar", "daily", "fx", "holidays", "news", "oauth", "pic", "placepic", "places", "search", "sports", "stocks", "weather"].map((n) => `api/${n}.js`));
const HOSTS = /(?:https:\/\/|["'])((?:[a-z0-9-]+\.)+(?:com|org|net|io|int|ca|uk|au))(?=[/"'`])/g;
// googleapis.com is a permission name sent at sign-in, not a call; zimpost.com is us; rnz and aljazeera are
// retired feeds, kept only so an old saved story link can be looked up.
const NOT_CALLED = ["www.googleapis.com", "zimpost.com", "rnz.co.nz", "aljazeera.com"];
for (const f of FILES) {
  for (const m of read(`functions/${f}`).matchAll(HOSTS)) {
    const host = m[1];
    if (NOT_CALLED.includes(host)) continue;
    ok(`${f}: ${host} is listed`, Object.keys(SERVICES).some((s) => host === s || host.endsWith(`.${s}`) || s.endsWith(`.${host}`)));
  }
}

ok("privacy page says Check the Archive works with lookup off", /Check the Archive[^\n]*even (when|if) [^\n]*off/.test(shown));
ok("privacy page names Read my day speech", /Read my day[^\n]*over the internet/.test(shown));
ok("privacy page keeps the Draft mark", /^Draft\./.test(en["privacy.draft"]));
ok("no claim that the phone never contacts another company", !shown.includes("does not call other companies directly"));

const index = read("site/index.html");
ok("footer links zimplytax.com", index.includes('href="https://zimplytax.com"') && !index.includes("zimplytax.zimpost.com"));

const tales = read("site/tales/index.html");
const app = read("site/tales/js/app.js");
ok("tales has a privacy link", tales.includes('href="#/privacy"') && app.includes('"#/privacy"'));
for (const lang of ["en", "he"]) {
  const s = JSON.parse(read(`site/tales/js/i18n/${lang}.json`));
  ok(`tales ${lang}: privacy text`, ["priv_title", "priv_draft", "priv_files", "priv_stored", "priv_typed", "priv_perm", "priv_host"].every((k) => s[k]));
}

if (failed) throw new Error(`${failed} failed`);
print("public facts: all passed");
