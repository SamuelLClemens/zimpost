// Stocks card (slices 11 and 12): a short list of picks with the day's change, a table of figures,
// today's range, a line drawn from closing readings kept on this phone, and the data provider's own
// analyst rating counts with provider and date. Information only: the card gives no advice of its
// own, ranks nothing and carries no links that earn money. Tickers are typed on the phone and live
// in this card's doc piece; they travel to /api/stocks in a POST body, never in an address.
// Name search: typing a company name asks /api/stocks for matching symbols; tapping one adds it.
// Touches only host and ctx.
import { esc } from "../lib/dom.js";
import * as sd from "../lib/stocks-data.js";
import { chartNote, isOld } from "../lib/stocks-note.js";
import { once, stamp, isFresh, ageText } from "../lib/fresh.js";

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

const DISCLAIMER = "Information only, may be delayed.";
const FRESH_MS = 60 * 1000;
const SEARCH_WAIT_MS = 350;
const SEARCH_MIN = 2;
let seq = 0;

const PROBLEMS = {
  not_configured: "Stock data is not switched on yet. It needs a free data key saved as a secret in Cloudflare Pages.",
  no_key: "Add the app key in Settings to load stock data.",
  unauthorized: "The app key was not accepted. Check it in Settings.",
  offline: "No internet. Showing the last readings.",
  rate_limited: "The data source is busy. Try again in a minute.",
  source_refused: "The data source refused the request. The key may need checking.",
};

// Merges a reply into the kept readings, symbol by symbol. A symbol that failed keeps its old price and time.
export function mergeItems(old, got, oldAt = 0, now = Date.now()) {
  const kept = new Map(old.map((i) => [i.symbol, i.at || !oldAt ? i : { ...i, at: oldAt }]));
  for (const n of got) {
    if (!n || !n.symbol) continue;
    const o = kept.get(n.symbol);
    if (n.error) { if (!o || typeof o.price !== "number") kept.set(n.symbol, n); continue; }
    const { age, ...fields } = n;
    kept.set(n.symbol, { ...(o && !o.error ? o : {}), ...fields, at: stamp(n.age === undefined ? null : n, now) });
  }
  return [...kept.values()];
}

