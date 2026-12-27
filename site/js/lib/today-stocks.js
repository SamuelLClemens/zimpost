// The Stocks tile on Today (ZP-UI5): one pick's price, its change with an arrow and a sign, and the standing line
// "Information only, may be delayed." It reads the readings the Stocks card keeps in its own piece on this phone
// (no network call, nothing stored). The tile is hidden until the card has a reading. The tile is a link to More,
// where the card and its stock page live.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import { t } from "./i18n.js";

// The figures and their wording are in stocks-data.js. It loads with the first tile, not with the app (ENG-1, boot
// budget); the tile stays hidden until it is here, as it does until the card has a reading.
const loadData = () => import("./stocks-data.js");

// Pure: the tile's figures from a stocks doc, or null. Picks the first pick that has a price. `sd` is stocks-data.js.
export function figures(sd, raw) {
  const doc = sd.normalise(raw);
  const items = doc.last ? doc.last.items : [];
  for (const symbol of doc.picks) {
    const it = items.find((i) => i && i.symbol === symbol && typeof i.price === "number");
    if (!it) continue;
    const ch = sd.fmtChange(it);
    const mk = sd.dirMark(ch.dir);
    return { symbol, price: sd.fmtPrice(it.price), change: ch.text, dir: ch.dir, arrow: mk.arrow, word: mk.word.toLowerCase() };
  }
  return null;
}

const stocksCard = () => layout.cards().find((c) => c.type === "stocks" && !c.removed && !c.hidden) || null;

export const hasCard = () => stocksCard() !== null;

export function bind({ tile, alive }) {
  const card = stocksCard();
  if (!card) { tile.hidden = true; return; }
  const pid = card.pieceId || `p-${card.cid}`;
  const paint = (sd, raw) => {
    if (!alive()) return;
    const f = figures(sd, raw);
    tile.hidden = !f;
    if (!f) return;
    const full = t("today.stocksFull", { symbol: f.symbol, price: f.price, dir: f.word, change: f.change });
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
    label.append(arrow, ` ${f.symbol} ${f.change}`);
  };
  const read = async () => { try { paint(...await Promise.all([loadData(), pieces.handle(pid, "stocks", "doc").read()])); } catch (err) { tile.hidden = true; } };
  const stop = pieces.watch(pid, () => { if (alive()) read(); });
  read();
  const onVisible = () => {
    if (!alive()) { document.removeEventListener("visibilitychange", onVisible); if (stop) stop(); return; }
    if (document.visibilityState === "visible") read();
  };
  document.addEventListener("visibilitychange", onVisible);
}
