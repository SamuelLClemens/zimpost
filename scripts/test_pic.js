// Runs with: jsc -m scripts/test_pic.js. /api/pic (PHOTOS-1): the picture is picked by the server from the NASA feed,
// the credit check fails closed, hosts, redirects, types and size are refused, and refusals are kept. No real request.
import { KEY, eq, call, req, mockFetch, cacheKeys, calls, upstream, redirect, clearCache, finish } from "./test_api_env.js";
import { onRequest as pic, creditOf, firstPicture, pick, MAX_PIC } from "../functions/api/pic.js";

// The shared mock has no binary read; a cached picture is read back with one.
globalThis.Response.prototype.arrayBuffer = async function () { return Uint8Array.from(this.body).buffer; };

// ---- the credit: it must begin "NASA" and name no other party ----
for (const good of ["NASA", "NASA/John Kraus", "Credit: NASA/GSFC", "Image Credit: NASA/Goddard/Chris Gunn", "NASA/Kim Shiflett"]) {
  eq(`credit accepted: ${good}`, creditOf(good) !== null, true);
}
for (const bad of ["", "<br>", "CSA/Joshua Kutryk", "Mike Lewinski via Flickr, CC BY", "BEATRIZ SM via Adobe Stock", "ESA/NASA",
  "NASA, ESA, CSA, STScI", "NASA/ESA", "NASA/JPL-Caltech", "NASA/SpaceX", "NASA/Blue Origin", "NASA/Intuitive Machines",
  "NASA/Planet Labs", "NASA/Johns Hopkins APL", "NASA/John Kraus &copy; 2026", "NASA/courtesy of a friend", "NASAX", "NASA and Boeing"]) {
  eq(`credit refused: ${bad || "(none)"}`, creditOf(bad), null);
}

// ---- which picture of a story ----
const PIC = "https://www.nasa.gov/wp-content/uploads/2026/12/rocket.jpg";
const fig = ({ src = PIC, w = 1600, h = 900, alt = "A rocket", caption = "The rocket rolls out.", credit = "NASA/John Kraus" } = {}) =>
  `<figure class="hds-media-inner"><a href="${src}"><img width="${w}" height="${h}" src="${src}?w=2048&#038;x=1" alt="${alt}" /></a></figure><figcaption class="hds-caption padding-y-2">${caption ? `<div class="hds-caption-text">${caption}</div>` : ""}${credit === null ? "" : `<div class="hds-credits">${credit}</div>`}</figcaption>`;
const src = (html) => (firstPicture(html) || {}).src || null;
eq("a credited landscape JPEG, about 800 px", firstPicture(fig()), { src: `${PIC}?w=800`, credit: "NASA/John Kraus" });
eq("science host is asked for 800 px", src(fig({ src: "https://assets.science.nasa.gov/dynamicimage/a/b.jpg" })), "https://assets.science.nasa.gov/dynamicimage/a/b.jpg?w=800&h=800&fit=clip");
eq("image library takes the medium file", src(fig({ src: "https://images-assets.nasa.gov/image/X/X~large.jpg" })), "https://images-assets.nasa.gov/image/X/X~medium.jpg");
for (const [label, o] of [
  ["no credit", { credit: null }], ["third party credit", { credit: "CSA/Joshua Kutryk" }], ["portrait shape", { w: 900, h: 1600 }],
  ["no size given", { w: "" }], ["too small", { w: 300, h: 200 }], ["foreign host", { src: "https://evil.example/a.jpg" }],
  ["look-alike host", { src: "https://www.nasa.gov.evil.example/a.jpg" }], ["subdomain not listed", { src: "https://x.www.nasa.gov/a.jpg" }],
  ["http", { src: "http://www.nasa.gov/a.jpg" }], ["a port", { src: "https://www.nasa.gov:8443/a.jpg" }], ["user info", { src: "https://a@www.nasa.gov/a.jpg" }],
  ["a PNG", { src: "https://www.nasa.gov/a.png" }], ["an SVG", { src: "https://www.nasa.gov/a.svg" }],
  ["a partner in the caption", { caption: "Astronaut of ESA (European Space Agency) waves." }], ["a partner in the alt text", { alt: "Image courtesy of someone" }],
  ["a portrait by its words", { alt: "Official portrait of an engineer" }], ["an award picture", { caption: "Honor Awards Ceremony photos." }],
  ["a table", { alt: "Table of results" }], ["a chart by its file name", { src: "https://www.nasa.gov/sky-chart.jpg" }],
]) eq(`refused: ${label}`, src(fig(o)), null);
eq("a picture without its own caption never borrows the next one", src(`<figure><img width="1600" height="900" src="${PIC}" /></figure><p>text</p>${fig({ src: "https://www.nasa.gov/b.png" })}`), null);
eq("the first qualifying picture wins", src(fig({ credit: "ESA" }) + fig({ src: "https://www.nasa.gov/second.jpg" })), "https://www.nasa.gov/second.jpg?w=800");
eq("a picture inside a table is skipped", src(`<table><tr><td>${fig()}</td></tr></table>`), null);

