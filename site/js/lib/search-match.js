// App search, the pure part (ZP-SEARCH1): folding, matching, ranking and the snippet. No storage, no
// network, no document. Every typed word must match (a word may match inside a longer word), accents
// and capitals are ignored, and a match in the title ranks above one in the body. Nothing here keeps
// the query anywhere.

// Folds text for matching and remembers where each folded character came from, so a hit can be marked
// in the original text. Lower case, no accents.
export function fold(text) {
  const src = String(text == null ? "" : text);
  let s = "";
  const map = [];
  let i = 0;
  for (const ch of src) {
    const f = ch.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    for (let k = 0; k < f.length; k++) { s += f[k]; map.push(i); }   // one map entry per UTF-16 unit, so indexes line up
    i += ch.length;
  }
  return { s, map, len: src.length };
}

// The typed words: at most 5, each at most 40 characters, folded.
export function words(q) {
  return fold(q).s.split(/[\s,.;:!?()"']+/u).filter(Boolean).slice(0, 5).map((w) => w.slice(0, 40));
}

const isWordStart = (s, at) => at === 0 || /[\s\p{P}]/u.test(s[at - 1]);

// How well one folded text answers one word: 0 none, 2 inside a word, 3 at the start of a word.
function hit(s, w) {
  let best = 0;
  for (let at = s.indexOf(w); at >= 0; at = s.indexOf(w, at + 1)) {
    if (isWordStart(s, at)) return 3;
    best = 2;
  }
  return best;
}

// The score of one item (title, body) for the words, or 0 when a word is missing everywhere.
// A title hit counts double. `extra` is searched like the body but never shown.
export function score(item, ws) {
  if (!ws.length) return 0;
  const title = fold(item.title).s;
  const body = fold(`${item.body || ""} ${item.extra || ""}`).s;
  let total = 0;
  for (const w of ws) {
    const a = hit(title, w) * 2;
    const b = hit(body, w);
    if (!a && !b) return 0;
    total += Math.max(a, b);
  }
  return total;
}

// A short piece of `text` around the first hit, as segments [{text, hit}] for the caller to draw
// (it escapes each one). Marks every word hit inside the piece.
export function snippet(text, ws, size = 110) {
  const src = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
  const f = fold(src);
  const spans = [];
  for (const w of ws) for (let at = f.s.indexOf(w); at >= 0; at = f.s.indexOf(w, at + 1)) {
    const from = f.map[at];
    const last = f.map[at + w.length - 1];
    spans.push([from, last + 1 + (src.codePointAt(last) > 0xffff ? 1 : 0)]);
  }
  spans.sort((x, y) => x[0] - y[0]);
  const first = spans.length ? spans[0][0] : 0;
  const start = Math.max(0, first - Math.floor(size * 0.35));
  const end = Math.min(src.length, start + size);
  const out = [];
  let pos = start;
  for (const [a, b] of spans) {
    if (b <= pos || a >= end) continue;
    const from = Math.max(a, pos);
    const to = Math.min(b, end);
    if (from > pos) out.push({ text: src.slice(pos, from), hit: false });
    out.push({ text: src.slice(from, to), hit: true });
    pos = to;
  }
  if (pos < end) out.push({ text: src.slice(pos, end), hit: false });
  if (start > 0 && out.length) out[0] = { ...out[0], text: "..." + out[0].text };
  if (end < src.length && out.length) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text + "..." };
  return out;
}

// Items that answer the query, best first. Items carry kind, title, body, extra, sort (a number: lower
// first inside equal scores) and anything else the screen needs. A stable order: score, then sort, then
// the order they came in.
export function rank(items, q) {
  const ws = words(q);
  if (!ws.length) return [];
  return items
    .map((item, i) => ({ item, i, s: score(item, ws) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => (y.s - x.s) || ((x.item.sort || 0) - (y.item.sort || 0)) || (x.i - y.i))
    .map((x) => x.item);
}