export async function render(host, ctx) {
  const uid = `stk-${++seq}`;
  let doc = sd.normalise(await ctx.piece.read());
  let items = doc.last ? doc.last.items : [];
  let fetchedAt = doc.last ? doc.last.fetchedAt : 0;
  let note = "";
  let problem = "";
  let busy = false;
  let opened = new Set();
  let matches = [];
  let found = "";
  let searchSeq = 0;
  let sel = "";
  let range = "day";
  let timer = 0;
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

  // The symbol is a button: it picks which stock the page above the list shows.
  const label = (sym) => `<button class="stk-pickbtn" type="button" data-act="sel" data-sym="${esc(sym)}" aria-pressed="${sym === chosen()}"><span class="stk-sym">${esc(sym)}${doc.names[sym] ? `<span class="stk-name">${esc(doc.names[sym])}</span>` : ""}</span></button>`;

  // The stock shown on the page: the person's choice, else the first pick that has a reading.
  function chosen() {
    const map = byKey();
    if (sel && doc.picks.includes(sel) && map.get(sel) && typeof map.get(sel).price === "number") return sel;
    const first = doc.picks.find((s) => map.get(s) && typeof map.get(s).price === "number");
    return first || "";
  }

  // The stock page (look D): a big price, the change with an arrow and a sign, a range switch and one chart.
  function pageHtml() {
    const sym = chosen();
    if (!sym || !full()) return "";
    const it = byKey().get(sym);
    const ch = sd.fmtChange(it);
    const mk = sd.dirMark(ch.dir);
    const days = doc.days[sym] || [];
    const pts = sd.rangePoints(days, range);
    let chart;
    if (range === "day") chart = sd.rangeSvg(it) || '<p class="stk-cap">Today\'s range is not available.</p>';
    else chart = sd.historySvg(pts) || '<p class="stk-cap">A line needs three days of closing readings on this phone.</p>';
    const cap = esc(chartNote(range, it, pts, fetchedAt));
    return `<section class="stk-page" aria-label="${esc(sym)}">
      <p class="stk-top"><span class="stk-bigsym">${esc(sym)}</span>${doc.names[sym] ? `<span class="stk-bigname">${esc(doc.names[sym])}</span>` : ""}</p>
      <p class="stk-big">${esc(sd.fmtPrice(it.price))}</p>
      <p class="stk-dir is-${ch.dir}"><span class="stk-arrow" aria-hidden="true">${mk.arrow}</span><span class="nw-sr">${mk.word} </span><span class="stk-chg">${esc(ch.text)}</span><span class="stk-when">today</span></p>
      <div class="stk-seg" role="group" aria-label="Range">${sd.RANGES.map((r) => `<button class="stk-segb" type="button" data-act="range" data-range="${r[0]}" aria-pressed="${r[0] === range}">${r[1]}</button>`).join("")}</div>
      ${chart}${cap ? `<p class="stk-cap">${cap}</p>` : ""}
      <p class="stk-info">${DISCLAIMER}${sourceText()}</p>
    </section>`;
  }

  const sourceText = () => (fetchedAt ? `${isOld(fetchedAt) ? " These readings are old." : ""} Source: Finnhub, as of ${esc(sd.asOf(fetchedAt))}.` : "");

  function suggHtml() {
    const list = matches.length ? `<ul class="stk-sugg" aria-label="Matching companies">${matches.map((m) => `<li><button class="stk-hit" type="button" data-act="pick" data-sym="${esc(m.symbol)}" data-name="${esc(m.name)}"><span class="stk-sym">${esc(m.symbol)}</span><span class="stk-hit-name">${esc(m.name)}</span></button></li>`).join("")}</ul>` : "";
    return `${list}<p class="stk-cap" role="status">${esc(found)}</p>`;
  }

  function rowHtml(sym, it) {
    const x = `<button class="btn-quiet stk-x" type="button" data-act="del" data-sym="${esc(sym)}" aria-label="Remove ${esc(sym)}">Remove</button>`;
    const chip = (dir) => `<span class="lr-chip" aria-hidden="true">${sd.dirMark(dir).arrow}</span>`;
    if (!it) return `<li class="stk-row">${chip("flat")}${label(sym)}<span class="stk-na">${busy ? "Loading" : "No reading yet"}</span>${x}</li>`;
    if (it.error) return `<li class="stk-row">${chip("flat")}${label(sym)}<span class="stk-na">${it.error === "no_data" ? "No data for this symbol" : "Could not load"}</span>${x}</li>`;
    const ch = sd.fmtChange(it);
    const more = full() ? detailHtml(it) : "";
    return `<li class="stk-row">${chip(ch.dir)}${label(sym)}<span class="stk-px">${esc(sd.fmtPrice(it.price))}</span>
      <span class="stk-ch is-${ch.dir}">${esc(ch.text)}${it.at && fetchedAt - it.at > FRESH_MS ? ` · ${esc(ageText(it.at))}` : ""}</span>${x}${more}</li>`;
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
    const caret = text ? [text.selectionStart, text.selectionEnd] : null;
    const hadFocus = text && document.activeElement === text;
    const map = byKey();
    const list = doc.picks.length ? `<ul class="stk-list lr-sheet">${doc.picks.map((s) => rowHtml(s, map.get(s))).join("")}</ul>` : '<p class="stk-cap">No picks yet. Type a company name, then tap it in the list.</p>';
    const msg = problem ? `<p class="stk-note" role="alert">${esc(problem)}</p>` : "";
    root.innerHTML = `<form class="stk-add" autocomplete="off">
      <label class="lst-sr" for="${uid}">Company name or ticker symbol</label>
      <input id="${uid}" type="text" maxlength="40" placeholder="Company or symbol" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search">
      <button class="btn" type="submit">Add</button></form>
      <div class="stk-find">${suggHtml()}</div>
      ${note ? `<p class="stk-note" role="alert">${esc(note)}</p>` : ""}${msg}${pageHtml()}${list}
      <div class="stk-opt"><label for="${uid}-i">Indicator (your setting)</label>
        <select id="${uid}-i" data-act="sma"><option value="0">Off</option>${sd.SMA_CHOICES.map((n) => `<option value="${n}"${doc.sma === n ? " selected" : ""}>${n}-day average</option>`).join("")}</select></div>
      <div class="stk-foot"><button class="btn-quiet" type="button" data-act="refresh"${busy ? " disabled" : ""}>${busy ? "Refreshing..." : "Refresh"}</button>
      <p class="stk-info">${DISCLAIMER}${sourceText()}</p></div>`;
    const t2 = root.querySelector("input[type='text']");
    t2.value = draft;
    mark();
    if (hadFocus) { t2.focus(); t2.setSelectionRange(...caret); }
    ctx.summary(doc.picks.length ? `${doc.picks.length} pick${doc.picks.length === 1 ? "" : "s"}${fetchedAt ? `, as of ${sd.asOf(fetchedAt)}` : ""}` : "No picks yet", false, !doc.picks.length);
  }

  const mark = () => {
    const t = root.querySelector("input[type='text']");
    if (t && t.value.trim()) root.dataset.dirty = "1"; else delete root.dataset.dirty;
  };
  const paintFind = () => {
    const box = root.querySelector(".stk-find");
    if (box) box.innerHTML = suggHtml();
  };

  // Asks for matches once typing pauses. A newer search always wins over a slower older answer.
  async function search(text) {
    const my = ++searchSeq;
    const q = text.trim();
    if (q.length < SEARCH_MIN) { matches = []; found = ""; paintFind(); return; }
    found = "Searching...";
    paintFind();
    try {
      const res = await ctx.api("stocks", { search: q });
      if (my !== searchSeq) return;
      matches = Array.isArray(res.matches) ? res.matches.filter((m) => m && sd.cleanSymbol(m.symbol) && typeof m.name === "string") : [];
      found = matches.length ? "Tap a company to add it." : "No company found. You can still type the symbol and tap Add.";
    } catch (err) {
      if (my !== searchSeq) return;
      matches = [];
      found = "Name search is not available now. Type the symbol and tap Add.";
    }
    if (root.isConnected) paintFind();
  }

  root.addEventListener("input", (event) => {
    mark();
    if (!event.target.matches("input[type='text']")) return;
    clearTimeout(timer);
    const text = event.target.value;
    timer = setTimeout(() => search(text), SEARCH_WAIT_MS);
  });

  async function add(symbol, name) {
    const t = root.querySelector("input[type='text']");
    const res = sd.addPick(doc, symbol, name);
    if (res.error === "bad") { note = "Type a company name and tap it in the list, or type a symbol (letters and numbers, up to 10)."; paint(); return; }
    if (res.error === "full") { note = `The list holds at most ${sd.MAX_PICKS} picks.`; paint(); return; }
    clearTimeout(timer);
    searchSeq++;
    matches = [];
    found = "";
    if (res.error === "dup") { note = "That symbol is already in the list."; t.value = ""; paint(); return; }
    note = "";
    if (await save(res.doc)) t.value = "";
    paint();
    await refresh(true);
  }

  async function refresh(force) {
    if (busy || !doc.picks.length) { paint(); return; }
    if (!force && isFresh(fetchedAt, FRESH_MS)) { paint(); return; }
    busy = true;
    problem = "";
    paint();
    try {
      const asked = { symbols: doc.picks, detail: full() };
      const res = await once(`stocks|${asked.detail}|${asked.symbols}`, async () => {
        const r = await ctx.api("stocks", asked);
        const list = r && Array.isArray(r.items) ? r.items : [];
        // Every symbol failing is a failed request: the good readings stay and the next try waits.
        if (list.every((i) => i && i.error === "fetch_failed")) throw Object.assign(new Error("fetch_failed"), { code: "fetch_failed" });
        return r;
      }, force);
      items = mergeItems(items, res.items, fetchedAt).filter((i) => doc.picks.includes(i.symbol));
      fetchedAt = stamp(res);
      const next = sd.recordDay(doc, res.items, new Date().toLocaleDateString("en-CA"));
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
    const typed = root.querySelector("input[type='text']").value.trim();
    const exact = matches.find((m) => m.symbol === typed.toUpperCase());
    if (exact) { await add(exact.symbol, exact.name); return; }
    if (matches.length) { note = "Tap a company in the list to add it."; paint(); return; }
    await add(typed, "");
  });

  root.addEventListener("change", async (event) => {
    if (event.target.dataset.act !== "sma") return;
    await save(sd.setIndicator(doc, Number(event.target.value)));
    paint();
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.act === "pick") await add(btn.dataset.sym, btn.dataset.name || "");
    else if (btn.dataset.act === "sel") { sel = btn.dataset.sym; paint(); }
    else if (btn.dataset.act === "range") { range = btn.dataset.range; paint(); }
    else if (btn.dataset.act === "del") {
      await save(sd.removePick(doc, btn.dataset.sym));
      items = items.filter((i) => i.symbol !== btn.dataset.sym);
      paint();
    } else if (btn.dataset.act === "refresh") await refresh(true);
  });

  const onBack = () => {
    if (!root.isConnected) {
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("online", onBack);
      return;
    }
    // Never repaint under a typed or focused field.
    if (document.visibilityState === "visible" && !root.dataset.dirty && !root.querySelector("input:focus, select:focus")) refresh(false);
  };
  document.addEventListener("visibilitychange", onBack);
  window.addEventListener("online", onBack);

  paint();
  await refresh(false);
}
