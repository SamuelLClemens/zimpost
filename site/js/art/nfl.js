// Team art for the NFL: our own helmet in team colours, carrying either the initial of the team name in a plain
// hand-drawn block letter or our own picture of the name (owner, 2027-01-02). Nothing is traced, and no letter
// style, picture or shell arrangement is meant to resemble a club's logo or helmet. Loaded only through
// lib/team-art.js (switch: TEAM_ART).
export const LEAGUE = "4391";

const SHELL = "M44 150C30 138 22 116 24 94C28 52 64 28 108 30C146 32 173 55 178 88L179 96L136 101L126 124L149 154L143 164L112 168L98 154L62 158Z";
const BARS = "M135 108L182 103L189 128L178 160L146 162M130 130H188M164 106L166 160";
// Mid grey: at least 3:1 against the light and the dark card, so a dark or a white shell keeps its outline.
export const EDGE = "#767d8c";

export function helmet([, , shell, trim, mask, ink, emblem, marks]) {
  return `<path d="${SHELL}" fill="${shell}" stroke="${EDGE}" stroke-width="8" stroke-linejoin="round"/>`
    + `<path d="${marks || "M38 72C58 40 124 28 170 70"}" fill="none" stroke="${trim}" stroke-width="${marks ? 8 : 13}" stroke-linecap="round"/>`
    + `<g transform="translate(48 66) scale(3)" color="${ink}" fill="none" stroke="${ink}" stroke-width="2.2">${emblem.replaceAll("%", shell)}</g>`
    + `<path d="${BARS}" fill="none" stroke="${EDGE}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${BARS}" fill="none" stroke="${mask}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// [team, what it shows, shell, stripe, face mask, emblem colour, emblem shapes in a 24 x 24 box; % in them is the shell colour, then
// optionally the team's own trim lines in place of the stripe over the top]
export const DRAWINGS = [
  ["Arizona Cardinals", "perched bird", "#b3202f", "#ffffff", "#c3c7cf", "#ffffff", '<path class="s" d="M9 3l3 4c4 1 6 4 6 8l4 6-7-3c-6 2-10-2-9-8L2 9l5-2z"/><circle cx="9" cy="8" r="1" fill="%" stroke="none"/><path d="M10 18v4M14 18v4M4 22h15"/>'],
  ["Atlanta Falcons", "letter F", "#b3202f", "#14161c", "#14161c", "#ffffff", '<path d="M17 4H8v16M8 12h7" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Baltimore Ravens", "standing raven", "#4b2a7b", "#f2b21b", "#f2b21b", "#ffffff", '<path class="s" d="M3 7l6-3c4-1 6 2 6 5l7 10-4 1-4-4c-5 2-9-2-8-7z"/><circle cx="10" cy="7" r="1" fill="%" stroke="none"/><path d="M10 17v5M13 16v6"/>'],
  ["Buffalo Bills", "letter B", "#1f55b0", "#b3202f", "#ffffff", "#ffffff", '<path d="M7 4v16h7a4 4 0 0 0 0-8H7M7 4h6a4 4 0 0 1 0 8" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Carolina Panthers", "sitting cat", "#1f55b0", "#14161c", "#c3c7cf", "#ffffff", '<path class="s" d="M7 2l2 3h2l2-3v7c3 2 5 6 4 12H6c-1-5 0-9 2-12z"/><path d="M17 21c5 0 5-6 2-8"/>'],
  ["Chicago Bears", "bear face", "#e4571b", "#1b2a4a", "#ffffff", "#1b2a4a", '<circle class="s" cx="6" cy="6" r="3"/><circle class="s" cx="18" cy="6" r="3"/><circle class="s" cx="12" cy="13" r="8.500"/><ellipse cx="12" cy="17" rx="4" ry="3" fill="%" stroke="none"/><g fill="%" stroke="none"><circle cx="8.500" cy="11" r="1.300"/><circle cx="15.500" cy="11" r="1.300"/></g><circle class="s" cx="12" cy="16" r="1.200"/>'],
  ["Cincinnati Bengals", "tiger face", "#14161c", "#e4571b", "#e4571b", "#ffffff", '<path class="s" d="M3 3l6 3h6l6-3-1 9c0 6-4 10-8 10S4 18 4 12z"/><path d="M12 6v4M9 7l1 3M15 7l-1 3M4 13l4 1M20 13l-4 1" stroke="%" stroke-width="1.400"/><g fill="%" stroke="none"><circle cx="8.500" cy="11.500" r="1.200"/><circle cx="15.500" cy="11.500" r="1.200"/><path d="M10 16h4l-2 2.500z"/></g>'],
  ["Cleveland Browns", "letter B", "#4a2c1d", "#e4571b", "#e4571b", "#ffffff", '<path d="M7 4v16h7a4 4 0 0 0 0-8H7M7 4h6a4 4 0 0 1 0 8" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Dallas Cowboys", "cowboy hat", "#1b2a4a", "#c3c7cf", "#c3c7cf", "#ffffff", '<path class="s" d="M7 15c0-6 1-10 3-10l2 2 2-2c2 0 3 4 3 10z"/><path d="M2 14c2 6 18 6 20 0"/><path d="M7 13h10" stroke="%" stroke-width="1.400"/>'],
  ["Denver Broncos", "letter B", "#ffffff", "#e4571b", "#1b2a4a", "#1b2a4a", '<path d="M7 4v16h7a4 4 0 0 0 0-8H7M7 4h6a4 4 0 0 1 0 8" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Detroit Lions", "lion face", "#14161c", "#1f55b0", "#c3c7cf", "#ffffff", '<path class="s" d="M12 1l3 3 4 0 0 4 3 3-2 3 1 5-5 0-4 4-4-4-5 0 1-5-2-3 3-3 0-4 4 0z"/><circle cx="12" cy="12.500" r="5.500" fill="%" stroke="none"/><g class="s"><circle cx="10" cy="11" r="1"/><circle cx="14" cy="11" r="1"/><path d="M10.500 14h3L12 16z"/></g>'],
  ["Green Bay Packers", "packing crate", "#1f5c43", "#f2b21b", "#f2b21b", "#f2b21b", '<path class="f" d="M3 5h18v15H3z"/><path d="M3 9h18M3 16h18M7 9l10 7M7 5v4M17 5v4"/>'],
  ["Houston Texans", "cowboy boot", "#ffffff", "#b3202f", "#1b2a4a", "#1b2a4a", '<path class="s" d="M7 2h9v11c0 2 6 3 6 6v3h-8v-2l-3 0v2H6c1-5 2-7 1-12z"/><path d="M9 6c1 2 4 2 5 0" stroke="%" stroke-width="1.400"/>'],
  ["Indianapolis Colts", "foal head", "#1f55b0", "#ffffff", "#ffffff", "#ffffff", '<path class="s" d="M6 1l3 5h6l3-5 1 9-2 5v5c0 4-8 4-8 0v-5l-4-5z"/><g fill="%" stroke="none"><circle cx="9" cy="11" r="1.200"/><circle cx="15" cy="11" r="1.200"/><circle cx="10.500" cy="20" r="1"/><circle cx="13.500" cy="20" r="1"/><path d="M11 7h2l-.500 8h-1z"/></g>', "M36 74V132M47 64V142"],
  ["Jacksonville Jaguars", "letter J", "#0a6e72", "#f2b21b", "#14161c", "#ffffff", '<path d="M10 4h6v11a5 5 0 0 1-10 1" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Kansas City Chiefs", "letter C", "#f2b21b", "#b3202f", "#ffffff", "#14161c", '<path d="M18 7a8 8 0 1 0 0 10" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Las Vegas Raiders", "letter R", "#14161c", "#c3c7cf", "#c3c7cf", "#ffffff", '<path d="M7 20V4h6a4.500 4.500 0 0 1 0 9H7M13 13l5 7" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Los Angeles Chargers", "phone charger", "#8fc4ea", "#f2b21b", "#1b2a4a", "#1b2a4a", '<path class="s" d="M6 7h12v6a6 6 0 0 1-12 0z"/><path d="M9 2v5M15 2v5M12 19v3"/>'],
  ["Los Angeles Rams", "ram", "#f2b21b", "#1f55b0", "#1f55b0", "#1b2a4a", '<path class="s" d="M3 10c0-3 10-4 13-1l2-4 4 3-1 4-3 0c0 4-3 5-6 5H7c-3 0-4-3-4-7z"/><path d="M6 16v6M9 17v5M13 17v5M16 15v7M19 5c-4-3-6 3-2 3"/>'],
  ["Miami Dolphins", "letter D", "#0a6e72", "#e4571b", "#ffffff", "#ffffff", '<path d="M7 4v16h4a8 8 0 0 0 0-16z" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Minnesota Vikings", "longship", "#f2b21b", "#4b2a7b", "#4b2a7b", "#4b2a7b", '<path class="s" d="M2 13c2 1 3 2 5 2h10c3 0 4-3 4-7l2 1c0 7-3 11-8 11H9c-4 0-6-3-7-7z"/><path d="M12 15V2M7 4h10v8H7z"/>'],
  ["New England Patriots", "letter P", "#1b2a4a", "#b3202f", "#ffffff", "#ffffff", '<path d="M7 20V4h6a4.500 4.500 0 0 1 0 9H7" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["New Orleans Saints", "halo", "#14161c", "#f2b21b", "#f2b21b", "#f2b21b", '<ellipse cx="12" cy="5" rx="7" ry="2.500"/><circle class="s" cx="12" cy="12.500" r="3.500"/><path class="s" d="M5 22c0-8 14-8 14 0z"/>'],
  ["New York Giants", "giant footprint", "#b3202f", "#1f55b0", "#ffffff", "#ffffff", '<path class="s" d="M8 9c4-2 9 0 8 4s-2 4-2 7-6 4-7 0 0-3-1-6 0-4 2-5z"/><g class="s"><circle cx="7" cy="5" r="2.200"/><circle cx="11.500" cy="3.500" r="1.700"/><circle cx="15" cy="4.500" r="1.500"/><circle cx="18" cy="7" r="1.300"/></g>'],
  ["New York Jets", "letter J", "#1f5c43", "#ffffff", "#ffffff", "#ffffff", '<path d="M10 4h6v11a5 5 0 0 1-10 1" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>', "M32 88H62M36 102H66M44 116H60"],
  ["Philadelphia Eagles", "letter E", "#c3c7cf", "#1f5c43", "#1f5c43", "#14161c", '<path d="M17 4H7v16h10M7 12h8" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Pittsburgh Steelers", "steel beam", "#f2b21b", "#14161c", "#14161c", "#14161c", '<path class="s" d="M3 3h18v4h-7v10h7v4H3v-4h7V7H3z"/>'],
  ["San Francisco 49ers", "pickaxe", "#b3202f", "#f2b21b", "#ffffff", "#ffffff", '<path d="M3 10C8 2 17 2 22 9M13 5 7 22" stroke-width="3"/>'],
  ["Seattle Seahawks", "letter S", "#1f5c43", "#1b2a4a", "#c3c7cf", "#ffffff", '<path d="M17 6c-2-3-10-3-10 2s10 3 10 8-8 5-11 2" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter"/>'],
  ["Tampa Bay Buccaneers", "treasure chest", "#b3202f", "#e4571b", "#14161c", "#ffffff", '<path class="s" d="M3 10c0-8 18-8 18 0zM3 12h18v9H3z"/><path d="M12 12v4" stroke="%" stroke-width="3"/>'],
  ["Tennessee Titans", "stone column", "#b3202f", "#1b2a4a", "#ffffff", "#ffffff", '<path class="s" d="M4 2h16v3H4zM5 19h14v3H5z"/><path d="M8 6v12M12 6v12M16 6v12"/>'],
  ["Washington Commanders", "officer cap", "#f2b21b", "#5a1414", "#5a1414", "#5a1414", '<path class="s" d="M3 8c2-6 16-6 18 0l-3 6H6z"/><path d="M6 17c3 3 9 3 12 0" stroke-width="3"/><circle cx="12" cy="9" r="2" fill="%" stroke="none"/>'],
];
