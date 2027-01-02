// Budget widget (slice 15): a spending log, ported from Mekonging's budget without the travel parts.
// Quick add with remembered titles, categories (five built in, up to six of your own), the month's
// total against a monthly or daily target, a donut by category, a 14 day trend, currency conversion
// through /api/fx, and CSV export. Amounts are integer minor units plus an ISO currency
// (lib/money.js). Entries and categories live in this card's `log` piece; the display currency,
// the target and the rates are per device. A log of facts only: no advice, no bank connection.
// Touches only host and ctx, except to ask whether its piece reached the phone and to clear "Left" from
// the safety copies (both need the piece id).
import { esc } from "../lib/dom.js";
import * as log from "../lib/cal-log.js";
import * as money from "../lib/money.js";
import * as bd from "../lib/budget-data.js";
import { saveText, stamp } from "../lib/download.js";
import { t, d as fmtDate } from "../lib/i18n.js";
import * as layout from "../lib/layout.js";
import { unsaved } from "../lib/row-swipe.js";
import { three, monthEnd } from "../lib/money-three.js";

export const manifest = {
  id: "budget",
  title: "Budget",
  icon: "wallet",
  group: "money",
  sizes: ["compact", "full"],
  defaults: { size: "full", collapsed: false, config: {} },
  configFields: [],
  data: "log",
  refresh: { visible: false },
  sharing: "shareable",
};

const FX_MS = 12 * 60 * 60 * 1000;
const FX_RETRY_MS = 10 * 60 * 1000;
const SHORT = 8;
const TREND_DAYS = 14;
const SZ = 148; // the donut is drawn in real pixels (one unit is one CSS pixel), so its text sizes are what a person sees
const R = 15.91549 * (SZ / 42); // pathLength="100" on each circle keeps a dash length a percentage
let seq = 0;

const SAVE_FAIL = "Not saved. Check the phone's storage and try again.";
const DATE_ERR = "Pick a date.";
const AMOUNT_ERR = {
  empty: () => "Type an amount.",
  bad: () => "Type the amount as a number, for example 12.50.",
  decimals: (cur, d) => (d ? `${cur} has at most ${d} decimal places. Leave out thousands marks.` : `${cur} has no decimal places.`),
  zero: () => "The amount must be more than zero.",
  big: () => "That amount is too large.",
};

