// Team art: one small original drawing per team, hand-written for this repo. This file holds the English Premier
// League (2026-27); other leagues live in js/art/ and load only when followed. Each English club's drawing is an everyday object picked to have NO link to the club's badge, mascot or nickname: no crest,
// no letters, no animals or buildings a club uses. It is decoration only; the team name is always beside it.
// Loaded with import() and only while sports-data.js TEAM_ART is true. A team with no drawing gets none.
export const LEAGUE = "4328";

// [team, what it shows, SVG shapes in a 24 x 24 box]. Class "f" is a soft fill, "s" a solid one.
export const DRAWINGS = [
  ["Arsenal", "teapot", '<path class="f" d="M6 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M6 13 3 9M17 12c5-1 5 6-1 5M8 10c0-4 7-4 7 0M11.5 7V5"/>'],
  ["Aston Villa", "kite", '<path class="f" d="m14 3 6 6-8 7-5-9z"/><path d="M14 3l-2 13M7 7l13 2M12 16c-1 3-5 1-8 5M7 18l2 3"/>'],
  ["Bournemouth", "umbrella", '<path class="f" d="M3 12a9 8 0 0 1 18 0q-3-2-6 0-3-2-6 0-3-2-6 0z"/><path d="M12 4V2M12 11v8a2 2 0 0 0 4 0"/>'],
  ["Brentford", "cactus", '<path class="f" d="M10 21V6a2 2 0 0 1 4 0v15z"/><path d="M10 14H8a3 3 0 0 1-3-3V9M14 12h2a3 3 0 0 0 3-3V7M6 21h12"/>'],
  ["Brighton and Hove Albion", "mountains", '<path class="f" d="m2 20 7-13 5 9 3-5 5 9z"/><path d="m6.5 11.5 2.5 2 2.5-2"/>'],
  ["Chelsea", "snail", '<circle class="f" cx="10" cy="12" r="6"/><path d="M10 12a2 2 0 1 1 2 2 4 4 0 0 1-4-4M3 19h15c2 0 2-2 2-4V8M20 11l2-3"/>'],
  ["Coventry City", "mushroom", '<path class="f" d="M3 12a9 8 0 0 1 18 0z"/><path d="M9 12v6a3 3 0 0 0 6 0v-6"/><circle class="s" cx="9" cy="8.5" r="1"/><circle class="s" cx="15" cy="9" r="1.3"/>'],
  ["Crystal Palace", "turtle", '<path class="f" d="M3 16c0-12 14-12 14 0z"/><circle class="f" cx="20" cy="13" r="2.5"/><path d="M17 16l1-1.500M6 16v4M14 16v4M3 16l-2 1M8 11h4l2 5M8 11l-2 5M10 7v4"/>'],
  ["Everton", "bicycle", '<circle class="f" cx="6" cy="16" r="4"/><circle class="f" cx="18" cy="16" r="4"/><path d="m6 16 4-7h6l2 7M10 9l3 7 3-7M8 7h4M16 9l-1-3h3"/>'],
  ["Fulham", "crescent moon", '<path class="f" d="M15 3a9 9 0 1 0 6 14A8 8 0 0 1 15 3z"/><path d="M19 6v4M17 8h4"/>'],
  ["Hull City", "snowflake", '<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 2 3-2M9 20l3-2 3 2M3 11l3-1-1-4M21 13l-3 1 1 4M5 18l1-4-3-1M19 6l-1 4 3 1"/>'],
  ["Ipswich Town", "hot-air balloon", '<path class="f" d="M12 2a7 7 0 0 1 7 7c0 3-3 6-5 7h-4c-2-1-5-4-5-7a7 7 0 0 1 7-7z"/><path d="M12 2c-4 4-3 11-2 14M12 2c4 4 3 11 2 14M10 16v3M14 16v3M9.5 19h5v3h-5z"/>'],
  ["Leeds United", "pear", '<path class="f" d="M12 7c3 0 3 3 4 5s3 3 3 5c0 3-3 5-7 5s-7-2-7-5c0-2 2-3 3-5s1-5 4-5z"/><path d="M12 7c0-2 1-4 3-5M12.5 5c-2-3-5-2-5-2s1 3 5 2"/>'],
  ["Liverpool", "camping tent", '<path class="f" d="M12 5 3 20h18z"/><path d="M12 5l-2-3M12 5l2-3M12 11l-4 9M12 11l4 9M1 20h22"/>'],
  ["Manchester City", "pencil", '<path class="f" d="M16 3l5 5L9 20l-6 1 1-6z"/><path d="m4 15 5 5M13 6l5 5"/>'],
  ["Manchester United", "envelope", '<path class="f" d="M3 6h18v13H3z"/><path d="m3 7 9 7 9-7M3 19l6-7M21 19l-6-7"/>'],
  ["Newcastle United", "hourglass", '<path d="M5 3h14M5 21h14M7 3c0 5 5 7 5 9s-5 4-5 9M17 3c0 5-5 7-5 9s5 4 5 9"/><path class="s" d="M9 20c0-2 2-3 3-4 1 1 3 2 3 4zM10 7h4l-2 3z"/>'],
  ["Nottingham Forest", "drum", '<path class="f" d="M4 11v7c0 4 16 4 16 0v-7"/><ellipse cx="12" cy="11" rx="8" ry="3"/><path d="m5 13 4 7 3-6 3 6 4-7M4 2l7 8M20 2l-7 8"/>'],
  ["Sunderland", "sewing button", '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><circle class="s" cx="10" cy="10" r="1"/><circle class="s" cx="14" cy="10" r="1"/><circle class="s" cx="10" cy="14" r="1"/><circle class="s" cx="14" cy="14" r="1"/>'],
  ["Tottenham Hotspur", "mug", '<path class="f" d="M5 9h11v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M16 11h2a3 3 0 0 1 0 6h-2M8 6c-2-2 2-2 0-4M12 6c-2-2 2-2 0-4"/>'],
];

