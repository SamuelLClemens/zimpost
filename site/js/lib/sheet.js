// The edit sheet (slice 4): a small form generated from a widget's manifest.configFields. No per-widget
// form code. Field types: boolean (a switch), number (1 to 99), text. The value read back is a patch for
// the card's config; fields the sheet does not know are left as they were.
import { esc } from "./dom.js";
import { t } from "./i18n.js";

export function sheetHtml(fields, config, uid) {
  const rows = fields.map((f, i) => {
    const id = `${uid}-${i}`;
    const val = config[f.key];
    if (f.type === "boolean") {
      return `<label class="sh-row sh-check" for="${id}"><input id="${id}" type="checkbox" data-key="${esc(f.key)}" data-type="boolean"${val !== false ? " checked" : ""}> <span>${esc(f.label)}</span></label>`;
    }
    const num = f.type === "number";
    return `<div class="sh-row"><label for="${id}">${esc(f.label)}</label><input id="${id}" type="${num ? "number" : "text"}" ${num ? 'min="1" max="99" inputmode="numeric"' : 'maxlength="60"'} data-key="${esc(f.key)}" data-type="${num ? "number" : "text"}" value="${val === undefined || val === null ? "" : esc(String(val))}"></div>`;
  }).join("");
  return `<form class="sh-form" autocomplete="off">${rows}<div class="sh-acts"><button class="btn" type="submit">${t("sheet.save")}</button><button class="btn-quiet" type="button" data-cancel>${t("sheet.cancel")}</button></div></form>`;
}

export function readSheet(form) {
  const patch = {};
  form.querySelectorAll("[data-key]").forEach((el) => {
    const t = el.dataset.type;
    if (t === "boolean") patch[el.dataset.key] = el.checked;
    else if (t === "number") { const n = Math.round(Number(el.value)); if (Number.isFinite(n) && n >= 1 && n <= 99) patch[el.dataset.key] = n; }
    else patch[el.dataset.key] = el.value.trim().slice(0, 60);
  });
  return patch;
}
