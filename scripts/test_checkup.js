// Runs with: jsc -m scripts/test_checkup.js (macOS, no Node). Phone Checkup: the six advice safety
// rules against every plan the rules can produce, determinism, and a ban on network use in the page.
import { makePlan, allText } from "../site/js/lib/checkup-rules.js";

let failed = 0;
function ok(label, cond, detail) {
  if (!cond) failed++;
  print(cond ? "ok  " : "FAIL", label, cond ? "" : detail || "");
}

const texts = allText();
const joined = texts.join("\n").toLowerCase();
ok("plans exist", texts.length > 100, String(texts.length));
const banned = ["cleaner", "booster", "battery saver", "force close", "force-close", "force quit", "force-quit", "swipe away",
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

// Battery service points only to the maker or its authorised providers.
for (const t of texts.filter((x) => /service/i.test(x))) ok("service via maker only", /maker|Apple|authorised/.test(t), t);

// Same inputs, same plan.
const a = JSON.stringify(makePlan({ phone: "iphone15", capacity: "78", cycles: "400", total: "128", used: "120", biggest: "photos" }));
const b = JSON.stringify(makePlan({ phone: "iphone15", capacity: "78", cycles: "400", total: "128", used: "120", biggest: "photos" }));
ok("deterministic", a === b);
const ids = (inp) => makePlan(inp).map((x) => x.id).join(",");
ok("iphone under 80 percent", ids({ phone: "iphone14", capacity: "79" }).startsWith("B2"));
ok("iphone 80 percent or more", ids({ phone: "iphone14", capacity: "85" }).startsWith("B1"));
ok("low storage", ids({ phone: "pixel", total: "100", used: "95" }).indexOf("S1") !== -1);
ok("junk numbers ignored", ids({ phone: "pixel", capacity: "abc", total: "x", used: "" }) === "B5");

// The page and the rules never use the network, a beacon, a socket, cookies or the URL.
const files = ["site/checkup/checkup.js", "site/checkup/index.html", "site/js/lib/checkup-rules.js"];
const forbid = ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "EventSource", "document.cookie", "location.search", "location.hash", "history.pushState", "<script>", "https://", "http://", "style=\""];
for (const f of files) {
  const text = read(f);
  for (const w of forbid) ok(`${f} has no ${w}`, text.indexOf(w) === -1, w);
}
const html = read("site/checkup/index.html");
ok("page CSP has connect-src none", html.indexOf("connect-src 'none'") !== -1);
const headers = read("site/_headers");
ok("headers CSP for /checkup/", /\/checkup\/\*\n(.*\n)*?\s+Content-Security-Policy: .*connect-src 'none'/.test(headers));

ok("visible disclaimer on the page", html.indexOf("id=\"ck-disclaimer\"") !== -1 && html.indexOf("not a diagnosis") !== -1);

print(failed ? `${failed} failed` : "all ok");
if (failed) throw new Error("test_checkup failed");
