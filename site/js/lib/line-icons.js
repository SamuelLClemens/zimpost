// One drawn line-icon set (ZP-TODAY-B): 24 px, 2 px round strokes, the same style as the tab bar. Colour is
// currentColor, so the caller sets it. No emoji stands in for an icon. Pure strings, no DOM.
const PATHS = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 17h.01"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  bag: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  note: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  coffin: '<path d="M9 3h6l3 5-2 13H8L6 8zM12 8v7M9.5 10.5h5"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9H11a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3H9M12 7v10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
};

export function line(name, extra = "") {
  return `<svg class="li${extra ? " " + extra : ""}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || ""}</svg>`;
}

// The eight moon phases (0 new, 2 first quarter, 4 full, 6 last quarter): an outline circle and the lit part.
// Waxing phases are lit on the right; waning ones are the same shape turned over.
const LIT = ["", "M12 3A9 9 0 0 1 12 21A5 9 0 0 0 12 3z", "M12 3A9 9 0 0 1 12 21z", "M12 3A9 9 0 0 1 12 21A5 9 0 0 1 12 3z", "M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3z"];
export function moonIcon(index) {
  const i = ((Number(index) % 8) + 8) % 8;
  const wane = i > 4;
  const lit = LIT[wane ? 8 - i : i];
  const part = lit ? `<path class="li-lit" d="${lit}"${wane ? ' transform="translate(24 0) scale(-1 1)"' : ""}/>` : "";
  return `<svg class="li li-moon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/>${part}</svg>`;
}
