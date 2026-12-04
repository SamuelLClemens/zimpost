// Stocks card (slices 11 and 12): a short list of picks with the day's change, a table of figures,
// today's range, a line drawn from closing readings kept on this phone, and the data provider's own
// analyst rating counts with provider and date. Information only: the card gives no advice of its
// own, ranks nothing and carries no links that earn money. Tickers are typed on the phone and live
// in this card's doc piece; they travel to /api/stocks in a POST body, never in an address.
// Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as sd from "../lib/stocks-data.js";

export const manifest = {
  id: "stocks",
  title: "Stocks",
  icon: "stocks",
  group: "money",
  sizes: ["compact", "full"],
  defaults: { size: "full", collapsed: true, config: {} },
  configFields: [],
  data: "doc",
  refresh: { visible: true, minutes: 5 },
  sharing: "shareable",
};

export const DISCLAIMER = "Information only, may be delayed.";
const FRESH_MS = 60 * 1000;
let seq = 0;

const PROBLEMS = {
  not_configured: "Stock data is not switched on yet. It needs a free data key saved as a secret in Cloudflare Pages.",
  no_key: "Add the app key in Settings to load stock data.",
  unauthorized: "The app key was not accepted. Check it in Settings.",
  offline: "No internet. Showing the last readings.",
  rate_limited: "The data source is busy. Try again in a minute.",
  source_refused: "The data source refused the request. The key may need checking.",
};

