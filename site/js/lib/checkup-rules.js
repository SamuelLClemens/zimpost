// Phone Checkup rules (slice 21, docs/phone-checkup-design.md). A fixed table: the same inputs always
// give the same plan. No model, no network, no storage here: pure functions only. The wording of the
// battery part was removed on 2026-12-08 (owner decision: a web page cannot read battery health).
// Safety rules (tested by scripts/test_checkup.js): no third-party cleaner or booster apps, no
// advice to force-close apps, a backup step before any step that deletes, no factory reset, no hidden
// codes or developer settings.

export const PHONES = [
  { id: "iphone15", label: "iPhone 15 or later" },
  { id: "iphone14", label: "iPhone 14 or earlier" },
  { id: "pixel", label: "Pixel" },
  { id: "samsung", label: "Samsung" },
  { id: "android", label: "Other Android" },
];

export const BIGGEST = [
  { id: "photos", label: "Photos and videos" },
  { id: "apps", label: "Apps" },
  { id: "other", label: "Something else" },
];

const isIphone = (p) => p === "iphone15" || p === "iphone14";

// Where the storage numbers live, per phone (vendor support pages; see the design table).
export const WHERE = {
  iphone15: { storage: "Settings > General > iPhone Storage" },
  iphone14: { storage: "Settings > General > iPhone Storage" },
  pixel: { storage: "Settings > Storage" },
  samsung: { storage: "Settings > Battery and device care > Storage" },
  android: { storage: "Settings > Storage" },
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
      out.push({ id: "S1", title: "Storage: free space soon", basis: "ESTIMATED: a Zimpost threshold, not a maker figure",
        steps: ["Less than 10 percent of your storage is free, which can slow the phone and stop updates.", "Work through the steps below, biggest category first."] });
    } else if (free < 20) {
      out.push({ id: "S2", title: "Storage: a light cleanup", basis: "ESTIMATED: a Zimpost threshold, not a maker figure",
        steps: ["Between 10 and 20 percent of your storage is free.", "A short cleanup now keeps it comfortable."] });
    }
  }
  if (inp.biggest === "photos") {
    out.push({ id: "S3", title: "Storage: photos and videos", basis: "Apple and Google support pages",
      steps: ["First, make sure your photos are backed up and that you can open them from the backup.",
        isIphone(phone) ? "Then empty Recently Deleted in Photos." : "Then empty the trash in your photos app.",
        isIphone(phone) ? "Then turn on Optimize iPhone Storage in Settings > Photos." : "Then use Free up space in Settings > Storage."] });
  } else if (inp.biggest === "apps") {
    out.push({ id: "S4", title: "Storage: apps", basis: "Apple and Google support pages",
      steps: [isIphone(phone) ? "Open Settings > General > iPhone Storage and tap Offload Unused Apps. Your data stays." : "Open Settings > Storage and tap Free up space."] });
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
