// The Stocks tile on Today (ZP-UI5): one pick's price, its change with an arrow and a sign, and the standing line
// "Information only, may be delayed." It reads the readings the Stocks card keeps in its own piece on this phone
// (no network call, nothing stored). The tile is hidden until the card has a reading. The tile is a link to More,
// where the card and its stock page live.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as sd from "./stocks-data.js";
import { t } from "./i18n.js";
import { ageText } from "./fresh.js";

// Pure: the tile's figures from a stocks doc, or null. Picks the first pick that has a price.
export function figures(raw) {
  const doc = sd.normalise(raw);
  const items = doc.last ? doc.last.items : [];
  for (const symbol of doc.picks) {
    const it = items.find((i) => i && i.symbol === symbol && typeof i.price === "number");
    if (!it) continue;
    const ch = sd.fmtChange(it);
    const mk = sd.dirMark(ch.dir);
    return { symbol, price: sd.fmtPrice(it.price), change: ch.text, dir: ch.dir, arrow: mk.arrow, word: mk.word.toLowerCase(), at: it.at || doc.last.fetchedAt };
  }
  return null;
}

const stocksCard = () => layout.cards().find((c) => c.type === "stocks" && !c.removed && !c.hidden) || null;

export function bind({ tile, alive }) {
  const card = stocksCard();
  if (!card) { tile.hidden = true; return; }
  const pid = card.pieceId || `p-${card.cid}`;
  const paint = (raw) => {
    if (!alive()) return;
    const f = figures(raw);
    tile.hidden = !f;
    if (!f) return;
    const age = f.at ? ageText(f.at) : "";
    const full = t("today.stocksFull", { symbol: f.symbol, price: f.price, dir: f.word, change: f.change }) + (age && `, ${age}`);
    tile.setAttribute("title", full);
    tile.setAttribute("aria-label", full);
    tile.dataset.dir = f.dir;
    tile.querySelector(".tile-num").textContent = f.price;
    const label = tile.querySelector(".tile-label");
    label.textContent = "";
    const arrow = document.createElement("span");
    arrow.className = "tile-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = f.arrow;
    label.append(arrow, ` ${f.symbol} ${f.change}${age && ` · ${age}`}`);
  };
  const read = async () => { try { paint(await pieces.handle(pid, "stocks", "doc").read()); } catch (err) { tile.hidden = true; } };
  const stop = pieces.watch(pid, () => { if (alive()) read(); });
  read();
  const onVisible = () => {
    if (!alive()) { document.removeEventListener("visibilitychange", onVisible); if (stop) stop(); return; }
    if (document.visibilityState === "visible") read();
  };
  document.addEventListener("visibilitychange", onVisible);
}