export async function render(host, ctx) {
  const uid = `stk-${++seq}`;
  let doc = sd.normalise(await ctx.piece.read());
  let items = doc.last ? doc.last.items : [];
  let fetchedAt = doc.last ? doc.last.fetchedAt : 0;
  let note = "";
  let problem = "";
  let busy = false;
  let opened = new Set();
  host.innerHTML = '<div class="stk"></div>';
  const root = host.firstChild;
  const full = () => ctx.size !== "compact";

  const save = async (next) => {
    try {
      await ctx.piece.write(next);
      doc = next;
      return true;
    } catch (err) {
      note = "Not saved. Check the phone's storage and try again.";
      return false;
    }
  };

  const byKey = () => new Map(items.map((i) => [i.symbol, i]));

  function rowHtml(sym, it) {
    const x = `<button class="btn-quiet stk-x" type="button" data-act="del" data-sym="${esc(sym)}" aria-label="Remove ${esc(sym)}">Remove</button>`;
    if (!it) return `<li class="stk-row"><span class="stk-sym">${esc(sym)}</span><span class="stk-na">${busy ? "Loading" : "No reading yet"}</span>${x}</li>`;
    if (it.error) return `<li class="stk-row"><span class="stk-sym">${esc(sym)}</span><span class="stk-na">${it.error === "no_data" ? "No data for this symbol" : "Could not load"}</span>${x}</li>`;
    const ch = sd.fmtChange(it);
    const more = full() ? detailHtml(it) : "";
    return `<li class="stk-row"><span class="stk-sym">${esc(sym)}</span><span class="stk-px">${esc(sd.fmtPrice(it.price))}</span>
      <span class="stk-ch is-${ch.dir}">${esc(ch.text)}</span>${x}${more}</li>`;
  }

  function indicatorHtml(symbol, days) {
    if (!doc.sma) return "";
    const r = sd.sma(days, doc.sma);
    return `<p class="stk-ind"><span class="stk-tag">Indicator</span> ${doc.sma}-day average of the readings on this phone: ${r ? `${esc(sd.fmtPrice(r.avg))}. The latest reading is ${r.side} it.` : `needs ${doc.sma} days of readings, ${days.length} so far.`}</p>`;
  }

  function detailHtml(it) {
    const rows = sd.ratingsRows(it.ratings);
    const line = sd.historySvg(doc.days[it.symbol]);
    const days = doc.days[it.symbol] || [];
    return `<details class="stk-more" data-sym="${esc(it.symbol)}"${opened.has(it.symbol) ? " open" : ""}><summary>Details for ${esc(it.symbol)}</summary>
      <table class="stk-table"><tbody>
        <tr><th scope="row">Open</th><td>${esc(sd.fmtPrice(it.open))}</td></tr>
        <tr><th scope="row">Day low to high</th><td>${esc(sd.fmtPrice(it.low))} to ${esc(sd.fmtPrice(it.high))}</td></tr>
        <tr><th scope="row">Previous close</th><td>${esc(sd.fmtPrice(it.prev))}</td></tr>
        <tr><th scope="row">52 weeks</th><td>${esc(sd.weekRange(it))}</td></tr>
        <tr><th scope="row">Average volume, 10 days</th><td>${esc(sd.fmtVolume(it.avgVol))}</td></tr>
        <tr><th scope="row">Market cap</th><td>${esc(sd.fmtCap(it.cap))}</td></tr>
      </tbody></table>
      ${sd.rangeSvg(it)}
      ${line ? `<p class="stk-cap">Closing readings on this phone since ${esc(days[0][0])}</p>${line}` : '<p class="stk-cap">A line of closing readings appears after three days on this phone.</p>'}
      ${indicatorHtml(it.symbol, days)}
      ${rows ? `<h3 class="stk-h">Analyst ratings</h3>
        <p class="stk-cap">Counts from ${esc(it.ratings.provider)}, period ${esc(it.ratings.period)}. These are the provider's figures, not ours.</p>
        <ul class="stk-rate">${rows.map((r) => `<li><span class="stk-rl">${esc(r.label)}</span><span class="stk-rb"><span data-css="width:${Number(r.w) || 0}%"></span></span><span class="stk-rn">${Number(r.n) || 0}</span></li>`).join("")}</ul>` : ""}
    </details>`;
  }

  function paint() {
    const text = root.querySelector("input[type='text']");
    opened = new Set([...root.querySelectorAll("details[open]")].map((d) => d.dataset.sym));
    const draft = text ? text.value : "";
    const hadFocus = text && document.activeElement === text;
    const map = byKey();
    const list = doc.picks.length ? `<ul class="stk-list">${doc.picks.map((s) => rowHtml(s, map.get(s))).join("")}</ul>` : '<p class="wcard-note">No picks yet. Type a ticker symbol and tap Add.</p>';
    const msg = problem ? `<p class="hint" role="alert">${esc(problem)}</p>` : "";
    root.innerHTML = `<form class="stk-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">Ticker symbol</label>
      <input id="${uid}" type="text" maxlength="10" placeholder="Symbol" autocapitalize="characters" spellcheck="false" enterkeyhint="done">
      <button class="btn" type="submit">Add</button></form>
      ${note ? `<p class="hint" role="alert">${esc(note)}</p>` : ""}${msg}${list}
      <div class="stk-opt"><label for="${uid}-i">Indicator (your setting)</label>
        <select id="${uid}-i" data-act="sma"><option value="0">Off</option>${sd.SMA_CHOICES.map((n) => `<option value="${n}"${doc.sma === n ? " selected" : ""}>${n}-day average</option>`).join("")}</select></div>
      <div class="stk-foot"><button class="btn-quiet" type="button" data-act="refresh"${busy ? " disabled" : ""}>${busy ? "Refreshing..." : "Refresh"}</button>
      <p class="stk-info">${DISCLAIMER}${fetchedAt ? ` Source: Finnhub, as of ${esc(sd.asOf(fetchedAt))}.` : ""}</p></div>`;
    const t2 = root.querySelector("input[type='text']");
    t2.value = draft;
    mark();
    if (hadFocus) t2.focus();
    ctx.summary(doc.picks.length ? `${doc.picks.length} pick${doc.picks.length === 1 ? "" : "s"}${fetchedAt ? `, as of ${sd.asOf(fetchedAt)}` : ""}` : "No picks yet");
  }

  const mark = () => {
    const t = root.querySelector("input[type='text']");
    if (t && t.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty;
  };
  root.addEventListener("input", mark);

  async function refresh(force) {
    if (busy || !doc.picks.length) { paint(); return; }
    if (!force && fetchedAt && Date.now() - fetchedAt < FRESH_MS) { paint(); return; }
    busy = true;
    problem = "";
    paint();
    try {
      const res = await ctx.api("stocks", { symbols: doc.picks, detail: full() });
      items = Array.isArray(res.items) ? res.items : [];
      fetchedAt = typeof res.fetchedAt === "number" ? res.fetchedAt : Date.now();
      const next = sd.recordDay(doc, items, new Date().toLocaleDateString("en-CA"));
      next.last = { fetchedAt, items };
      await save(next);
    } catch (err) {
      problem = PROBLEMS[err && err.code] || "Could not load stock data. Showing the last readings.";
    }
    busy = false;
    paint();
  }

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const t = root.querySelector("input[type='text']");
    const res = sd.addPick(doc, t.value);
    if (res.error === "bad") { note = "Use letters and numbers only, up to 10 characters."; paint(); return; }
    if (res.error === "dup") { note = "That symbol is already in the list."; t.value = ""; paint(); return; }
    if (res.error === "full") { note = `The list holds at most ${sd.MAX_PICKS} picks.`; paint(); return; }
    note = "";
    if (await save(res.doc)) t.value = "";
    paint();
    await refresh(true);
  });

  root.addEventListener("change", async (event) => {
    if (event.target.dataset.act !== "sma") return;
    await save(sd.setIndicator(doc, Number(event.target.value)));
    paint();
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.act === "del") {
      await save(sd.removePick(doc, btn.dataset.sym));
      items = items.filter((i) => i.symbol !== btn.dataset.sym);
      paint();
    } else if (btn.dataset.act === "refresh") await refresh(true);
  });

  const onVisible = () => {
    if (!root.isConnected) { document.removeEventListener("visibilitychange", onVisible); return; }
    if (document.visibilityState === "visible") refresh(false);
  };
  document.addEventListener("visibilitychange", onVisible);

  paint();
  await refresh(false);
}