// ---- the story in the feed ----
const STORY = "https://www.nasa.gov/missions/artemis/rollout/";
const item = (link, html, cats = "Artemis", title = "Rollout") => `<item><title>${title}</title><link>${link}</link><category><![CDATA[${cats}]]></category><content:encoded><![CDATA[${html}]]></content:encoded></item>`;
const rss = (...items) => `<?xml version="1.0"?><rss><channel>${items.join("")}</channel></rss>`;
eq("the story is found by its link", (pick(rss(item("https://www.nasa.gov/other/", fig({ src: "https://www.nasa.gov/other.jpg" })), item(STORY, fig())), STORY) || {}).src, `${PIC}?w=800`);
eq("a link not in the feed has no picture", pick(rss(item(STORY, fig())), "https://www.nasa.gov/nope/"), null);
eq("APOD is dropped by category", pick(rss(item(STORY, fig(), "APOD")), STORY), null);
eq("APOD is dropped by link", pick(rss(item("https://science.nasa.gov/image-article/apod-2026-x/", fig())), "https://science.nasa.gov/image-article/apod-2026-x/"), null);
eq("an award story is skipped", pick(rss(item(STORY, fig(), "Artemis", "2026 Honor Awards")), STORY), null);

// ---- the function ----
const JPEG = "\xff\xd8\xff\xe0pretend-jpeg";
const FEED = rss(item(STORY, fig()));
const serve = (picture) => (u) => (u.endsWith("/feed/") ? upstream(FEED) : picture(u));
const good = () => upstream(JPEG, 200, { "content-type": "image/jpeg" });
const run = (body, key = KEY) => pic({ request: req("POST", key, body), env: { APP_KEY: KEY } });
const fetched = () => calls.map((c) => c.url);
const bytesOf = (res) => String.fromCharCode(...res.body);

clearCache(); mockFetch(serve(good));
eq("no key: 401 and nothing fetched", [(await call(pic, req("POST", ""))).status, calls.length], [401, 0]);
for (const [label, body] of [["no link", {}], ["a number", { link: 5 }], ["a foreign link", { link: "https://evil.example/a" }],
  ["http", { link: "http://www.nasa.gov/a" }], ["a port", { link: "https://www.nasa.gov:444/a" }], ["very long", { link: `${STORY}${"a".repeat(600)}` }]]) {
  eq(`bad request: ${label}`, (await run(body)).status, 400);
}
eq("a bad request fetches nothing", calls.length, 0);

let res = await run({ link: STORY, src: "https://evil.example/a.jpg", url: "https://evil.example/b.jpg" });
eq("the picture goes out as JPEG with its credit", [res.status, res.headers.get("content-type"), decodeURIComponent(res.headers.get("x-pic-credit")), res.headers.get("cache-control"), res.headers.get("x-content-type-options"), bytesOf(res)],
  [200, "image/jpeg", "NASA/John Kraus", "no-store", "nosniff", JPEG]);
eq("only the feed and the feed's own picture are fetched", fetched(), ["https://www.nasa.gov/news-release/feed/", `${PIC}?w=800`]);
eq("no cache key holds a link or an address", cacheKeys().filter((k) => /rocket|artemis\/rollout/.test(k)), []);
res = await run({ link: STORY });
eq("the second ask is served from the cache", [bytesOf(res), calls.length], [JPEG, 2]);

for (const [label, answer] of [
  ["an SVG", () => upstream("<svg/>", 200, { "content-type": "image/svg+xml" })],
  ["a PNG", () => upstream("\x89PNG\r\n\x1a\n", 200, { "content-type": "image/png" })],
  ["a wrong type", () => upstream(JPEG, 200, { "content-type": "text/html" })],
  ["a JPEG label on other bytes", () => upstream("<svg/>", 200, { "content-type": "image/jpeg" })],
  ["a declared size over the cap", () => upstream(JPEG, 200, { "content-type": "image/jpeg", "content-length": String(MAX_PIC + 1) })],
  ["a body over the cap", () => upstream("\xff\xd8\xff" + "x".repeat(MAX_PIC), 200, { "content-type": "image/jpeg" }, 65536)],
  ["a 404", () => upstream("no", 404, { "content-type": "image/jpeg" })],
  ["a redirect to another host", () => redirect("https://evil.example/a.jpg")],
  ["a redirect to http", () => redirect("http://www.nasa.gov/a.jpg")],
]) {
  clearCache(); mockFetch(serve(answer));
  const first = await call(pic, req("POST", KEY, { link: STORY }));
  const n = calls.length;
  const again = await call(pic, req("POST", KEY, { link: STORY }));
  eq(`${label}: no picture, and the refusal is kept`, [first.body, again.body, calls.length - n, fetched().some((u) => u.includes("evil"))], [{ picture: null }, { picture: null }, 0, false]);
}

for (const [label, answer] of [["a 500", () => upstream("", 500)], ["a 429", () => upstream("", 429)], ["a network fault", () => { throw new Error("down"); }]]) {
  clearCache(); mockFetch(serve(answer));
  await run({ link: STORY }); await run({ link: STORY });
  eq(`${label} is not kept as a refusal`, fetched().filter((u) => u.includes("rocket")).length, 2);
}

clearCache(); mockFetch(() => redirect("https://evil.example/feed"));
eq("a feed redirect off the feed hosts is 502", [(await run({ link: STORY })).status, calls.length], [502, 1]);
clearCache(); mockFetch(serve(good));
eq("a story not in the feed: no picture and no picture fetch", [(await call(pic, req("POST", KEY, { link: "https://www.nasa.gov/gone/" }))).body, calls.length], [{ picture: null }, 1]);

finish("test_pic");
