// Bin (ZP-UI4b, MP-5a): deleted To-do, Shopping and Calendar items, Budget expenses and categories, and Notes.
// For a log piece the bin is the stored log itself: an item whose last operation is a delete (lib/cal-log.js).
// For Notes it is the tombstones (lib/note-doc.js), with their own restore and purge: the log's functions would
// erase every note. Restore puts an item back in its first position. Delete
// for good, and Empty the bin, ask first and cannot be undone. Nothing leaves the bin by itself.
// Backups carry the bin because they carry the pieces. Reads and writes go through lib/pieces.js only.
import * as layout from "../lib/layout.js";
import * as pieces from "../lib/pieces.js";
import * as log from "../lib/cal-log.js";
import * as nd from "../lib/note-doc.js";
import * as money from "../lib/money.js";
import * as bd from "../lib/budget-data.js";
import { esc } from "../lib/dom.js";
import { t, d } from "../lib/i18n.js";
import * as store from "../lib/store.js";

const TYPES = ["todo", "shopping", "calendar", "budget", "notes"];
const piece = (c) => pieces.handle(c.pieceId || `p-${c.cid}`, c.type, c.type === "notes" ? "doc" : "log");
const restored = (c, cur, ids) => (c.type === "notes" ? ids.reduce((doc, id) => nd.restore(doc, id), cur) : log.restore(cur || log.emptyLog(), ids));
const purged = (c, cur, ids) => (c.type === "notes" ? nd.purge(cur, ids) : log.purge(cur || log.emptyLog(), ids));
const PRIVATE = "fd-gone"; // "If I am gone": never shown by title outside its folder
// "Delete for good" reaches the safety copies too (MP-7). A failure is said, like any other.
// Done before the bin's own delete, so a failure leaves the item there to try again. Today's copy is made first:
// otherwise the delete's own write would make one that still holds the item.
async function fromCopies(c, ids) {
  const copies = await import("../lib/safety-copy.js");
  await copies.ensureDaily();
  if (!(await copies.forget(c.pieceId || `p-${c.cid}`, ids))) throw new Error("copies");
}

async function collect() {
  const out = [];
  for (const c of layout.cards().filter((x) => !x.removed && TYPES.includes(x.type))) {
    let data = null;
    try { data = await piece(c).read(); } catch (err) { data = null; }
    if (c.type === "notes") {
      // An emptied note (deleted for good, or never written in) has nothing to show.
      for (const n of (data && data.notes) || []) if (n.deleted && !nd.isEmpty(n)) out.push({ c, id: n.id, at: n.updated, item: n });
      continue;
    }
    const gone = log.binned(data);
    // The category names for deleted expenses, deleted categories included.
    const cats = c.type === "budget" ? bd.allCats([]).concat(bd.split(log.fold(data)).cats, gone.filter((b) => b.item.kind === "cat").map((b) => ({ ...b.item, id: b.id }))) : [];
    for (const b of gone) out.push({ c, id: b.id, at: b.at, item: b.item, cats });
  }
  return out.sort((x, y) => y.at - x.at);
}

function nameOf(e) {
  const it = e.item;
  if (e.c.type === "notes") return it.folder === PRIVATE ? t("bin.private") : String(it.text || "").trim() ? nd.title(it.text) : t("bin.voice");
  if (it.kind === "cat") return t("bin.category", { name: it.label });
  if (it.kind === "exp") return `${it.note || bd.lookup(e.cats, it.cat).label}, ${money.format(it.minor, it.cur)}`;
  return String(it.text || it.title || "").trim() || t("bin.unnamed");
}

