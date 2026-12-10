// Phone Checkup rules (slice 21, docs/phone-checkup-design.md). A fixed table: the same inputs always
// give the same plan. No model, no network, no storage here: pure functions only. The wording of the
// battery part was removed on 2026-12-08 (owner decision: a web page cannot read battery health).
import { t } from "./i18n.js";

// Words come from strings/en.json through the layer (ZP-I18N1); labels below are keys, shown with t().
// Safety rules (tested by scripts/test_checkup.js): no third-party cleaner or booster apps, no
// advice to force-close apps, a backup step before any step that deletes, no factory reset, no hidden
// codes or developer settings.

export const PHONES = [
  { id: "iphone15", label: "checkup.phone.iphone15" },
  { id: "iphone14", label: "checkup.phone.iphone14" },
  { id: "pixel", label: "checkup.phone.pixel" },
  { id: "samsung", label: "checkup.phone.samsung" },
  { id: "android", label: "checkup.phone.android" },
];

export const BIGGEST = [
  { id: "photos", label: "checkup.big.photos" },
  { id: "apps", label: "checkup.big.apps" },
  { id: "other", label: "checkup.big.other" },
];

const isIphone = (p) => p === "iphone15" || p === "iphone14";

// Where the storage numbers live, per phone (vendor support pages; see the design table).
export const WHERE = {
  iphone15: { storage: "checkup.where.iphone" },
  iphone14: { storage: "checkup.where.iphone" },
  pixel: { storage: "checkup.where.android" },
  samsung: { storage: "checkup.where.samsung" },
  android: { storage: "checkup.where.android" },
};

const num = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

// inp: { phone, total, used, biggest }. Returns [{ id, title, steps, basis }].
export function makePlan(inp) {
  const phone = PHONES.some((p) => p.id === inp.phone) ? inp.phone : "android";
  const total = num(inp.total);
  const used = num(inp.used);
  const out = [];

  // Storage.
  if (total !== null && used !== null && total > 0 && used >= 0 && used <= total) {
    const free = ((total - used) / total) * 100;
    if (free < 10) {
      out.push({ id: "S1", title: t("checkup.s1.title"), basis: t("checkup.basis.estimated"),
        steps: [t("checkup.s1.a"), t("checkup.s1.b")] });
    } else if (free < 20) {
      out.push({ id: "S2", title: t("checkup.s2.title"), basis: t("checkup.basis.estimated"),
        steps: [t("checkup.s2.a"), t("checkup.s2.b")] });
    }
  }
  if (inp.biggest === "photos") {
    out.push({ id: "S3", title: t("checkup.s3.title"), basis: t("checkup.basis.support"),
      steps: [t("checkup.s3.backup"),
        t(isIphone(phone) ? "checkup.s3.emptyIphone" : "checkup.s3.emptyAndroid"),
        t(isIphone(phone) ? "checkup.s3.optimizeIphone" : "checkup.s3.freeUpAndroid")] });
  } else if (inp.biggest === "apps") {
    out.push({ id: "S4", title: t("checkup.s4.title"), basis: t("checkup.basis.support"),
      steps: [t(isIphone(phone) ? "checkup.s4.iphone" : "checkup.s4.android")] });
  }
  return out;
}

// Every string a plan can contain, for the safety test.
export function allText() {
  const rows = [];
  for (const p of PHONES) {
    for (const big of ["photos", "apps", "other"]) {
      for (const used of ["", "95", "85", "50"]) {
        rows.push(...makePlan({ phone: p.id, total: used ? "100" : "", used, biggest: big }));
      }
    }
  }
  return rows.map((r) => [r.title, r.basis, ...r.steps].join(" "));
}
