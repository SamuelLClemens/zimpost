// Runs with: jsc -m scripts/test_checkup.js (macOS, no Node). Phone Checkup: the six advice safety
// rules against every plan the rules can produce, determinism, and a ban on network use in the page.
import { makePlan, allText } from "../site/js/lib/checkup-rules.js";
import { setStrings } from "../site/js/lib/i18n.js";

const STR = JSON.parse(read("site/strings/en.json"));
setStrings(STR);

let failed = 0;
function ok(label, cond, detail) {
  if (!cond) failed++;
  print(cond ? "ok  " : "FAIL", label, cond ? "" : detail || "");
}

const texts = allText();
const joined = texts.join("\n").toLowerCase();
ok("plans exist", texts.length > 30, String(texts.length));
const banned = ["cleaner", "booster", "force close", "force-close", "force quit", "force-quit", "swipe away",
  "factory reset", "erase all content", "*#", "developer options", "third-party"];
for (const b of banned) ok(`never says "${b}"`, joined.indexOf(b) === -1, b);

// A backup step comes before any step that deletes or empties photos.
const photoPlans = [];
for (const phone of ["iphone15", "iphone14", "pixel", "samsung", "android"]) {
  photoPlans.push(makePlan({ phone, biggest: "photos" }).find((x) => x.id === "S3"));
}
for (const p of photoPlans) {
  const steps = p.steps.map((s) => s.toLowerCase());
  const del = steps.findIndex((s) => /empty|delete|free up/.test(s));
  const back = steps.findIndex((s) => /backed up|backup/.test(s));
  ok("backup before delete", back !== -1 && back < del, JSON.stringify(steps));
}

// The battery part was removed on 2026-12-08: no plan mentions a battery.
ok("no battery in any plan", joined.indexOf("battery") === -1);
const pageText = read("site/checkup/index.html") + read("site/checkup/checkup.js") + Object.keys(STR).filter((k) => k.indexOf("checkup.") === 0 && k.indexOf("checkup.where.") !== 0).map((k) => JSON.stringify(STR[k])).join(" ");
ok("no battery on the page", !/battery/i.test(pageText));

// Same inputs, same plan.
const a = JSON.stringify(makePlan({ phone: "iphone15", total: "128", used: "120", biggest: "photos" }));
const b = JSON.stringify(makePlan({ phone: "iphone15", total: "128", used: "120", biggest: "photos" }));
ok("deterministic", a === b);
const ids = (inp) => makePlan(inp).map((x) => x.id).join(",");
ok("old battery inputs are ignored", ids({ phone: "iphone14", capacity: "79", cycles: "900", status: "weak" }) === "");
ok("low storage", ids({ phone: "pixel", total: "100", used: "95" }).indexOf("S1") !== -1);
ok("junk numbers ignored", ids({ phone: "pixel", total: "x", used: "" }) === "");

// The page and the rules never use the network, a beacon, a socket, cookies or the URL.
const files = ["site/checkup/checkup.js", "site/checkup/index.html", "site/js/lib/checkup-rules.js"];
const forbid = ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "EventSource", "document.cookie", "location.search", "location.hash", "history.pushState", "<script>", "https://", "http://", "style=\""];
for (const f of files) {
  const text = read(f);
  for (const w of forbid) ok(`${f} has no ${w}`, text.indexOf(w) === -1, w);
}
const html = read("site/checkup/index.html");
// ZP-I18N1: the page reads its words from strings/en.json on our own origin, so connect-src is 'self' (it was
// 'none'). Nothing the person types is ever sent: the only request is the layer's GET of that one file.
ok("page CSP has connect-src self", html.indexOf("connect-src 'self'") !== -1);
const headers = read("site/_headers");
ok("headers CSP for /checkup/", /\/checkup\/\*\n(.*\n)*?\s+Content-Security-Policy: .*connect-src 'self'/.test(headers));
const layer = read("site/js/lib/i18n.js");
ok("the layer has exactly one fetch, a GET of strings/<lang>.json", (layer.match(/fetcher\(/g) || []).length === 1 && layer.indexOf("strings/${v}.json") !== -1 && layer.indexOf("method") === -1 && layer.indexOf("body") === -1);

ok("visible disclaimer on the page", html.indexOf("id=\"ck-disclaimer\"") !== -1 && STR["checkup.disclaimer"].indexOf("not a diagnosis") !== -1);

print(failed ? `${failed} failed` : "all ok");
if (failed) throw new Error("test_checkup failed");
