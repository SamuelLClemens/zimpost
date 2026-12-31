// First run (ZP-UI6, look D): four short steps that put the cards on Today. Welcome, Pick (six tiles, "Add all"),
// a few optional details, and All set. "Skip for now" is on every step and leaves the first run without undoing
// anything already added. It is shown only to a fresh install (quiz state "pending"); the older seven-question
// quiz stays at #/quiz for Settings. Adding is additive (lib/quiz-plan.js addAll): no card or setting that exists is
// removed or replaced. Typed text lives only in this page's memory and the device's own stores; the calendar link
// goes through the same secret store as Settings, never into an address, a log line or any request.
import * as store from "../lib/store.js";
import * as layout from "../lib/layout.js";
import * as places from "../lib/places.js";
import * as cals from "../lib/cal-list.js";
import * as secrets from "../lib/secrets.js";
import * as pieces from "../lib/pieces.js";
import * as sd from "../lib/stocks-data.js";
import { ALLOWED_HOSTS, forget } from "../lib/calendar-sources.js";
import { findPlace, weatherWhy } from "../lib/weather.js";
import { esc } from "../lib/dom.js";
import { icon } from "../lib/icons.js";
import { t } from "../lib/i18n.js";
import { FIRST_RUN_TILES } from "../lib/presets.js";
import { addAll, onlyPicked, parseTickers, checkCalendarLink } from "../lib/quiz-plan.js";

const TOTAL = 4;
const NEEDS_KEY = ["weather", "stocks", "news"]; // these cards are empty until the app key is in Settings
const LABEL = { weather: "firstrun.tile.weather", calendar: "firstrun.tile.calendar", todo: "firstrun.tile.todo", shopping: "firstrun.tile.shopping", stocks: "firstrun.tile.stocks", news: "firstrun.tile.news" };

