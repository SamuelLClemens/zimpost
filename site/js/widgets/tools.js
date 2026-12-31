// Tools card (slice E4): tip and split, unit converter, timer, coin and dice, random picker.
// Everything runs on the phone and nothing is sent anywhere. Typed text and a running timer set the
// card's dirty flag so an app update waits. Touches only host and ctx.
import { esc } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { icon } from "../lib/icons.js";
import { UNITS, convert, tip, randInt, options, clock, fmt } from "../lib/tools-calc.js";

export const manifest = {
  id: "tools",
  title: "Tools",
  icon: "tools",
  group: "me",
  sizes: ["compact", "full"],
  defaults: { size: "compact", collapsed: true, config: {} },
  configFields: [],
  data: "doc",
  refresh: { visible: false },
  sharing: "none",
};

const TABS = [["tip", "tools.tab.tip"], ["units", "tools.tab.units"], ["timer", "tools.tab.timer"], ["dice", "tools.tab.dice"], ["pick", "tools.tab.pick"]];
const DICE = [["coin", "Coin"], ["6", "D6"], ["20", "D20"], ["100", "1 to 100"]];
let seq = 0;

export async function render(host, ctx) {
  const uid = `tl-${++seq}`;
  host.innerHTML = '<div class="tl"></div>';
  const root = host.firstChild;
  const saved = ctx.device.get("state") || {};
  const st = {
    tab: TABS.some((t) => t[0] === saved.tab) ? saved.tab : "tip",
    bill: "", pct: 15, people: 1,
    cat: "length", from: "m", to: "ft", val: "1",
    mins: 5, end: 0, left: 0, running: false, timesUp: false,
    die: "coin", roll: "", pickText: typeof saved.pickText === "string" ? saved.pickText : "", pick: "",
  };
  let timer = null;
  const sum = () => ctx.summary(st.running ? `Timer running, ${clock(st.left)} left` : "Tip, units, timer, dice, picker", false, false,
    st.running ? null : { as: "keys", parts: ["Tip", "Units", "Timer", "Dice", "Picker"].map((w) => ["span", w]) });
  const keep = () => ctx.device.set("state", { tab: st.tab, pickText: st.pickText });
  const sel = (id, map, cur) => `<select id="${id}" data-f="${id.split("-").pop()}">${Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${k === cur ? " selected" : ""}>${esc(v[0])}</option>`).join("")}</select>`;
  const money = (n) => n.toFixed(2);

  function setDirty() {
    if (st.running || (st.tab === "pick" && st.pickText)) root.dataset.dirty = "1"; else delete root.dataset.dirty;
  }
  function stopTimer() { clearInterval(timer); timer = null; st.running = false; setDirty(); }
  function tick() {
    if (!root.isConnected) { clearInterval(timer); timer = null; return; }
    st.left = Math.max(0, (st.end - Date.now()) / 1000);
    if (st.left <= 0) {
      stopTimer(); st.timesUp = true;
      try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* not supported */ }
      paint(); return;
    }
    const out = root.querySelector(".tl-clock");
    if (out) out.textContent = clock(st.left);
    sum();
  }

  const panel = {
    tip() {
      const r = tip(parseFloat(st.bill), st.pct, st.people);
      return `<div class="tl-grid">
        <label for="${uid}-bill">${t("tools.bill")}</label><input id="${uid}-bill" data-f="bill" inputmode="decimal" autocomplete="off" value="${esc(st.bill)}" placeholder="0.00">
        <label for="${uid}-people">${t("tools.people")}</label><input id="${uid}-people" data-f="people" type="number" min="1" max="99" value="${st.people}">
      </div>
      <div class="tl-row" role="group" aria-label="Tip percentage">${[10, 15, 18, 20].map((p) => `<button class="btn-quiet tl-b${p === st.pct ? " is-on" : ""}" type="button" data-pct="${p}" aria-pressed="${p === st.pct}">${p}%</button>`).join("")}</div>
      <p class="tl-out" aria-live="polite">${r ? `${t("tools.tipOut", { v: money(r.tip) })}<br>${t("tools.totalOut", { v: money(r.total) })}<br>${t("tools.eachOut", { v: money(r.each) })}` : t("tools.typeBill")}</p>`;
    },
    units() {
      const c = UNITS[st.cat];
      const r = convert(st.cat, parseFloat(st.val), st.from, st.to);
      return `<div class="tl-grid">
        <label for="${uid}-cat">Kind</label>${sel(`${uid}-cat`, Object.fromEntries(Object.entries(UNITS).map(([k, v]) => [k, [v.label]])), st.cat)}
        <label for="${uid}-val">Value</label><input id="${uid}-val" data-f="val" inputmode="decimal" autocomplete="off" value="${esc(st.val)}">
        <label for="${uid}-from">From</label>${sel(`${uid}-from`, c.units, st.from)}
        <label for="${uid}-to">To</label>${sel(`${uid}-to`, c.units, st.to)}
      </div>
      <p class="tl-out" aria-live="polite">${r === null ? "Type a number." : `${esc(fmt(parseFloat(st.val)))} ${esc(st.from)} = ${esc(fmt(r))} ${esc(st.to)}`}</p>`;
    },
    timer() {
      const shown = st.running || st.left ? st.left : st.mins * 60;
      return `<p class="tl-clock" role="timer" data-no-units>${clock(shown)}</p>
      ${st.timesUp ? '<p class="tl-out" role="status">Time is up.</p>' : ""}
      <div class="tl-row" role="group" aria-label="Minutes">${[1, 5, 10, 15].map((m) => `<button class="btn-quiet tl-b${m === st.mins ? " is-on" : ""}" type="button" data-min="${m}" aria-pressed="${m === st.mins}">${m} min</button>`).join("")}</div>
      <div class="tl-row">${st.running ? '<button class="btn tl-b" type="button" data-act="pause">Pause</button>' : `<button class="btn tl-b" type="button" data-act="start">${st.left ? "Resume" : "Start"}</button>`}
      <button class="btn-quiet tl-b" type="button" data-act="reset">Reset</button></div>`;
    },
    dice() {
      return `<div class="tl-row" role="group" aria-label="What to roll">${DICE.map(([k, n]) => `<button class="btn-quiet tl-b${k === st.die ? " is-on" : ""}" type="button" data-die="${k}" aria-pressed="${k === st.die}">${n}</button>`).join("")}</div>
      <p class="tl-big" aria-live="polite">${esc(st.roll) || "Nothing rolled yet."}</p>
      <div class="tl-row"><button class="btn tl-b" type="button" data-act="roll">${st.die === "coin" ? "Flip the coin" : "Roll"}</button></div>`;
    },
    pick() {
      return `<label for="${uid}-pick">Options, one per line</label>
      <textarea id="${uid}-pick" data-f="pickText" rows="4" maxlength="2000" placeholder="Pizza&#10;Soup&#10;Salad">${esc(st.pickText)}</textarea>
      <div class="tl-row"><button class="btn tl-b" type="button" data-act="choose">Pick one</button></div>
      <p class="tl-big" aria-live="polite">${esc(st.pick)}</p>`;
    },
  };

  // A repaint replaces the buttons, so the keyboard focus goes back to the same control.
  function focused() {
    const a = document.activeElement;
    if (!a || !root.contains(a)) return "";
    const k = ["tab", "pct", "min", "die", "act", "f"].find((n) => a.dataset[n] !== undefined);
    if (!k) return "";
    return k === "act" && /^(start|pause)$/.test(a.dataset.act) ? '[data-act="start"], [data-act="pause"]' : `[data-${k}="${a.dataset[k]}"]`;
  }

  function paint() {
    const back = focused();
    sum();
    root.innerHTML = `<div class="tl-tabs" role="tablist" aria-label="Tools">${TABS.map(([k, n]) => `<button class="btn-quiet tl-tab${k === st.tab ? " is-on" : ""}" type="button" role="tab" aria-selected="${k === st.tab}" data-tab="${k}"><span class="tl-chip" aria-hidden="true">${icon(k)}</span>${t(n)}</button>`).join("")}</div>
      <div class="tl-panel lr-sheet" role="tabpanel">${panel[st.tab]()}</div>`;
    setDirty();
    if (back) root.querySelector(back)?.focus({ preventScroll: true });
  }

  // Number fields repaint only the result line, so the keyboard stays open while typing.
  function result() {
    const out = root.querySelector(".tl-out");
    if (!out) return;
    const keepHtml = out.outerHTML;
    const tmp = document.createElement("div");
    tmp.innerHTML = panel[st.tab]();
    const fresh = tmp.querySelector(".tl-out");
    if (fresh && keepHtml !== fresh.outerHTML) out.replaceWith(fresh);
  }

  root.addEventListener("input", (e) => {
    const f = e.target.dataset && e.target.dataset.f;
    if (!f) return;
    if (f === "bill") st.bill = e.target.value;
    else if (f === "val") st.val = e.target.value;
    else if (f === "people") st.people = parseInt(e.target.value, 10) || 1;
    else if (f === "pickText") { st.pickText = e.target.value; keep(); setDirty(); return; }
    result();
  });
  root.addEventListener("change", (e) => {
    const f = e.target.dataset && e.target.dataset.f;
    if (f === "cat") {
      st.cat = e.target.value;
      const keys = Object.keys(UNITS[st.cat].units);
      st.from = keys[0]; st.to = keys[1] || keys[0];
      paint();
    } else if (f === "from" || f === "to") { st[f] = e.target.value; result(); }
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    if (b.dataset.tab) { st.tab = b.dataset.tab; keep(); paint(); return; }
    if (b.dataset.pct) { st.pct = Number(b.dataset.pct); paint(); return; }
    if (b.dataset.min) { stopTimer(); st.mins = Number(b.dataset.min); st.left = 0; st.timesUp = false; paint(); return; }
    if (b.dataset.die) { st.die = b.dataset.die; st.roll = ""; paint(); return; }
    const act = b.dataset.act;
    if (act === "roll") {
      st.roll = st.die === "coin" ? (randInt(2) ? "Heads" : "Tails") : String(randInt(Number(st.die)) + 1);
      paint();
    } else if (act === "start") {
      st.timesUp = false;
      st.left = st.left || st.mins * 60;
      st.end = Date.now() + st.left * 1000;
      st.running = true;
      clearInterval(timer); timer = setInterval(tick, 250);
      paint();
    } else if (act === "pause") { tick(); stopTimer(); paint(); }
    else if (act === "reset") { stopTimer(); st.left = 0; st.timesUp = false; paint(); }
    else if (act === "choose") {
      const o = options(st.pickText);
      st.pick = o.length ? o[randInt(o.length)] : "Add at least one option.";
      paint();
    }
  });

  paint();
}
