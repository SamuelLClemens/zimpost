// Today (look D, ZP-UI3): the date and a summary sentence built from counts, the Next up tile, then the card
// stack in this order: weather, To-do, Calendar, notes and lists, money, News, Tools, the rest. The order applies
// until the person moves a card (layout.ordered); after that their own order shows.
import { renderStack } from "../lib/cards.js";
import { bind } from "../lib/today-sum.js";
import { bind as bindStocks, hasCard as hasStocks } from "../lib/today-stocks.js";
import { esc } from "../lib/dom.js";
import { t, d } from "../lib/i18n.js";

const ORDER = ["weather", "todo", "calendar", "mycal", "shopping", "notes", "stocks", "budget", "news", "tools", "calm", "glance"];
const rank = (card) => { const i = ORDER.indexOf(card.type); return i < 0 ? ORDER.length : i; };

export function render(root) {
  root.dataset.screen = "today";
  renderStack(root, null, { rank, barLast: true });
  const now = new Date();
  const hello = document.createElement("div");
  hello.className = "today-hello";
  hello.innerHTML = `<p class="today-date" data-no-units>${esc(d(now, { weekday: "long", day: "numeric", month: "long" }))}</p><p class="today-sum" aria-live="polite"></p>`;
  root.prepend(hello);
  const tile = document.createElement("a");
  tile.className = "tile";
  tile.href = "#/calendar";
  tile.hidden = true;
  tile.innerHTML = `<span class="tile-head"><span class="wcard-icon tile-chip" aria-hidden="true"></span><span class="tile-name">${esc(t("today.nextUp"))}</span></span><span class="tile-num"></span><span class="tile-label"></span>`;
  const stack = root.querySelector(".stack");
  const after = stack.querySelector('.wcard[data-type="todo"]') || stack.querySelector('.wcard[data-type="weather"]');
  if (after) after.after(tile); else stack.prepend(tile);
  bind({ el: hello.querySelector(".today-sum"), tile, alive: () => root.isConnected });
  // The Stocks tile sits right after the Next up tile; it exists only when the person has a Stocks card, and stays
  // hidden until that card has a reading.
  if (hasStocks()) {
    const money = document.createElement("a");
    money.className = "tile tile-money";
    money.href = "#/more";
    money.hidden = true;
    money.innerHTML = `<span class="tile-head"><span class="wcard-icon tile-chip" aria-hidden="true"></span><span class="tile-name">${esc(t("today.stocksName"))}</span></span><span class="tile-num"></span><span class="tile-label"></span><span class="tile-fine">${esc(t("today.stocksFine"))}</span>`;
    tile.after(money);
    bindStocks({ tile: money, alive: () => root.isConnected });
  }
}
