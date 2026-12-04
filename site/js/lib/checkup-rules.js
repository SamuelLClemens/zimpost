// Phone Checkup rules (slice 21, docs/phone-checkup-design.md). A fixed table: the same inputs always
// give the same plan. No model, no network, no storage here: pure functions only. The wording of the
// battery steps is waiting for review by Omer Hanegbi or Omri Siri before launch.
// Safety rules (tested by scripts/test_checkup.js): no third-party cleaner or booster apps, no
// advice to force-close apps, a backup step before any step that deletes, no factory reset, no hidden
// codes or developer settings, battery service only through the maker or its authorised providers.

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

// Where each number lives, per phone (vendor support pages; see the design table).
export const WHERE = {
  iphone15: { battery: "Settings > Battery > Battery Health", storage: "Settings > General > iPhone Storage" },
  iphone14: { battery: "Settings > Battery > Battery Health & Charging", storage: "Settings > General > iPhone Storage" },
  pixel: { battery: "Settings > Battery > Battery health (Pixel 8a and later)", storage: "Settings > Storage" },
  samsung: { battery: "Samsung Members > Support > Phone diagnostics > Battery status", storage: "Settings > Battery and device care > Storage" },
  android: { battery: "", storage: "Settings > Storage" },
};

const CHARGE_LIMIT = {
  iphone15: "Open Settings > Battery > Charging and choose a charge limit.",
  iphone14: "Open Settings > Battery > Battery Health & Charging and turn on Optimized Battery Charging.",
  pixel: "Look in Settings > Battery for the charging options your Pixel offers and turn on the protective one.",
  samsung: "Open Settings > Battery and turn on Battery protection (One UI 6.1 and later).",
  android: "Look in Settings > Battery for a charging protection option and turn it on if your phone has one.",
};

const num = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

// inp: { phone, capacity, cycles, status, total, used, biggest }. Returns [{ id, title, steps, basis }].
export function makePlan(inp) {
  const phone = PHONES.some((p) => p.id === inp.phone) ? inp.phone : "android";
  const cap = num(inp.capacity);
  const cycles = num(inp.cycles);
  const total = num(inp.total);
  const used = num(inp.used);
  const out = [];

  // Battery.
  if (isIphone(phone) && cap !== null && cap >= 0 && cap <= 100) {
    if (cap < 80) {
      out.push({ id: "B2", title: "Battery: consider a service", basis: "Apple support, battery and performance",
        steps: ["Your battery holds less than 80 percent of its original capacity.", "Consider a battery service from Apple or an Apple authorised provider."] });
    } else if (phone === "iphone14" || (cycles !== null && cycles < 1000)) {
      out.push({ id: phone === "iphone14" ? "B1" : "B3", title: "Battery: within its design range", basis: "Apple support, battery and performance",
        steps: ["Your battery is within the range Apple designs it for.", "Nothing to do now. Check again in a few months."] });
    }
  }
  if ((phone === "pixel" && inp.status === "reduced") || (phone === "samsung" && (inp.status === "weak" || inp.status === "bad"))) {
    out.push({ id: "B4", title: "Battery: consider a service", basis: "The status word your phone shows",
      steps: ["Your phone reports a worn battery.", "Consider an official battery service from the maker or its authorised providers."] });
  }
  out.push({ id: "B5", title: "Battery: protect it when charging", basis: "Maker support pages",
    steps: [CHARGE_LIMIT[phone]] });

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
  for (const p of PHONES) for (const st of ["", "reduced", "weak"]) {
    for (const big of ["photos", "apps", "other"]) {
      for (const cap of ["", "70", "90"]) {
        for (const used of ["", "95", "85", "50"]) {
          rows.push(...makePlan({ phone: p.id, capacity: cap, cycles: "100", status: st, total: used ? "100" : "", used, biggest: big }));
        }
      }
    }
  }
  return rows.map((r) => [r.title, r.basis, ...r.steps].join(" "));
}
