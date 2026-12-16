// Weather icons drawn in this repo (no icon CDN). Colours come from CSS classes.
const CLOUD = '<path class="cloud-fill" d="M20 46h26a10 10 0 0 0 1-19.9A14 14 0 0 0 20 29a8.5 8.5 0 0 0 0 17z"/>';
const SUN = '<circle class="sun-fill" cx="32" cy="32" r="11"/><path class="sun-line" d="M32 9v6M32 49v6M9 32h6M49 32h6M16 16l4 4M44 44l4 4M48 16l-4 4M20 44l-4 4"/>';
const ICONS = {
  sun: SUN,
  moon: '<path class="moon-fill" d="M40 10a22 22 0 1 0 14 38A18 18 0 0 1 40 10z"/>',
  partly: '<circle class="sun-fill" cx="24" cy="24" r="9"/><path class="sun-line" d="M24 6v4M6 24h4M11 11l3 3M37 11l-3 3"/>' + CLOUD,
  cloud: CLOUD,
  fog: CLOUD + '<path class="drop" d="M16 52h32M22 58h20"/>',
  rain: CLOUD + '<path class="drop" d="M24 50l-3 8M34 50l-3 8M44 50l-3 8"/>',
  snow: CLOUD + '<path class="drop" d="M24 52v4M34 52v4M44 52v4M22 54h4M32 54h4M42 54h4"/>',
  calendar: '<rect class="cal-ic-body" x="8" y="14" width="48" height="42" rx="7"/><path class="cal-ic-line" d="M8 27h48M21 8v12M43 8v12"/><circle class="cal-ic-dot" cx="22" cy="40" r="3.5"/><circle class="cal-ic-dot" cx="34" cy="40" r="3.5"/><circle class="cal-ic-dot" cx="46" cy="40" r="3.5"/>',
  note: '<path class="lst-ic-paper" d="M14 8h28l10 10v38H14z"/><path class="lst-ic-line" d="M22 28h22M22 37h22M22 46h14"/><path class="lst-ic-mark" d="M42 8v10h10z"/>',
  calm: '<path class="lst-ic-line" d="M32 50c-10-6-18-14-18-24 8 0 14 4 18 10 4-6 10-10 18-10 0 10-8 18-18 24zM32 36V16"/>',
  stocks: '<path class="stk-ic-line" d="M10 52V12M10 52h46M16 42l12-12 8 8 18-22"/><circle class="stk-ic-mark" cx="54" cy="16" r="4"/>',
  tools: '<path class="lst-ic-line" d="M14 50l22-22M40 12a12 12 0 0 0-12 16L12 44l8 8 16-16a12 12 0 0 0 16-12l-8 6-6-6 6-8z"/>',
  meals: '<path class="mls-ic-line" d="M8 36h48a24 24 0 0 1-48 0zM20 26c0-6 6-6 6-12M32 26c0-6 6-6 6-12M44 26c0-6 6-6 6-12"/><circle class="mls-ic-mark" cx="32" cy="46" r="4"/>',
  people: '<circle class="ppl-ic-mark" cx="32" cy="20" r="9"/><path class="ppl-ic-body" d="M12 54c0-12 9-20 20-20s20 8 20 20z"/>',
  habit: '<path class="hb-ic-line" d="M8 18h48M8 32h48M8 46h48"/><circle class="hb-ic-mark" cx="16" cy="18" r="5"/><circle class="hb-ic-mark" cx="28" cy="32" r="5"/><circle class="hb-ic-mark" cx="40" cy="46" r="5"/>',
  sports: '<circle class="spt-ic-ball" cx="32" cy="32" r="22"/><path class="spt-ic-seam" d="M10 32h44M32 10c-10 8-10 36 0 44M32 10c10 8 10 36 0 44"/>',
  tasks: '<path class="lst-ic-paper" d="M14 8h36v48H14z"/><path class="lst-ic-line" d="M22 22l4 4 8-8M22 40l4 4 8-8M40 24h6M40 42h6"/>',
  cart: '<path class="lst-ic-line" d="M6 12h8l6 30h30l5-20H17"/><circle class="lst-ic-mark" cx="24" cy="51" r="4.5"/><circle class="lst-ic-mark" cx="45" cy="51" r="4.5"/>',
  wallet: '<rect class="bud-ic-body" x="8" y="16" width="48" height="38" rx="7"/><path class="bud-ic-line" d="M14 16l26-8 4 8"/><rect class="bud-ic-mark" x="38" y="29" width="18" height="12" rx="4"/>',
  days: '<rect class="myc-ic-body" x="8" y="14" width="48" height="42" rx="7"/><path class="myc-ic-line" d="M8 27h48M21 8v12M43 8v12M19 41l7 7 13-14"/><circle class="myc-ic-mark" cx="46" cy="46" r="5"/>',
  news: '<path class="nw-ic-paper" d="M10 12h34v38a6 6 0 0 0 6 6H16a6 6 0 0 1-6-6z"/><path class="nw-ic-paper" d="M44 22h10v28a6 6 0 0 1-6 6"/><path class="nw-ic-line" d="M17 22h20M17 31h20M17 40h12"/>',
  tip: '<circle cx="21" cy="21" r="7"/><circle cx="43" cy="43" r="7"/><path d="M47 15L17 49"/>',
  units: '<path d="M10 32h44M18 24l-8 8 8 8M46 24l8 8-8 8"/>',
  timer: '<circle cx="32" cy="36" r="20"/><path d="M32 36V24M26 8h12"/>',
  dice: '<rect x="10" y="10" width="44" height="44" rx="9"/><path d="M22 22h.1M42 42h.1M32 32h.1M42 22h.1M22 42h.1"/>',
  pick: '<path d="M10 20l5 5 9-10M30 20h24M10 44l5 5 9-10M30 44h24"/>',
  storm: CLOUD + '<path class="bolt" d="M34 44l-7 10h6l-3 8 10-12h-6z"/>',
};

export function icon(kind) {
  return `<svg viewBox="0 0 64 64" role="img" aria-hidden="true">${ICONS[kind] || ICONS.cloud}</svg>`;
}
