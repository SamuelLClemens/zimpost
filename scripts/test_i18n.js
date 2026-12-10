// Runs with: jsc -m scripts/test_i18n.js. The string layer (ZP-I18N1): lookup, placeholders, plurals,
// fallback and counting of missing keys, the language allowlist, loading and a failed load.
import * as i18n from "../site/js/lib/i18n.js";

let failed = 0;
function eq(label, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  print(ok ? "ok  " : "FAIL", label, ok ? "" : `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
}

// Not loaded yet: readable words, never an empty label or a raw key.
eq("readable fallback", i18n.t("news.tryAgain"), "Try again");
eq("readable fallback, one word", i18n.t("home.retry"), "Retry");
eq("counted", i18n.stats().missing.indexOf("home.retry") !== -1, true);
eq("fallback keeps the values", i18n.t("shell.version", { v: "abc123" }), "Version abc123");
eq("fallback keeps several values", i18n.t("home.expand", { title: "Weather" }), "Expand Weather");

i18n.setStrings({ "a.hello": "Hello {name}", "a.files": { one: "{n} file", other: "{n} files" }, "a.keep": "{x} stays {x}" });
eq("placeholder", i18n.t("a.hello", { name: "Dana" }), "Hello Dana");
eq("unknown placeholder stays", i18n.t("a.hello"), "Hello {name}");
eq("plural one", i18n.t("a.files", { n: 1 }), "1 file");
eq("plural other", i18n.t("a.files", { n: 3 }), "3 files");
eq("plural zero", i18n.t("a.files", { n: 0 }), "0 files");
eq("value with braces is not re-expanded", i18n.t("a.hello", { name: "{x}" }), "Hello {x}");
eq("same placeholder twice", i18n.t("a.keep", { x: "1" }), "1 stays 1");
eq("number format", i18n.n(1234.5, { maximumFractionDigits: 1 }, "en-US"), "1,234.5");
eq("date format", i18n.d(new Date(Date.UTC(2026, 11, 11, 12)), { day: "numeric", month: "short", timeZone: "UTC" }, "en-US"), "Dec 11");

// A key missing from the active language falls back to English and is counted.
i18n.setStrings({ "a.hello": "Hello {name}" }, "en");
const before = i18n.stats().missingCount;
eq("missing key", i18n.t("a.other.thing"), "Thing");
eq("missing counted", i18n.stats().missingCount, before + 1);

// Language allowlist: anything else is English. dir follows the validated language.
eq("allowed", i18n.pickLang("en"), "en");
eq("case folded", i18n.pickLang("EN"), "en");
eq("unknown is english", i18n.pickLang("xx"), "en");
eq("script text is english", i18n.pickLang("<script>"), "en");
eq("non string is english", i18n.pickLang({}, 5, null), "en");
eq("first allowed wins", i18n.pickLang("zz", "en"), "en");
eq("he is not shipped", i18n.LANGS.indexOf("he"), -1);
eq("dir en", i18n.dirOf("en"), "ltr");
eq("dir he", i18n.dirOf("he"), "rtl");
eq("dir he-IL", i18n.dirOf("he-IL"), "rtl");
const doc = { documentElement: {} };
eq("applyDocument returns the validated value", i18n.applyDocument("he", doc), "en");
eq("applyDocument sets lang and dir", [doc.documentElement.lang, doc.documentElement.dir], ["en", "ltr"]);

// Bad shapes are refused.
let threw = false;
try { i18n.setStrings({ a: 5 }); } catch (err) { threw = true; }
eq("bad shape refused", threw, true);

// Loading: success, one retry, and a failed load that still leaves a working (readable) layer.
const good = { ok: true, json: async () => ({ "z.go": "Go now" }) };
let calls = 0;
const run = async () => {
  eq("load ok", await i18n.load("en", async () => good), true);
  eq("loaded text", i18n.t("z.go"), "Go now");
  eq("an unknown language loads english", await i18n.load("xx", async (url) => { calls += 1; eq("url", url.slice(-15), "strings/en.json"); return good; }), true);
  calls = 0;
  eq("retry once then fail", await i18n.load("en", async () => { calls += 1; throw new Error("offline"); }), false);
  eq("two tries", calls, 2);
  eq("a bad status fails too", await i18n.load("en", async () => ({ ok: false })), false);
  eq("a failed load keeps the earlier words", i18n.t("z.go"), "Go now");
  print(failed ? `${failed} failed` : "all ok");
  if (failed) throw new Error("test_i18n failed");
};
run().catch((err) => { print("FAIL", String(err)); throw err; });
