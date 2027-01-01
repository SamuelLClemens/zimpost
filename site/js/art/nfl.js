// Team art for the NFL: our own helmet drawing with an everyday object on the side, hand-written for this repo.
// No object is linked to a club's logo, mascot or nickname, and no shell colour is meant to match the club's
// real helmet. No letters, nothing traced. Loaded only through lib/team-art.js (switch: TEAM_ART).
export const LEAGUE = "4391";

const SHELL = "M44 150C30 138 22 116 24 94C28 52 64 28 108 30C146 32 173 55 178 88L179 96L136 101L126 124L149 154L143 164L112 168L98 154L62 158Z";
const BARS = "M135 108L182 103L189 128L178 160L146 162M130 130H188M164 106L166 160";
// Mid grey: at least 3:1 against the light and the dark card, so a dark or a white shell keeps its outline.
export const EDGE = "#767d8c";

export function helmet([, , shell, trim, mask, ink, emblem]) {
  return `<path d="${SHELL}" fill="${shell}" stroke="${EDGE}" stroke-width="8" stroke-linejoin="round"/>`
    + `<path d="M38 72C58 40 124 28 170 70" fill="none" stroke="${trim}" stroke-width="13"/>`
    + `<g transform="translate(48 66) scale(3)" color="${ink}" fill="none" stroke="${ink}" stroke-width="2.2">${emblem}</g>`
    + `<path d="${BARS}" fill="none" stroke="${EDGE}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${BARS}" fill="none" stroke="${mask}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// [team, what it shows, shell, stripe, face mask, emblem colour, emblem shapes in a 24 x 24 box]
export const DRAWINGS = [
  ["Arizona Cardinals", "mug", "#b3202f", "#ffffff", "#c3c7cf", "#ffffff", '<path class="f" d="M5 9h11v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M16 11h2a3 3 0 0 1 0 6h-2M8 6c-2-2 2-2 0-4M12 6c-2-2 2-2 0-4"/>'],
  ["Atlanta Falcons", "ladder", "#b3202f", "#14161c", "#14161c", "#ffffff", '<path d="M7 2v20M17 2v20M7 6h10M7 11h10M7 16h10"/>'],
  ["Baltimore Ravens", "umbrella", "#4b2a7b", "#f2b21b", "#f2b21b", "#ffffff", '<path class="f" d="M3 12a9 8 0 0 1 18 0q-3-2-6 0-3-2-6 0-3-2-6 0z"/><path d="M12 4V2M12 11v8a2 2 0 0 0 4 0"/>'],
  ["Buffalo Bills", "table lamp", "#1f55b0", "#b3202f", "#ffffff", "#ffffff", '<path class="f" d="M8 3h8l4 9H4z"/><path d="M12 12v8M7 21h10"/>'],
  ["Carolina Panthers", "key", "#1f55b0", "#14161c", "#c3c7cf", "#ffffff", '<circle class="f" cx="7" cy="12" r="5"/><path d="M12 12h10M18 12v5M22 12v4"/>'],
  ["Chicago Bears", "pear", "#e4571b", "#1b2a4a", "#ffffff", "#1b2a4a", '<path class="f" d="M12 7c3 0 3 3 4 5s3 3 3 5c0 3-3 5-7 5s-7-2-7-5c0-2 2-3 3-5s1-5 4-5z"/><path d="M12 7c0-2 1-4 3-5M12.5 5c-2-3-5-2-5-2s1 3 5 2"/>'],
  ["Cincinnati Bengals", "hot-air balloon", "#14161c", "#e4571b", "#e4571b", "#ffffff", '<path class="f" d="M12 2a7 7 0 0 1 7 7c0 3-3 6-5 7h-4c-2-1-5-4-5-7a7 7 0 0 1 7-7z"/><path d="M12 2c-4 4-3 11-2 14M12 2c4 4 3 11 2 14M10 16v3M14 16v3M9.5 19h5v3h-5z"/>'],
  ["Cleveland Browns", "bicycle", "#4a2c1d", "#e4571b", "#e4571b", "#ffffff", '<circle class="f" cx="6" cy="16" r="4"/><circle class="f" cx="18" cy="16" r="4"/><path d="m6 16 4-7h6l2 7M10 9l3 7 3-7M8 7h4M16 9l-1-3h3"/>'],
  ["Dallas Cowboys", "teapot", "#1b2a4a", "#c3c7cf", "#c3c7cf", "#ffffff", '<path class="f" d="M6 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M6 13 3 9M17 12c5-1 5 6-1 5M8 10c0-4 7-4 7 0M11.5 7V5"/>'],
  ["Denver Broncos", "mushroom", "#ffffff", "#e4571b", "#1b2a4a", "#1b2a4a", '<path class="f" d="M3 12a9 8 0 0 1 18 0z"/><path d="M9 12v6a3 3 0 0 0 6 0v-6"/><circle class="s" cx="9" cy="8.5" r="1"/><circle class="s" cx="15" cy="9" r="1.3"/>'],
  ["Detroit Lions", "open book", "#14161c", "#1f55b0", "#c3c7cf", "#ffffff", '<path class="f" d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z"/><path d="M12 6v13"/>'],
  ["Green Bay Packers", "kite", "#1f5c43", "#f2b21b", "#f2b21b", "#f2b21b", '<path class="f" d="m14 3 6 6-8 7-5-9z"/><path d="M14 3l-2 13M7 7l13 2M12 16c-1 3-5 1-8 5M7 18l2 3"/>'],
  ["Houston Texans", "apple", "#ffffff", "#b3202f", "#1b2a4a", "#1b2a4a", '<path class="f" d="M12 8c3-3 8-1 8 4 0 4-3 9-5 9-1 0-2-1-3-1s-2 1-3 1c-2 0-5-5-5-9 0-5 5-7 8-4z"/><path d="M12 8c0-3 1-5 4-6"/>'],
  ["Indianapolis Colts", "pencil", "#1f55b0", "#ffffff", "#ffffff", "#ffffff", '<path class="f" d="M16 3l5 5L9 20l-6 1 1-6z"/><path d="m4 15 5 5M13 6l5 5"/>'],
  ["Jacksonville Jaguars", "snowflake", "#0a6e72", "#f2b21b", "#14161c", "#ffffff", '<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 2 3-2M9 20l3-2 3 2M3 11l3-1-1-4M21 13l-3 1 1 4M5 18l1-4-3-1M19 6l-1 4 3 1"/>'],
  ["Kansas City Chiefs", "anchor", "#f2b21b", "#b3202f", "#ffffff", "#14161c", '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.500V21M8 11h8M4 14c0 4 4 7 8 7s8-3 8-7"/>'],
  ["Las Vegas Raiders", "carrot", "#14161c", "#c3c7cf", "#c3c7cf", "#ffffff", '<path class="f" d="M14 7c2 1 4 3 3 5L4 21l6-13c1-2 3-2 4-1z"/><path d="M15 7l2-5M16 8l5-3M9 12l3 1M7 16l2 1"/>'],
  ["Los Angeles Chargers", "turtle", "#8fc4ea", "#f2b21b", "#1b2a4a", "#1b2a4a", '<path class="f" d="M3 16c0-12 14-12 14 0z"/><circle class="f" cx="20" cy="13" r="2.5"/><path d="M17 16l1-1.500M6 16v4M14 16v4M3 16l-2 1M8 11h4l2 5M8 11l-2 5M10 7v4"/>'],
  ["Los Angeles Rams", "spoon", "#f2b21b", "#1f55b0", "#1f55b0", "#1b2a4a", '<ellipse class="f" cx="12" cy="7" rx="5" ry="6"/><path d="M12 13v9"/>'],
  ["Miami Dolphins", "mountains", "#0a6e72", "#e4571b", "#ffffff", "#ffffff", '<path class="f" d="m2 20 7-13 5 9 3-5 5 9z"/><path d="m6.5 11.5 2.5 2 2.5-2"/>'],
  ["Minnesota Vikings", "scissors", "#f2b21b", "#4b2a7b", "#4b2a7b", "#4b2a7b", '<circle class="f" cx="6" cy="18" r="3"/><circle class="f" cx="18" cy="18" r="3"/><path d="M8 16 18 3M16 16 6 3"/>'],
  ["New England Patriots", "sewing button", "#1b2a4a", "#b3202f", "#ffffff", "#ffffff", '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><circle class="s" cx="10" cy="10" r="1"/><circle class="s" cx="14" cy="10" r="1"/><circle class="s" cx="10" cy="14" r="1"/><circle class="s" cx="14" cy="14" r="1"/>'],
  ["New Orleans Saints", "light bulb", "#14161c", "#f2b21b", "#f2b21b", "#f2b21b", '<path class="f" d="M12 2a7 7 0 0 1 4 12.500V17H8v-2.500A7 7 0 0 1 12 2z"/><path d="M9 20h6M10 23h4"/>'],
  ["New York Giants", "envelope", "#b3202f", "#1f55b0", "#ffffff", "#ffffff", '<path class="f" d="M3 6h18v13H3z"/><path d="m3 7 9 7 9-7M3 19l6-7M21 19l-6-7"/>'],
  ["New York Jets", "snail", "#ffffff", "#1f5c43", "#1f5c43", "#1f5c43", '<circle class="f" cx="10" cy="12" r="6"/><path d="M10 12a2 2 0 1 1 2 2 4 4 0 0 1-4-4M3 19h15c2 0 2-2 2-4V8M20 11l2-3"/>'],
  ["Philadelphia Eagles", "eyeglasses", "#c3c7cf", "#1f5c43", "#1f5c43", "#14161c", '<circle class="f" cx="6" cy="14" r="4"/><circle class="f" cx="18" cy="14" r="4"/><path d="M10 13q2-2 4 0M2 14l2-7M22 14l-2-7"/>'],
  ["Pittsburgh Steelers", "leaf", "#f2b21b", "#14161c", "#14161c", "#14161c", '<path class="f" d="M20 4C9 3 3 9 5 19c10 2 16-4 15-15z"/><path d="M3 21 15 9"/>'],
  ["San Francisco 49ers", "crescent moon", "#b3202f", "#f2b21b", "#ffffff", "#ffffff", '<path class="f" d="M15 3a9 9 0 1 0 6 14A8 8 0 0 1 15 3z"/><path d="M19 6v4M17 8h4"/>'],
  ["Seattle Seahawks", "hourglass", "#1f5c43", "#1b2a4a", "#c3c7cf", "#ffffff", '<path d="M5 3h14M5 21h14M7 3c0 5 5 7 5 9s-5 4-5 9M17 3c0 5-5 7-5 9s5 4 5 9"/><path class="s" d="M9 20c0-2 2-3 3-4 1 1 3 2 3 4zM10 7h4l-2 3z"/>'],
  ["Tampa Bay Buccaneers", "magnet", "#b3202f", "#e4571b", "#14161c", "#ffffff", '<path class="f" d="M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0z"/><path d="M4 7h5M15 7h5"/>'],
  ["Tennessee Titans", "paintbrush", "#b3202f", "#1b2a4a", "#ffffff", "#ffffff", '<path class="f" d="M9 13l-1 5c-1 3-3 3-5 3 2-2 1-6 5-8z"/><path d="M9 13 19 3l2 2-10 10z"/>'],
  ["Washington Commanders", "sock", "#f2b21b", "#5a1414", "#5a1414", "#5a1414", '<path class="f" d="M8 2h8v11l-5 7a4 4 0 0 1-6-5l3-3z"/><path d="M8 6h8"/>'],
];