// The source's spelling may differ ("AFC Bournemouth", "Brighton & Hove Albion", "Wolves FC").
const key = (name) => String(name || "").toLowerCase().replace(/&/g, "and").replace(/\b(afc|fc)\b/g, "").replace(/\s+/g, " ").trim();
const SHORT = { brighton: "Brighton and Hove Albion", coventry: "Coventry City", hull: "Hull City", ipswich: "Ipswich Town", leeds: "Leeds United", "man city": "Manchester City", "man united": "Manchester United", newcastle: "Newcastle United", tottenham: "Tottenham Hotspur" };
const BY_NAME = new Map(DRAWINGS.map(([team, , shapes]) => [key(team), shapes]));
for (const [short, team] of Object.entries(SHORT)) BY_NAME.set(short, BY_NAME.get(key(team)));

// Further leagues, each in its own file. A failed load leaves that league with its colour marks.
const MORE = { "4391": () => import("../art/nfl.js") };
const leagues = new Map([[LEAGUE, { names: BY_NAME, box: "0 0 24 24", cls: "" }]]);

export async function load(followed) {
  await Promise.all((followed || []).filter((id) => Object.hasOwn(MORE, id) && !leagues.has(id)).map(async (id) => {
    try {
      const m = await MORE[id]();
      leagues.set(id, { names: new Map(m.DRAWINGS.map((d) => [key(d[0]), m.helmet(d)])), box: "16 22 182 154", cls: " spt-helmet" });
    } catch (err) { /* tried again at the next load */ }
  }));
}

// The drawing as SVG text, or "" when there is none. colour is the row's colour number (sports-data teamColour).
export function art(league, name, colour) {
  const set = leagues.get(league);
  const shapes = set && set.names.get(key(name));
  return shapes ? `<svg class="spt-art${set.cls} spt-a${Number(colour) || 0}" viewBox="${set.box}" aria-hidden="true" focusable="false">${shapes}</svg>` : "";
}

// Puts each team's drawing before its name inside a plain text line (the card's summary). teams holds
// [name shown in the line, svg text] in the order they appear. The line's textContent stays as it was.
export function dress(node, teams) {
  let rest = node.firstChild;
  for (const [shown, svg] of teams) {
    const at = rest && rest.data ? rest.data.indexOf(shown) : -1;
    if (at < 0 || !svg) continue;
    rest = rest.splitText(at);
    const box = document.createElement("template");
    box.innerHTML = svg;
    node.insertBefore(box.content, rest);
  }
}

// The drawings' own stylesheet, outside the start bundle. Resolves when it is in (or failed).
let style = null;
export function loadStyle() {
  if (!style) style = new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("../../css/sports-art.css", import.meta.url).href;
    link.onload = link.onerror = () => resolve();
    document.head.appendChild(link);
  });
  return style;
}