function monthName(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function dayLabel(e, today) {
  if (e.monthly) return `${monthName(bd.monthOf(e.date))}, monthly`;
  if (e.date === today) return "Today";
  if (e.date === log.addDays(today, -1)) return "Yesterday";
  return log.dateOf(e.date).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const dot = (cat) => `<svg class="bud-sw ${bd.colourClass(cat)}" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5"/></svg>`;

export async function render(host, ctx) {
  const uid = `bud-${++seq}`;
  const today = () => log.todayYmd();
  const cfg = { ...(ctx.config || {}) };
  if (!money.isCode(cfg.home)) cfg.home = bd.guessCurrency(typeof navigator !== "undefined" ? navigator.language : "");
  const blankForm = (cur) => ({ amount: "", cur, cat: "food", note: "", date: today(), monthly: false });
  const draft = ctx.device.get("draft");
  const st = {
    raw: log.emptyLog(), left: null, leftErr: "", items: [], exps: [], cats: bd.allCats([]), ym: bd.monthOf(today()),
    form: draft && (draft.amount || draft.note) ? { ...blankForm(cfg.home), ...draft } : blankForm((draft && draft.cur) || cfg.home),
    err: "", note: "", newCat: false, catName: "", edit: null, editForm: null, editErr: "",
    confirm: null, undo: null, all: false, addOpen: Boolean(draft && (draft.amount || draft.note)), open: new Set(), fxErr: "", fxBusy: false,
    conv: { amount: "1", from: cfg.home, to: cfg.home === "USD" ? "EUR" : "USD" }, targetDraft: null, catConfirm: null,
  };
  host.innerHTML = '<div class="bud"></div>';
  const root = host.firstChild;

  const fx = () => ctx.device.get("fx");
  const rates = () => (fx() && fx().rates) || null;
  const home = () => cfg.home;
  const conv = (e) => money.convert(e.minor, e.cur, home(), rates());
  const catOf = (e) => bd.lookup(st.cats, e.cat);

  async function load() {
    st.raw = (await ctx.piece.read()) || log.emptyLog();
    st.items = log.fold(st.raw);
    const parts = bd.split(st.items);
    st.exps = parts.exps;
    st.cats = bd.allCats(parts.cats);
  }

  async function change(fn) {
    try {
      st.raw = await ctx.piece.update((cur) => fn(cur || log.emptyLog()));
      st.items = log.fold(st.raw);
      const parts = bd.split(st.items);
      st.exps = parts.exps;
      st.cats = bd.allCats(parts.cats);
      st.note = unsaved(host) ? t("list.unsaved") : ""; // kept in memory only: never called saved
      return true;
    } catch (err) {
      st.note = SAVE_FAIL;
      return false;
    }
  }

  // Rates: kept on this phone and asked for again only when older than 12 hours (the server keeps
  // them 12 hours too). Without rates, amounts in other currencies are listed, never guessed.
  async function refreshRates(force) {
    const have = fx();
    if (st.fxBusy || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    if (!force && have && Date.now() - have.fetched < FX_MS) return;
    const tried = ctx.device.get("fxTry") || 0;
    if (!force && Date.now() - tried < FX_RETRY_MS) return;
    ctx.device.set("fxTry", Date.now());
    st.fxBusy = true;
    try {
      const got = await ctx.api("fx", {});
      if (!got || !got.rates || got.rates.USD !== 1) throw new Error("server");
      ctx.device.set("fx", { rates: got.rates, updated: got.updated || null, fetched: Date.now() });
      st.fxErr = "";
    } catch (err) {
      const code = err && err.code;
      st.fxErr = code === "no_key" ? "Rates need the app key from Settings." : code === "offline" ? "Offline. Rates are fetched when the phone is back online."
        : "Rates could not be fetched just now.";
    } finally {
      st.fxBusy = false;
    }
    if (root.isConnected) paint();
  }

  // Unsaved typing counts as unsaved input: an app update waits instead of reloading.
  function mark() {
    const f = st.form;
    const busy = (f.amount || "").trim() || (f.note || "").trim() || st.edit || (st.newCat && st.catName.trim()) || (st.targetDraft && st.targetDraft.amount.trim()) || (st.left && st.left.amount.trim());
    if (busy) root.dataset.dirty = "1"; else delete root.dataset.dirty;
  }

  const curOptions = (sel) => {
    const list = money.CURRENCIES.includes(sel) ? money.CURRENCIES : [sel, ...money.CURRENCIES];
    return list.map((c) => `<option value="${esc(c)}"${c === sel ? " selected" : ""}>${esc(c)}</option>`).join("");
  };
  const catOptions = (sel, allowNew) => st.cats.map((c) => `<option value="${esc(c.id)}"${c.id === sel ? " selected" : ""}>${esc(c.label)}</option>`).join("")
    + (allowNew && st.cats.filter((c) => c.custom).length < bd.CUSTOM_MAX ? '<option value="__new">New category...</option>' : "");

  function formHtml(kind, f, err) {
    const isAdd = kind === "add";
    const titles = isAdd ? bd.frequentTitles(st.exps) : [];
    const list = titles.length ? `<datalist id="${uid}-t">${titles.map((t) => `<option value="${esc(t.title)}"></option>`).join("")}</datalist>` : "";
    const newCat = isAdd && st.newCat ? `<div class="bud-newcat">
        <label class="bud-f">New category name<input name="catname" type="text" maxlength="${bd.LABEL_MAX}" autocomplete="off" value="${esc(st.catName)}"></label>
        <button class="btn-quiet" type="button" data-act="catsave">Save category</button>
        <button class="btn-quiet" type="button" data-act="catcancel">Cancel</button></div>` : "";
    // An error is tied to the field it is about (ZP2-2): aria-invalid and aria-describedby on that field.
    const bad = err ? (err === DATE_ERR ? "date" : "amount") : "";
    const errId = `${uid}-err-${kind}`;
    const mark = (name) => (bad === name ? ` aria-invalid="true" aria-describedby="${errId}"` : "");
    const when = f.monthly ? `<p class="hint">Counts once in ${esc(monthName(bd.monthOf(f.date || today())))}.</p>` : "";
    return `<form class="bud-form" data-form="${kind}" autocomplete="off" novalidate>
      <div class="bud-pair">
        <label class="bud-f">Amount<input name="amount" type="text" inputmode="decimal" maxlength="20" placeholder="0.00" value="${esc(f.amount)}"${mark("amount")}></label>
        <label class="bud-f bud-cur">Currency<select name="cur">${curOptions(f.cur)}</select></label></div>
      <label class="bud-f">Category<select name="cat">${catOptions(f.cat, isAdd)}</select></label>${newCat}
      <label class="bud-f">Details (optional)<input name="note" type="text" maxlength="${bd.NOTE_MAX}" placeholder="Lunch, bus, rent"${list ? ` list="${uid}-t"` : ""} value="${esc(f.note)}"></label>${list}
      <div class="bud-pair">
        <label class="bud-f bud-date">Date<input name="date" type="date" value="${esc(f.date)}"${mark("date")}></label>
        <label class="bud-check"><input name="monthly" type="checkbox"${f.monthly ? " checked" : ""}> Monthly (rent, a phone plan)</label></div>
      ${when}${err ? `<p class="hint bud-err" id="${errId}" role="alert">${esc(err)}</p>` : ""}
      <div class="bud-acts">${isAdd ? '<button class="btn" type="submit">Add expense</button>'
        : '<button class="btn" type="submit">Save</button><button class="btn-quiet" type="button" data-act="editcancel">Cancel</button>'}</div></form>`;
  }

  function targetInHome() {
    const t = cfg.target;
    if (!t || !(t.minor > 0)) return null;
    const v = money.convert(t.minor, t.cur, home(), rates());
    return v === null ? { missing: t } : { per: t.per, minor: v };
  }

  // The currencies the total can be shown in: home first, then the ones in the log, only when a rate is known.
  function cycleList() {
    const r = rates();
    if (!r) return [home()];
    const codes = [home(), ...new Set(st.exps.map((e) => e.cur))].filter((c, i, a) => a.indexOf(c) === i);
    const ok = codes.filter((c) => c === home() || r[c] > 0);
    return r[home()] > 0 ? ok : [home()];
  }

  function summaryHtml(monthExps) {
    const tot = money.totals(monthExps, home(), rates(), (e) => catOf(e).id);
    const fmt = (v) => money.format(v, home());
    const used = cycleList();
    const f = fx();
    const asOf = f ? new Date(f.updated || f.fetched).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
    const total = used.length > 1
      ? `<button class="bud-cyc" type="button" data-act="cycle" aria-label="${esc(fmt(tot.total))} shown in ${esc(home())}, switch to ${esc(used[(used.indexOf(home()) + 1) % used.length])}">${esc(fmt(tot.total))}</button>`
      : `<strong>${esc(fmt(tot.total))}</strong>`;
    const parts = [`<p class="bud-total">${total} spent in ${esc(monthName(st.ym))}</p>`];
    if (used.length > 1) parts.push(`<p class="hint">Shown in ${esc(home())}. Tap the total to switch currency. Rates from ${esc(asOf)}, for reference only.</p>`);
    else if (st.exps.some((e) => e.cur !== home())) parts.push('<p class="hint">Fetch rates in Currency and rates to switch the shown currency.</p>');
    const tgt = targetInHome();
    if (tgt && tgt.missing) {
      parts.push(`<p class="hint">The target is in ${esc(tgt.missing.cur)}. There is no rate yet to show it in ${esc(home())}.</p>`);
    } else if (tgt) {
      const daily = money.totals(monthExps.filter((e) => !e.monthly), home(), rates()).total;
      const todayMinor = money.totals(monthExps.filter((e) => !e.monthly && e.date === today()), home(), rates()).total;
      const s = bd.targetStatus(tgt, { month: tot.total, daily, todayMinor, ym: st.ym, today: today() });
      let line;
      let pct;
      if (s.per === "month") {
        pct = s.pct;
        line = s.left >= 0 ? `${fmt(s.left)} left of the ${fmt(s.target)} monthly target (${s.pct}% used).`
          : `${fmt(-s.left)} over the ${fmt(s.target)} monthly target (${s.pct}% used).`;
      } else if (!s.days) {
        pct = 0;
        line = `Daily target ${fmt(s.target)}. This month has not started yet.`;
      } else {
        pct = Math.round((s.avg / s.target) * 100);
        line = `Average ${fmt(s.avg)} a day over ${s.days} day${s.days === 1 ? "" : "s"}, target ${fmt(s.target)} a day: `
          + (s.diff >= 0 ? `${fmt(s.diff)} a day under.` : `${fmt(-s.diff)} a day over.`) + (s.today !== null ? ` Today ${fmt(s.today)}.` : "");
      }
      const w = Math.max(0, Math.min(100, pct));
      parts.push(`<svg class="bud-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="bud-bar-bg" width="100" height="6" rx="3"/>`
        + `<rect class="bud-bar-fill${pct > 100 ? " is-over" : ""}" width="${w}" height="6" rx="3"/></svg>`);
      parts.push(`<p class="bud-line">${esc(line)}</p>`);
      if (s.per === "day") parts.push('<p class="hint">Monthly items are left out of the daily average.</p>');
    }
    const miss = Object.entries(tot.missing);
    if (miss.length) {
      parts.push(`<p class="hint">Not in the total, no rate yet: ${esc(miss.map(([c, v]) => money.format(v, c)).join(", "))}. Open Currency and rates to fetch rates.</p>`);
    }
    return { html: parts.join(""), tot };
  }

  // Left and Left per day (lib/money-three.js), on the current month only. Facts, no advice.
  function leftHtml() {
    if (st.ym !== bd.monthOf(today())) return "";
    const r = three(st.raw, st.exps, { today: today(), home: home(), rates: rates(), target: cfg.target });
    const day = (s) => fmtDate(log.dateOf(s), { day: "numeric", month: "short" });
    const fmt = (v) => money.format(v, r.cur);
    const line = (key, vars) => `<p class="hint">${esc(t(key, vars))}</p>`;
    const set = `<div class="bud-acts bud-addbar"><button class="btn-quiet" type="button" data-act="left">${esc(t("bud.left.set"))}</button></div>`;
    const parts = [];
    if (r.kind === "safe" || r.kind === "target") {
      parts.push(`<div class="bud-total bud-pair">
        <div class="bud-f"><button class="bud-cyc" type="button" data-act="left" aria-label="${esc(t("bud.left.change", { amount: fmt(r.left) }))}"><strong>${esc(fmt(r.left))}</strong></button>${esc(t("bud.left.until", { date: day(r.until) }))}</div>
        <div class="bud-f"><strong>${esc(fmt(r.perDay))}</strong>${esc(t("bud.left.perDay", { n: r.days }))}</div></div>`);
    }
    parts.push(line(r.upTo ? "bud.left.upTo" : "bud.left.noEntries", r.upTo ? { date: day(r.upTo) } : {}));
    if (r.kind === "passed") parts.push(line("bud.left.passed", { date: day(r.until) }), set);
    else if (r.kind === "none") parts.push(set);
    else {
      const vars = { amount: fmt(r.amount), spent: fmt(r.spent), left: fmt(r.left), from: r.from && day(r.from) };
      parts.push(line(r.kind === "safe" ? "bud.left.sum" : "bud.left.sumTarget", vars));
      if (r.monthly) parts.push(line("bud.left.monthly", { amount: fmt(r.monthly), from: day(r.from) }));
      const miss = Object.entries(r.missing);
      if (miss.length) parts.push(line("bud.left.missing", { list: miss.map(([c, v]) => money.format(v, c)).join(", ") }));
      if (r.kind === "safe") parts.push(line("bud.left.ahead"));
      parts.push(line("bud.left.info"));
    }
    if (st.left) parts.push(leftForm(r.kind === "safe" || r.kind === "passed"));
    return parts.join("");
  }

  function leftForm(has) {
    const bad = st.leftErr ? ` aria-invalid="true" aria-describedby="${uid}-err-left"` : "";
    return `<form class="bud-form" data-form="left" autocomplete="off" novalidate>
      <p class="hint">${esc(t("bud.left.how"))}</p>
      <div class="bud-pair"><label class="bud-f">${esc(t("bud.left.amount", { cur: home() }))}<input name="amount" type="text" inputmode="decimal" maxlength="20" value="${esc(st.left.amount)}"${bad}></label>
      <label class="bud-f bud-date">${esc(t("bud.left.end"))}<input name="until" type="date" min="${today()}" value="${esc(st.left.until)}"${bad}></label></div>
      ${st.leftErr ? `<p class="hint bud-err" id="${uid}-err-left" role="alert">${esc(st.leftErr)}</p>` : ""}
      <div class="bud-acts"><button class="btn" type="submit">${esc(t("bud.left.save"))}</button><button class="btn-quiet" type="button" data-act="leftcancel">${esc(t("sheet.cancel"))}</button>
      ${has ? `<button class="btn-quiet" type="button" data-act="leftclear">${esc(t("bud.left.clear"))}</button>` : ""}</div></form>`;
  }

  function closeLeft() { st.left = null; st.leftErr = ""; }

  async function saveLeft() {
    const p = money.parseAmount(st.left.amount, home());
    const until = st.left.until || "";
    st.leftErr = !p.minor ? AMOUNT_ERR[p.error](home(), p.digits) : !/^\d{4}-\d{2}-\d{2}$/.test(until) || until < today() ? t("bud.left.badDate") : "";
    if (!st.leftErr && await change((cur) => bd.setSafe(cur, { minor: p.minor, cur: home(), from: today(), until })) && !unsaved(host)) closeLeft();
    paint();
  }

  // For good, the safety copies too: today's copy is made first (as the bin does), and a failure stops here.
  async function clearLeft() {
    try {
      const copies = await import("../lib/safety-copy.js");
      const cid = host.closest(".wcard").dataset.cid;
      const card = layout.cards().find((c) => c.cid === cid);
      await copies.ensureDaily();
      if (!(await copies.forget(card.pieceId || `p-${cid}`, [bd.SAFE_ID]))) throw new Error("copies");
    } catch (err) {
      st.leftErr = t("bud.left.notCleared");
      paint();
      return;
    }
    if (await change(bd.clearSafe) && !unsaved(host)) closeLeft();
    paint();
  }

  function donutHtml(tot) {
    const rows = st.cats.map((c) => ({ c, v: tot.byCat[c.id] || 0 })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v);
    let acc = 0;
    const segs = rows.map((r) => {
      const pct = Math.round((r.v / tot.total) * 10000) / 100;
      const seg = `<circle class="bud-seg ${bd.colourClass(r.c)}" cx="${SZ / 2}" cy="${SZ / 2}" r="${R}" pathLength="100" stroke-dasharray="${pct} ${Math.round((100 - pct) * 100) / 100}" stroke-dashoffset="${Math.round((25 - acc) * 100) / 100}"/>`;
      acc += pct;
      return seg;
    }).join("");
    const legend = rows.length ? `<ul class="bud-legend">${rows.map((r) => `<li>${dot(r.c)}<span class="bud-lg-name">${esc(r.c.label)}</span>
      <span class="bud-lg-val">${esc(money.format(r.v, home()))} <span class="bud-lg-pct">${Math.round((r.v / tot.total) * 100)}%</span></span></li>`).join("")}</ul>`
      : '<p class="wcard-note">Add a few expenses to see where the money goes.</p>';
    return `<div class="bud-donut"><svg viewBox="0 0 ${SZ} ${SZ}" role="img" aria-label="Spending by category in ${esc(monthName(st.ym))}">
      <circle class="bud-ring" cx="${SZ / 2}" cy="${SZ / 2}" r="${R}" pathLength="100"/>${segs}
      <text class="bud-d-top" x="${SZ / 2}" y="${SZ / 2 + 6}">${esc(rows.length ? money.format(tot.total, home(), true) : "None")}</text>
      <text class="bud-d-sub" x="${SZ / 2}" y="${SZ / 2 + 25}">${esc(home())}</text></svg>${legend}</div>`;
  }

  function trendHtml() {
    const days = bd.trend(st.exps, today(), TREND_DAYS, conv, (e) => catOf(e).id);
    const n = st.exps.filter((e) => !e.monthly && e.date >= days[0].date && e.date <= today()).length;
    if (n < 3) return "";
    const max = Math.max(1, ...days.map((d) => d.total));
    const H = 40;
    const bars = days.map((d, i) => {
      let y = H;
      const x = i * 10 + 1;
      const rects = st.cats.filter((c) => d.parts.get(c.id)).map((c) => {
        const h = Math.max(0.8, (d.parts.get(c.id) / max) * H);
        y -= h;
        return `<rect class="${bd.colourClass(c)}" x="${x}" y="${y.toFixed(2)}" width="8" height="${h.toFixed(2)}"/>`;
      }).join("");
      const label = `${log.dateOf(d.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}: ${money.format(d.total, home())}`;
      return `<g><title>${esc(label)}</title><rect class="bud-tr-base" x="${x}" y="${H}" width="8" height="1"/>${rects}</g>`;
    }).join("");
    return `<h3 class="bud-h">Last ${TREND_DAYS} days</h3>
      <svg class="bud-trend" viewBox="0 0 140 42" role="img" aria-label="Daily spending, last ${TREND_DAYS} days. Highest day ${esc(money.format(max, home()))}.">${bars}</svg>
      <p class="hint">Highest day ${esc(money.format(max, home()))}. Monthly items are left out.</p>`;
  }

  function listHtml(monthExps) {
    const rows = monthExps.slice().reverse();
    const shown = st.all ? rows : rows.slice(0, SHORT);
    const undo = st.undo ? '<p class="bud-undo" role="status">Expense deleted. <button class="btn-quiet" type="button" data-act="undo">Undo</button></p>' : "";
    if (!rows.length) return `<h3 class="bud-h">Entries</h3>${undo}<p class="wcard-note">Nothing logged in ${esc(monthName(st.ym))}.</p>`;
    const li = shown.map((e) => {
      if (st.edit === e.id) return `<li class="bud-item is-edit">${formHtml("edit", st.editForm, st.editErr)}</li>`;
      const c = catOf(e);
      const other = e.cur !== home() ? conv(e) : null;
      return `<li class="bud-item">${dot(c)}
        <div class="bud-what"><strong>${esc(e.note || c.label)}</strong><span>${esc(e.note ? `${c.label}, ` : "")}${esc(dayLabel(e, today()))}</span></div>
        <div class="bud-amt"><strong>${esc(money.format(e.minor, e.cur))}</strong>${other !== null ? `<span>about ${esc(money.format(other, home()))}</span>` : ""}</div>
        <div class="bud-row-acts"><button class="btn-quiet" type="button" data-act="edit" data-id="${esc(e.id)}" aria-label="Edit ${esc(e.note || c.label)}">Edit</button>
        <button class="btn-quiet bud-del" type="button" data-act="del" data-id="${esc(e.id)}" aria-label="Delete ${esc(e.note || c.label)}">${st.confirm === e.id ? "Tap to delete" : "Delete"}</button></div></li>`;
    }).join("");
    const more = rows.length > SHORT ? `<button class="btn-quiet" type="button" data-act="all">${st.all ? "Show fewer" : `Show all ${rows.length}`}</button>` : "";
    return `<h3 class="bud-h">Entries</h3>${undo}<ul class="bud-list">${li}</ul>${more}`;
  }

  function fold(id, title, body) {
    return `<details class="bud-fold" data-fold="${id}"${st.open.has(id) ? " open" : ""}><summary>${esc(title)}</summary><div class="bud-fold-body">${body}</div></details>`;
  }

  function targetFold() {
    const t = cfg.target;
    const d = st.targetDraft || { amount: t ? money.toDecimal(t.minor, t.cur) : "", per: t ? t.per : "month" };
    const now = t ? `<p class="hint">Now: ${esc(money.format(t.minor, t.cur))} ${t.per === "day" ? "a day" : "a month"}.</p>` : "";
    return fold("target", "Target", `${now}<form class="bud-form" data-form="target" autocomplete="off" novalidate>
      <div class="bud-pair"><label class="bud-f">Amount in ${esc(home())}<input name="amount" type="text" inputmode="decimal" maxlength="20" value="${esc(d.amount)}"${st.targetErr ? ` aria-invalid="true" aria-describedby="${uid}-err-target"` : ""}></label>
      <label class="bud-f">For<select name="per"><option value="month"${d.per === "month" ? " selected" : ""}>A month</option><option value="day"${d.per === "day" ? " selected" : ""}>A day</option></select></label></div>
      ${st.targetErr ? `<p class="hint bud-err" id="${uid}-err-target" role="alert">${esc(st.targetErr)}</p>` : ""}
      <div class="bud-acts"><button class="btn" type="submit">Save target</button>${t ? '<button class="btn-quiet" type="button" data-act="tclear">Clear target</button>' : ""}</div></form>`);
  }

  function convResult() {
    const p = money.parseAmount(st.conv.amount, st.conv.from);
    if (!p.minor) return "Type an amount to convert.";
    const v = money.convert(p.minor, st.conv.from, st.conv.to, rates());
    return v === null ? `No rate yet for ${st.conv.from} to ${st.conv.to}.` : `${money.format(p.minor, st.conv.from)} is about ${money.format(v, st.conv.to)}`;
  }

  function currencyFold() {
    const f = fx();
    const when = f ? new Date(f.updated || f.fetched).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
    return fold("fx", "Currency and rates", `<label class="bud-f">Show totals in<select name="home" data-form="home">${curOptions(home())}</select></label>
      <form class="bud-form" data-form="conv" autocomplete="off" novalidate>
        <div class="bud-pair"><label class="bud-f">Convert<input name="amount" type="text" inputmode="decimal" maxlength="20" value="${esc(st.conv.amount)}"></label>
        <label class="bud-f bud-cur">From<select name="from">${curOptions(st.conv.from)}</select></label>
        <label class="bud-f bud-cur">To<select name="to">${curOptions(st.conv.to)}</select></label></div>
        <p class="bud-line bud-conv" aria-live="polite">${esc(convResult())}</p></form>
      <p class="hint">${f ? `Rates from ${esc(when)}, for reference only.` : "No rates on this phone yet."}${st.fxErr ? ` ${esc(st.fxErr)}` : ""}</p>
      <div class="bud-acts"><button class="btn-quiet" type="button" data-act="fx"${st.fxBusy ? " disabled" : ""}>${st.fxBusy ? "Fetching..." : "Fetch rates"}</button></div>
      <p class="hint"><a class="bud-link" href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a></p>`);
  }

  function catsFold() {
    const mine = st.cats.filter((c) => c.custom);
    const rows = mine.map((c) => `<li class="bud-cat">${dot(c)}<span>${esc(c.label)}</span>
      <button class="btn-quiet bud-del" type="button" data-act="catdel" data-id="${esc(c.id)}">${st.catConfirm === c.id ? "Tap to remove" : "Remove"}</button></li>`).join("");
    return fold("cats", "Categories", `<p class="hint">Up to ${bd.CUSTOM_MAX} of your own (${mine.length} used). Add one with New category in the Category list.
      Removing one files its expenses under Other.</p>${rows ? `<ul class="bud-list">${rows}</ul>` : ""}`);
  }

  // The chart and the total come first; the add form opens behind one button and folds again after a save.
  function addHtml() {
    const open = st.addOpen;
    return `<div class="bud-acts bud-addbar"><button class="btn${open ? " btn-quiet" : ""}" type="button" data-act="addtoggle" aria-expanded="${open ? "true" : "false"}">${open ? "Close" : "Add an expense"}</button></div>`
      + (open ? `<h3 class="bud-h">Add an expense</h3>${formHtml("add", st.form, st.err)}` : "");
  }

  function paint() {
    // Keep the focused field across a repaint (another tab may change the piece while typing).
    const a = document.activeElement;
    const keep = a && root.contains(a) && a.name ? { form: (a.closest("[data-form]") || a).dataset.form, name: a.name, pos: a.selectionStart } : null;
    const monthExps = bd.inMonth(st.exps, st.ym);
    const sum = summaryHtml(monthExps);
    const full = ctx.size !== "compact";
    const nowYm = bd.monthOf(today());
    const hasLater = st.exps.some((e) => bd.monthOf(e.date) > st.ym);
    const nav = `<div class="bud-month"><button class="btn-quiet" type="button" data-act="prev" aria-label="Previous month">Prev</button>
      <h3 class="bud-mh">${esc(monthName(st.ym))}</h3>
      <button class="btn-quiet" type="button" data-act="next" aria-label="Next month"${st.ym >= nowYm && !hasLater ? " disabled" : ""}>Next</button></div>`;
    root.innerHTML = `${nav}${sum.html}${leftHtml()}${st.note ? `<p class="hint bud-err" role="alert">${esc(st.note)}</p>` : ""}
      ${full ? `${donutHtml(sum.tot)}${trendHtml()}` : ""}${addHtml()}
      ${full ? `${listHtml(monthExps)}${targetFold()}${currencyFold()}${catsFold()}` : ""}
      <div class="bud-acts bud-tools"><button class="btn-quiet" type="button" data-act="export"${st.exps.length ? "" : " disabled"}>Export CSV</button></div>
      <p class="hint">A log of what you spent, kept on this phone. Not financial advice.</p>`;
    if (keep) {
      const el = root.querySelector(`[data-form="${keep.form}"] [name="${keep.name}"], [name="${keep.name}"][data-form="${keep.form}"]`);
      if (el) { el.focus(); try { if (keep.pos != null) el.setSelectionRange(keep.pos, keep.pos); } catch (err) { /* not a text field */ } }
    }
    const cur = money.totals(bd.inMonth(st.exps, nowYm), home(), rates(), (e) => catOf(e).id).total;
    const total = money.format(cur, home(), true);
    ctx.summary(st.exps.length ? `${total} this month` : "Nothing logged yet", false, !st.exps.length, st.exps.length ? { as: "big", parts: [["b", total], ["span", "this month"]] } : null);
    mark();
  }

  // Reads one expense form. Returns { item } or { error }.
  function readForm(f) {
    const p = money.parseAmount(f.amount, f.cur);
    if (!p.minor) return { error: AMOUNT_ERR[p.error](f.cur, p.digits) };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || "")) return { error: DATE_ERR };
    const date = f.monthly ? `${bd.monthOf(f.date)}-01` : f.date;
    const cat = st.cats.some((c) => c.id === f.cat) ? f.cat : "other";
    return { item: { kind: "exp", date, minor: p.minor, cur: f.cur, cat, note: String(f.note || "").trim().slice(0, bd.NOTE_MAX), monthly: !!f.monthly } };
  }

  const saveDraft = () => ctx.device.set("draft", { ...st.form });

  async function addExpense() {
    const r = readForm(st.form);
    if (r.error) { st.err = r.error; paint(); (root.querySelector('[data-form="add"] [aria-invalid="true"]') || root.querySelector('[data-form="add"] [name="amount"]')).focus(); return; }
    const ok = await change((cur) => log.append(cur, { op: "add", id: log.newId().replace(/^ev-/, "ex-"), item: r.item }));
    if (ok) {
      st.err = "";
      st.ym = bd.monthOf(r.item.date);
      st.form = { ...blankForm(st.form.cur), date: st.form.date };
      st.addOpen = false;
      saveDraft();
    }
    paint();
    if (ok) root.querySelector('[data-act="addtoggle"]').focus();
  }

  async function saveCat() {
    const name = st.catName.trim();
    if (!name) { root.querySelector('[name="catname"]').focus(); return; }
    let made = null;
    const ok = await change((cur) => { made = bd.addCat(cur, name); return made.log; });
    if (ok && made && made.id) { st.form.cat = made.id; st.newCat = false; st.catName = ""; st.err = ""; }
    else if (ok && made && made.full) { st.err = `You have ${bd.CUSTOM_MAX} categories of your own already. Remove one under Categories first.`; st.newCat = false; }
    saveDraft();
    paint();
  }

  root.addEventListener("input", (event) => {
    const el = event.target;
    const form = (el.closest("[data-form]") || {}).dataset;
    const kind = form && form.form;
    const val = el.type === "checkbox" ? el.checked : el.value;
    if (el.name === "catname") st.catName = el.value;
    else if (kind === "add") {
      st.form[el.name] = val;
      if (el.name === "note") {
        const hit = bd.frequentTitles(st.exps).find((t) => t.title.toLowerCase() === el.value.trim().toLowerCase());
        if (hit && st.cats.some((c) => c.id === hit.cat)) { st.form.cat = hit.cat; root.querySelector('[data-form="add"] [name="cat"]').value = hit.cat; }
      }
      saveDraft();
    } else if (kind === "edit") st.editForm[el.name] = val;
    else if (kind === "target") st.targetDraft = { ...(st.targetDraft || { amount: cfg.target ? money.toDecimal(cfg.target.minor, cfg.target.cur) : "", per: (cfg.target && cfg.target.per) || "month" }), [el.name]: val };
    else if (kind === "left") st.left[el.name] = val;
    else if (kind === "conv") {
      st.conv[el.name] = val;
      const out = root.querySelector(".bud-conv");
      if (out) out.textContent = convResult();
    }
    mark();
  });

  root.addEventListener("change", (event) => {
    const el = event.target;
    const kind = ((el.closest("[data-form]") || {}).dataset || {}).form;
    if (kind === "home") {
      cfg.home = el.value;
      ctx.setConfig({ home: cfg.home });
      paint();
      refreshRates(false);
    } else if (kind === "add" && el.name === "cat" && el.value === "__new") {
      st.newCat = true;
      st.form.cat = "other";
      paint();
      root.querySelector('[name="catname"]').focus();
    } else if ((kind === "add" || kind === "edit") && (el.name === "monthly" || el.name === "date")) {
      paint();
    }
  });

  root.addEventListener("toggle", (event) => {
    const d = event.target;
    if (!d.dataset || !d.dataset.fold) return;
    if (d.open) st.open.add(d.dataset.fold); else st.open.delete(d.dataset.fold);
    if (d.open && d.dataset.fold === "fx") refreshRates(false);
  }, true);

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const kind = event.target.dataset.form;
    if (kind === "add") {
      if (document.activeElement && document.activeElement.name === "catname") await saveCat(); else await addExpense();
    } else if (kind === "left") {
      await saveLeft();
    } else if (kind === "edit") {
      const r = readForm(st.editForm);
      if (r.error) { st.editErr = r.error; paint(); const bf = root.querySelector('[data-form="edit"] [aria-invalid="true"]'); if (bf) bf.focus(); return; }
      const id = st.edit;
      const ok = await change((cur) => log.append(cur, { op: "edit", id, patch: r.item }));
      if (ok) { st.edit = null; st.editForm = null; st.editErr = ""; st.ym = bd.monthOf(r.item.date); }
      paint();
    } else if (kind === "target") {
      const d = st.targetDraft || { amount: "", per: (cfg.target && cfg.target.per) || "month" };
      const p = money.parseAmount(d.amount, home());
      if (!p.minor) { st.targetErr = AMOUNT_ERR[p.error](home(), p.digits); paint(); return; }
      cfg.target = { per: d.per === "day" ? "day" : "month", minor: p.minor, cur: home() };
      ctx.setConfig({ target: cfg.target });
      st.targetDraft = null;
      st.targetErr = "";
      paint();
    }
  });

  root.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn || !root.contains(btn)) return;
    const act = btn.dataset.act;
    const id = btn.dataset.id;
    if (act !== "del") st.confirm = null;
    if (act !== "catdel") st.catConfirm = null;
    if (act === "addtoggle") {
      st.addOpen = !st.addOpen;
      paint();
      const first = st.addOpen && root.querySelector('[data-form="add"] [name="amount"]');
      if (first) first.focus(); else root.querySelector('[data-act="addtoggle"]').focus();
    } else if (act === "prev" || act === "next") { st.ym = bd.shiftMonth(st.ym, act === "prev" ? -1 : 1); st.all = false; paint(); }
    else if (act === "left") {
      const r = three(st.raw, st.exps, { today: today(), home: home(), rates: rates() });
      // The amount starts empty: saving counts from now, so an old figure must not slip back in.
      st.left = st.left || { amount: "", until: r.kind === "safe" ? r.until : monthEnd(today()) };
      paint();
      root.querySelector('[data-form="left"] [name="amount"]').focus();
    } else if (act === "leftcancel") { closeLeft(); paint(); }
    else if (act === "leftclear") await clearLeft();
    else if (act === "catsave") await saveCat();
    else if (act === "catcancel") { st.newCat = false; st.catName = ""; paint(); }
    else if (act === "all") { st.all = !st.all; paint(); }
    else if (act === "edit") {
      const e = st.exps.find((x) => x.id === id);
      if (!e) return;
      st.edit = id;
      st.editErr = "";
      st.editForm = { amount: money.toDecimal(e.minor, e.cur), cur: e.cur, cat: catOf(e).id, note: e.note || "", date: e.date, monthly: !!e.monthly };
      paint();
      root.querySelector('[data-form="edit"] [name="amount"]').focus();
    } else if (act === "editcancel") { st.edit = null; st.editForm = null; st.editErr = ""; paint(); }
    else if (act === "del") {
      if (st.confirm !== id) { st.confirm = id; btn.textContent = "Tap to delete"; return; }
      const e = st.exps.find((x) => x.id === id);
      st.confirm = null;
      if (e && await change((cur) => log.append(cur, { op: "del", id }))) st.undo = e;
      paint();
    } else if (act === "undo" && st.undo) {
      const { id: back, ...item } = st.undo;
      st.undo = null;
      await change((cur) => log.append(cur, { op: "add", id: back, item }));
      paint();
    } else if (act === "catdel") {
      if (st.catConfirm !== id) { st.catConfirm = id; btn.textContent = "Tap to remove"; return; }
      st.catConfirm = null;
      await change((cur) => log.append(cur, { op: "del", id }));
      if (!st.cats.some((c) => c.id === st.form.cat)) st.form.cat = "food";
      paint();
    } else if (act === "tclear") {
      cfg.target = null;
      ctx.setConfig({ target: null });
      st.targetDraft = null;
      paint();
    } else if (act === "cycle") {
      const list = cycleList();
      if (list.length > 1) {
        cfg.home = list[(list.indexOf(home()) + 1) % list.length];
        ctx.setConfig({ home: cfg.home });
        paint();
      }
    } else if (act === "fx") {
      await refreshRates(true);
    } else if (act === "export") {
      const rows = st.exps.map((e) => ({ date: e.date, minor: e.minor, cur: e.cur, category: catOf(e).label, note: e.note, monthly: e.monthly }));
      await saveText(`zimpost-budget-${stamp()}.csv`, money.toCsv(rows), "text/csv");
    }
  });

  const stop = ctx.piece.onChange(async () => {
    if (!root.isConnected) { stop(); return; }
    await load();
    paint();
  });

  await load();
  paint();
  refreshRates(false);
}