export async function render(root) {
  root.dataset.screen = "bin";
  let rows = [];
  let ask = null; // { id } for one item, { all: true } for the whole bin
  let say = "";

  const when = (at) => (at ? d(new Date(at), { day: "numeric", month: "short", year: "numeric" }) : "");
  const key = (e) => `${e.c.cid}|${e.id}`;

  function paint() {
    const asking = ask && (ask.all ? rows.length > 0 : rows.some((e) => key(e) === ask.key));
    const list = rows.map((e) => {
      const k = esc(key(e));
      const n = esc(nameOf(e));
      const sub = [t(`bin.from.${e.c.type}`), e.item.date ? esc(e.item.date) : "", t("bin.deletedOn", { when: esc(when(e.at)) })].filter(Boolean).join(" · ");
      const confirm = asking && !ask.all && ask.key === key(e)
        ? `<div class="bin-ask" role="group" aria-label="${esc(t("bin.confirmLabel"))}"><p class="hint" role="alert">${esc(t("bin.confirmOne", { name: nameOf(e) }))}</p>
            <button class="btn bin-danger" type="button" data-act="yes-one" data-k="${k}">${esc(t("bin.forever"))}</button>
            <button class="btn-quiet" type="button" data-act="keep">${esc(t("bin.keep"))}</button></div>` : "";
      return `<li class="bin-row" data-k="${k}"><div class="bin-main"><span class="bin-name" dir="auto">${n}</span><span class="bin-sub hint">${sub}</span></div>
        <div class="bin-acts"><button class="btn-quiet" type="button" data-act="restore" data-k="${k}" aria-label="${esc(t("bin.restoreNamed", { name: nameOf(e) }))}">${esc(t("bin.restore"))}</button>
        <button class="btn-quiet bin-del" type="button" data-act="ask-one" data-k="${k}" aria-label="${esc(t("bin.foreverNamed", { name: nameOf(e) }))}">${esc(t("bin.forever"))}</button></div>${confirm}</li>`;
    }).join("");
    const all = asking && ask.all
      ? `<div class="bin-ask" role="group" aria-label="${esc(t("bin.confirmLabel"))}"><p class="hint" role="alert">${esc(t("bin.confirmAll", { n: rows.length }))}</p>
          <button class="btn bin-danger" type="button" data-act="yes-all">${esc(t("bin.yesAll"))}</button>
          <button class="btn-quiet" type="button" data-act="keep">${esc(t("bin.keep"))}</button></div>`
      : rows.length ? `<button class="btn-quiet bin-empty" type="button" data-act="ask-all">${esc(t("bin.emptyAll", { n: rows.length }))}</button>` : "";
    root.innerHTML = `<section class="card bin">
      <h2 class="pl-h">${esc(t("bin.title"))}</h2>
      <p class="hint">${esc(t("bin.intro"))}</p>
      ${rows.length ? `<ul class="bin-list">${list}</ul>${all}` : `<p class="wcard-note" data-bin-empty>${esc(t("bin.empty"))}</p>`}
      <p class="hint" role="status" data-bin-say>${esc(say)}</p>
    </section>`;
  }

  async function reload() { rows = await collect(); }
  const find = (k) => rows.find((e) => key(e) === k);
  const focusAfter = (sel) => { const el = root.querySelector(sel) || root.querySelector("h2"); if (el) { if (!el.hasAttribute("tabindex") && el.tagName === "H2") el.setAttribute("tabindex", "-1"); el.focus(); } };

  root.addEventListener("click", async (event) => {
    const b = event.target.closest("button[data-act]");
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    const e = b.dataset.k ? find(b.dataset.k) : null;
    // An unfinished restore needs its safety copy whole, so nothing is deleted for good until it is put right.
    if (["ask-one", "ask-all", "yes-one", "yes-all"].includes(act) && (store.get("restoring") || store.onDisk("restoring"))) {
      ask = null;
      say = t("bin.restoring");
      paint();
      return;
    }
    try {
      if (act === "ask-one" && e) { ask = { key: b.dataset.k }; say = ""; paint(); focusAfter(`[data-k="${CSS.escape(b.dataset.k)}"] [data-act="keep"]`); return; }
      if (act === "ask-all") { ask = { all: true }; say = ""; paint(); focusAfter('[data-act="keep"]'); return; }
      if (act === "keep") { const k = ask && ask.key; ask = null; paint(); focusAfter(k ? `[data-act="ask-one"][data-k="${CSS.escape(k)}"]` : '[data-act="ask-all"]'); return; }
      // The Budget card shows six own categories at most: a seventh would come back unseen.
      if (act === "restore" && e && e.item.kind === "cat" && bd.split(log.fold(await piece(e.c).read())).cats.length >= bd.CUSTOM_MAX) {
        say = t("bin.catsFull", { n: bd.CUSTOM_MAX });
      } else if (act === "restore" && e) {
        await piece(e.c).update((cur) => restored(e.c, cur, [e.id]));
        say = t("bin.restored", { name: nameOf(e) });
      } else if (act === "yes-one" && e) {
        await fromCopies(e.c, [e.id]);
        await piece(e.c).update((cur) => purged(e.c, cur, [e.id]));
        say = t("bin.gone");
      } else if (act === "yes-all") {
        const byCard = new Map();
        for (const r of rows) byCard.set(r.c.cid, { c: r.c, ids: [...(byCard.get(r.c.cid) ? byCard.get(r.c.cid).ids : []), r.id] });
        for (const { c, ids } of byCard.values()) {
          await fromCopies(c, ids);
          await piece(c).update((cur) => purged(c, cur, ids));
        }
        say = t("bin.goneAll");
      } else return;
    } catch (err) {
      say = t("bin.notSaved");
    }
    ask = null;
    await reload();
    paint();
    focusAfter("[data-act='restore']");
  });

  await reload();
  paint();
}