export function renderFirstRun(root) {
  root.dataset.screen = "quiz";
  const fresh = (store.get("quiz") || {}).state === "pending";
  secrets.ready();
  const picked = new Set(FIRST_RUN_TILES.map((x) => x.id));
  const typed = { city: "", tickers: "", link: "" };
  const done = { city: false, tickers: false, link: false };
  const notes = [];   // plain lines for the last step: what the details step did
  let step = 1;
  let added = false;  // "Add all" ran (cards were added or checked)
  let failed = false; // the details step showed a problem once: the next press moves on

  const go = (hash) => { location.hash = hash; };
  const hasText = () => Object.keys(typed).some((k) => typed[k] && !done[k]);

  // Typed text blocks an automatic update reload (update delivery rule); the host also keeps this page on a tab switch.
  function mark() {
    const qz = root.querySelector(".qz");
    if (!qz) return;
    if (hasText()) qz.dataset.dirty = "1"; else delete qz.dataset.dirty;
  }

  function frame(heading, hint, body, main) {
    root.innerHTML = `<section class="card qz fr" data-step="${step}">
      <p class="qz-step">${esc(t("firstrun.step", { n: step, total: TOTAL }))}</p>
      <div class="fr-bar" role="progressbar" aria-label="${esc(t("firstrun.progress"))}" aria-valuemin="1" aria-valuemax="${TOTAL}" aria-valuenow="${step}" aria-valuetext="${esc(t("firstrun.step", { n: step, total: TOTAL }))}">${
        [1, 2, 3, 4].map((n) => `<span class="fr-seg"${n <= step ? " data-on" : ""}></span>`).join("")}</div>
      <h2 class="qz-q" tabindex="-1">${esc(heading)}</h2>
      ${hint ? `<p class="hint">${esc(hint)}</p>` : ""}
      ${body}
      <p class="hint fr-status" id="fr-status" role="status"></p>
      <div class="fr-actions">
        <button type="button" class="btn qz-btn fr-main" data-main>${esc(main)}</button>
        <button type="button" class="btn-quiet qz-btn" data-skip>${esc(t("firstrun.skip"))}</button>
      </div></section>`;
    mark();
    root.querySelector("[data-skip]").addEventListener("click", skip);
    root.querySelector(".qz").addEventListener("keydown", (e) => {
      // Escape leaves the first run, unless text is typed: that text is never thrown away by a key.
      if (e.key === "Escape" && !hasText()) skip();
    });
    const h = root.querySelector(".qz-q");
    if (h) h.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  // "Skip for now": leave for Today. Whatever was already added stays; the quiz record says how it ended.
  function skip() {
    if ((store.get("quiz") || {}).state === "pending") store.set("quiz", { state: added ? "done" : "skipped", flow: "first-run", at: Date.now() });
    const qz = root.querySelector(".qz");
    if (qz) delete qz.dataset.dirty;
    go("#/");
  }

  // MP-7 (design 3.6): a clean phone with a backup goes straight to the backup card in Settings.
  function restoreFirst() {
    skip();
    go("#/settings");
    let tries = 0;
    const show = () => {
      const input = document.querySelector("#backup [data-bk-file]");
      if (!input) { if (++tries < 40) setTimeout(show, 100); return; }
      input.closest("#backup").scrollIntoView({ block: "start" });
      input.focus({ preventScroll: true });
    };
    setTimeout(show, 0);
  }

  const chip = (tile) => `<span class="fr-chip" data-group="${esc(tile.group)}" aria-hidden="true">${icon(tile.icon)}</span>`;

  function welcome() {
    step = 1;
    frame(t("firstrun.welcome.title"), t("firstrun.welcome.body"), `<p class="hint">${esc(t("firstrun.welcome.hint"))}</p>
      <p class="hint">${esc(t("firstrun.haveHint"))}</p>
      <p><button type="button" class="btn-quiet" data-have>${esc(t("firstrun.have"))}</button></p>`, t("firstrun.welcome.start"));
    root.querySelector("[data-have]").addEventListener("click", restoreFirst);
    root.querySelector("[data-main]").addEventListener("click", pick);
  }

  function pick() {
    step = 2;
    const count = () => picked.size;
    const label = () => (count() === 0 ? t("firstrun.pick.none") : count() === FIRST_RUN_TILES.length ? t("firstrun.pick.all", { n: count() }) : t("firstrun.pick.some", { n: count() }));
    frame(t("firstrun.pick.title"), t("firstrun.pick.hint"), `<div class="fr-tiles">${FIRST_RUN_TILES.map((x) =>
      `<label class="fr-tile">${chip(x)}<span class="fr-name">${esc(t(LABEL[x.id]))}</span><input type="checkbox" data-id="${esc(x.id)}"${picked.has(x.id) ? " checked" : ""}></label>`).join("")}</div>`, label());
    const main = root.querySelector("[data-main]");
    root.querySelectorAll(".fr-tile input").forEach((i) => i.addEventListener("change", () => {
      if (i.checked) picked.add(i.dataset.id); else picked.delete(i.dataset.id);
      main.textContent = label();
    }));
    main.addEventListener("click", () => {
      const res = addAll(layout.cards(), [...picked]);
      const next = fresh ? onlyPicked(res.cards, [...picked]) : res.cards;
      if (res.added.length || res.restored.length || fresh) layout.setCards(next);
      added = true;
      details();
    });
  }

  const want = (id) => picked.has(id);

  function field(id, label, placeholder, hintText, type) {
    if (done[id]) return `<p class="fr-got" role="status">${esc(notes.find((n) => n.id === id).text)}</p>`;
    return `<div class="field"><label for="fr-${id}">${esc(label)}</label>
      <input id="fr-${id}" data-f="${id}" type="${type}" autocomplete="off" autocapitalize="${id === "city" ? "words" : "none"}" spellcheck="false" enterkeyhint="done" placeholder="${esc(placeholder)}" value="${esc(typed[id])}">
      ${hintText ? `<p class="hint">${esc(hintText)}</p>` : ""}</div>`;
  }

  function details() {
    step = 3;
    // No <form>: a native submit could put a typed value into the address bar. Enter is handled here instead.
    const parts = [
      want("weather") ? field("city", t("firstrun.fill.city"), t("firstrun.fill.cityPlaceholder"), "", "text") : "",
      want("stocks") ? field("tickers", t("firstrun.fill.tickers"), t("firstrun.fill.tickersPlaceholder"), t("firstrun.fill.tickersHint"), "text") : "",
      want("calendar") ? field("link", t("firstrun.fill.link"), t("firstrun.fill.linkPlaceholder"), t("firstrun.fill.linkHint"), "password") : "",
    ].filter(Boolean).join("");
    // After a problem the intro line (already read) makes way, so the main button stays in view.
    frame(t("firstrun.fill.title"), failed ? "" : parts ? t("firstrun.fill.hint") : t("firstrun.fill.nothing"), `<div class="fr-fields">${parts}</div>`, failed ? t("firstrun.fill.go") : t("firstrun.fill.done"));
    const status = root.querySelector("#fr-status");
    const main = root.querySelector("[data-main]");
    root.querySelectorAll("input[data-f]").forEach((i) => {
      i.addEventListener("input", () => { typed[i.dataset.f] = i.value; failed = false; main.textContent = t("firstrun.fill.done"); mark(); });
      i.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); root.querySelector("[data-main]").click(); } });
    });
    main.addEventListener("click", async () => {
      if (failed) { finish(); return; }
      main.disabled = true;
      await secrets.ready();
      const problems = [];
      const text = (id) => String(typed[id] || "").trim();
      if (want("weather") && !done.city && text("city")) {
        status.textContent = t("firstrun.fill.looking");
        try {
          const found = await findPlace(text("city"));
          if (!found) problems.push(t("firstrun.fill.cityNone"));
          else { places.add(found); done.city = true; notes.push({ id: "city", text: t("firstrun.fill.cityAdded", { name: found.name }) }); }
        } catch (err) { problems.push(t("firstrun.fill.cityFail", { why: t(weatherWhy(err.code)) })); }
      }
      if (want("stocks") && !done.tickers && text("tickers")) {
        const p = parseTickers(text("tickers"));
        if (p.bad.length || !p.symbols.length) problems.push(t("firstrun.fill.tickersBad"));
        else {
          const ok = await saveTickers(p.symbols);
          if (ok) { done.tickers = true; notes.push({ id: "tickers", text: t("firstrun.fill.tickersAdded", { list: p.symbols.join(", ") }) }); }
          else problems.push(t("firstrun.fill.tickersNotSaved"));
        }
      }
      if (want("calendar") && !done.link && text("link")) {
        const c = checkCalendarLink(text("link"), ALLOWED_HOSTS);
        if (c.error) problems.push(c.error === "host" ? t("firstrun.fill.linkHost", { hosts: ALLOWED_HOSTS.join(", ") }) : c.error === "https" ? t("firstrun.fill.linkHttps") : t("firstrun.fill.linkEmpty"));
        else {
          const entry = cals.add({ name: t("firstrun.calName"), colour: cals.freeColour(), kind: "link" });
          secrets.setLink(entry.id, c.link);
          forget(entry.id);
          done.link = true;
          notes.push({ id: "link", text: t("firstrun.fill.linkAdded", { host: c.host }) });
        }
      }
      if (problems.length) {
        failed = true;
        details();                                   // paints the finished lines as "added" and keeps the rest typed
        root.querySelector("#fr-status").textContent = problems.join(" ");
        const first = root.querySelector("input[data-f]");
        if (first) first.focus({ preventScroll: true });
        return;
      }
      finish();
    });
  }

  // The stocks card keeps its picks in its own piece. Added to what is there; a pick already present stays.
  async function saveTickers(symbols) {
    const card = layout.cards().find((c) => c && c.type === "stocks" && !c.removed && !c.hidden);
    if (!card) return false;
    const pid = card.pieceId || `p-${card.cid}`;
    if (!card.pieceId) layout.update(card.cid, { pieceId: pid });
    try {
      await pieces.handle(pid, "stocks", "doc").update((doc) => {
        let d = sd.normalise(doc);
        for (const s of symbols) { const r = sd.addPick(d, s); if (r.doc) d = r.doc; }
        return d;
      });
      return true;
    } catch (err) { return false; }
  }

  function finish() {
    step = 4;
    failed = false;
    store.set("quiz", { state: "done", flow: "first-run", at: Date.now() });
    const names = FIRST_RUN_TILES.filter((x) => picked.has(x.id));
    const list = (tiles) => `<ul class="fr-list">${tiles.map((x) => `<li>${chip(x)}<span class="fr-name">${esc(t(LABEL[x.id]))}</span></li>`).join("")}</ul>`;
    const locked = secrets.appKey() ? [] : names.filter((x) => NEEDS_KEY.includes(x.id));
    const ready = names.filter((x) => !locked.includes(x));
    const body = names.length
      ? (ready.length ? list(ready) : "") +
        (locked.length ? `<h3 class="qz-step">${esc(t("firstrun.done.needsKey"))}</h3>${list(locked)}<p class="hint">${esc(t("firstrun.done.keyHint"))}</p>` : "") +
        (!locked.length && !secrets.appKey() && picked.has("calendar") ? `<p class="hint">${esc(t("firstrun.done.linkKey"))}</p>` : "") +
        notes.map((n) => `<p class="hint">${esc(n.text)}</p>`).join("")
      : `<p class="hint">${esc(t("firstrun.done.none"))}</p>`;
    frame(t("firstrun.done.title"), ready.length ? t("firstrun.done.body") : "", body + `<p class="hint">${esc(t("firstrun.done.hint"))}</p>`, t("firstrun.done.go"));
    root.querySelector("[data-main]").addEventListener("click", () => { const qz = root.querySelector(".qz"); if (qz) delete qz.dataset.dirty; go("#/"); });
  }

  welcome();
}
