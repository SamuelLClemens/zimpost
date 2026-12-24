// The Stocks tile on Today (ZP-UI5): one pick's price, its change with an arrow and a sign, and the standing line
// "Information only, may be delayed." It reads the readings the Stocks card keeps in its own piece on this phone
// (no network call, nothing stored). The tile is hidden until the card has a reading. The tile is a link to More,
// where the card and its stock page live.
import * as layout from "./layout.js";
import * as pieces from "./pieces.js";
import * as sd from "./stocks-data.js";
import { t } from "./i18n.js";

// Pure: the tile's figures from a stocks doc, or null. Picks the first pick that has a price.
export function figures(raw) {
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
  const paint = (raw) => {
    if (!alive()) return;
    const f = figures(raw);
    tile.hidden = !f;
    // ZP-START-1: the line above says it, so the card's own tile rests on Today until the person asks (the line opens it).
    for (const el of tile.parentElement.querySelectorAll('.wcard[data-type="stocks"][data-collapsed="1"]')) el.classList.toggle("is-quiet", !!f);
    if (!f) return;
    const full = t("today.stocksFull", { symbol: f.symbol, price: f.price, dir: f.word, change: f.change });
    tile.onclick = (e) => {
      const card = tile.parentElement.querySelector('.wcard[data-type="stocks"]');
      if (!card) return;          // no card on Today: the link goes to More
      e.preventDefault();
      card.classList.remove("is-quiet");
      if (card.dataset.collapsed === "1") card.querySelector(".wcard-fold").click();
      card.scrollIntoView({ block: "center" });   // clear of the tab bar
    };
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
  const read = async () => { try { paint(await pieces.handle(pid, "stocks", "doc").read()); } catch (err) { tile.hidden = true; } };
  const stop = pieces.watch(pid, () => { if (alive()) read(); });
  read();
  const onVisible = () => {
    if (!alive()) { document.removeEventListener("visibilitychange", onVisible); if (stop) stop(); return; }
    if (document.visibilityState === "visible") read();
  };
  document.addEventListener("visibilitychange", onVisible);
}
