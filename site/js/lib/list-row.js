// Shared rows for the To-do and Shopping lists (ZP-UI4, DS-2A): an icon chip, the text, and a "..." button that
// opens Done and Delete on the row (no swipe needed). Finished items fold under "N done". Pure HTML
// builders plus one keyboard helper; the widgets keep their own storage and events.
import { esc } from "./dom.js";
import { line } from "./line-icons.js";

// The round icon chip that starts a plan row (docs/DESIGN.md part 2). Decoration only.
export const chipHtml = `<span class="lr-chip" aria-hidden="true">${line("list")}</span>`;

// p: class prefix ("td" or "shp"). extra: html under the text (a due date). open: this row's menu is open.
export function rowHtml(p, item, extra, open) {
  const id = esc(item.id);
  const name = esc(item.text);
  return `<li class="lr ${p}-row${item.done ? " is-done" : ""}" data-id="${id}">
    <label class="lr-main ${p}-tick"><input class="lr-box" type="checkbox" data-act="tick" data-id="${id}"${item.done ? " checked" : ""}>${chipHtml}
    <span class="lr-t ${p}-t" dir="auto">${name}${extra || ""}</span></label>
    <button class="lr-more" type="button" data-act="menu" data-id="${id}" aria-expanded="${open ? "true" : "false"}" aria-label="More for ${name}"><span class="lr-dots" aria-hidden="true"></span></button>
    ${open ? `<div class="lr-menu" role="group" aria-label="Actions for ${name}">
      <button class="btn-quiet lr-act" type="button" data-act="toggle" data-id="${id}">${item.done ? "Not done" : "Done"}</button>
      <button class="btn-quiet lr-act lr-del" type="button" data-act="del" data-id="${id}">Delete</button></div>` : ""}</li>`;
}

// Open items first, then the folded finished ones.
export function listHtml(p, items, extraOf, openId, foldOpen) {
  const open = items.filter((t) => !t.done);
  const done = items.filter((t) => t.done);
  const row = (t) => rowHtml(p, t, extraOf ? extraOf(t) : "", openId === t.id);
  const top = open.length ? `<ul class="lr-list ${p}-list">${open.map(row).join("")}</ul>` : "";
  const fold = done.length ? `<details class="lr-fold"${foldOpen ? " open" : ""}><summary>${done.length} done</summary>
    <ul class="lr-list ${p}-list">${done.map(row).join("")}</ul></details>` : "";
  return top || fold ? `<div class="lr-sheet">${top}${fold}</div>` : "";
}

// Escape closes the open menu and gives the focus back to its "..." button. Returns true when it acted.
export function escapeMenu(event, root, close) {
  if (event.key !== "Escape") return false;
  const menu = event.target.closest && event.target.closest(".lr-menu");
  if (!menu) return false;
  const id = menu.closest(".lr").dataset.id;
  close();
  const back = [...root.querySelectorAll(".lr-more")].find((b) => b.dataset.id === id);
  if (back) back.focus();
  return true;
}
