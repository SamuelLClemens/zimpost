import * as store from "../lib/store.js";
import * as places from "../lib/places.js";
import { flag, unlink, clearOnInput } from "../lib/field-error.js";
import { esc } from "../lib/dom.js";
import { findPlace, weatherWhy } from "../lib/weather.js";
import { t } from "../lib/i18n.js";
import { secretsHtml, bindSecrets } from "./settings-secrets.js";
import { foldGroups } from "../lib/fold-groups.js";
import { homeListHtml, bindHomeList } from "../lib/home-list.js";
import { quizSettingsHtml } from "./quiz.js";
import { backupHtml, bindBackup } from "./settings-backup.js";
import { indexHtml, bindIndex } from "./settings-index.js";
import { persistCardHtml, showPersist } from "../lib/storage-card.js";
import { lookHtml, bindLook } from "./settings-look.js";
import { skyHtml, bindSky } from "./settings-sky.js";
import { locate } from "../lib/my-location.js";

// Weather places (2026-12-03): type a place, add it, and Home gets a weather card named after it.
function placeRows() {
  const all = places.list();
  if (!all.length) return '<p class="hint">No places yet. Add one below.</p>';
  return `<ul class="pl-list">${all.map((p, i) => {
    const where = [p.region, p.country].filter((x) => x && x !== p.name).join(", ");
    return `<li class="pl-row">
      <span class="pl-name"><strong>${esc(p.name)}</strong>${where ? `<span class="hint">${esc(where)}</span>` : ""}</span>
      <span class="pl-acts">
        <button type="button" class="btn-quiet pl-btn" data-move="-1" data-id="${esc(p.id)}"${i === 0 ? " disabled" : ""} aria-label="Move ${esc(p.name)} up">↑</button>
        <button type="button" class="btn-quiet pl-btn" data-move="1" data-id="${esc(p.id)}"${i === all.length - 1 ? " disabled" : ""} aria-label="Move ${esc(p.name)} down">↓</button>
        <button type="button" class="btn-quiet pl-btn" data-remove="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button>
      </span>
    </li>`;
  }).join("")}</ul>`;
}

export function render(root) {
  root.dataset.screen = "settings";
  root.innerHTML = `
    ${indexHtml()}
    <form class="card" id="places" novalidate>
      <h2 class="pl-h">Weather places</h2>
      <p class="hint">Each place gets its own weather card on Home. Places are saved on this phone. A town you look up goes to our server, which keeps it for up to 24 hours.</p>
      <div id="pl-rows">${placeRows()}</div>
      <div class="field pl-add">
        <label for="city">Add a place</label>
        <input id="city" name="city" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="For example, Tel Aviv">
      </div>
      <button class="btn" type="submit">Add place</button>
      <button class="btn-quiet" type="button" id="pl-here">${esc(t("settings.here"))}</button>
      <p class="hint">${esc(t("settings.hereHint"))}</p>
      <p class="hint" id="status" role="status"></p>
    </form>
    ${lookHtml()}
    ${skyHtml()}
    ${homeListHtml()}
    ${quizSettingsHtml()}
    ${persistCardHtml()}
    ${backupHtml()}
    ${secretsHtml()}`;
  showPersist(root);
  bindSecrets(root);
  bindLook(root);
  bindSky(root);
  bindHomeList(root);
  bindBackup(root);
  bindIndex(root);
  const form = root.querySelector("#places");
  const rows = root.querySelector("#pl-rows");
  const city = root.querySelector("#city");
  const status = root.querySelector("#status");
  const button = form.querySelector('button[type="submit"]');

  // Typed text not yet added blocks automatic reloads (update delivery rule).
  city.addEventListener("input", () => {
    if (city.value.trim()) form.dataset.dirty = "1"; else delete form.dataset.dirty;
  });

  rows.addEventListener("click", (e) => {
    const mv = e.target.closest("[data-move]");
    const rm = e.target.closest("[data-remove]");
    if (!mv && !rm) return;
    const id = mv ? mv.dataset.id : rm.dataset.remove;
    const name = (places.list().find((p) => p.id === id) || {}).name || "";
    if (mv) places.move(id, Number(mv.dataset.move));
    else places.remove(id);
    rows.innerHTML = placeRows();
    status.textContent = rm ? `Removed ${name}.` : `Moved ${name}.`;
    // Focus stays on the moved row: the same arrow, or its other arrow at the top or bottom.
    const again = mv && (rows.querySelector(`[data-move="${mv.dataset.move}"][data-id="${id}"]:not([disabled])`) ||
      rows.querySelector(`[data-move][data-id="${id}"]:not([disabled])`));
    (again || city).focus();
  });

  // The phone is asked for the position only here, after a tap.
  const here = root.querySelector("#pl-here");
  here.addEventListener("click", async () => {
    unlink(city);
    here.disabled = true;
    status.textContent = t("settings.hereAsking");
    try {
      const added = places.addHere({ name: t("settings.hereName"), ...(await locate()) });
      if (added) { store.remove("weather"); rows.innerHTML = placeRows(); }
      status.textContent = t(added ? "settings.hereAdded" : "settings.hereSame");
    } catch (err) {
      const why = { denied: "settings.hereDenied", timeout: "settings.hereTimeout", none: "settings.hereNone" };
      status.textContent = t(why[err && err.code] || "settings.hereUnavailable");
    } finally {
      here.disabled = false;
    }
  });

  clearOnInput(form);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = city.value.trim();
    if (!name) { flag(city, status, "Type a place first."); return; }
    unlink(city);
    button.disabled = true;
    status.textContent = "Looking up...";
    try {
      const found = await findPlace(name);
      if (!found) { flag(city, status, "Place not found. Try another spelling."); return; }
      if (!places.add(found)) { status.textContent = `${found.name} is already in your list.`; return; }
      store.remove("weather");
      city.value = "";
      delete form.dataset.dirty;
      rows.innerHTML = placeRows();
      status.textContent = `Added ${found.name}. It is on Home now.`;
    } catch (err) {
      status.textContent = `Could not look up the place. ${t(weatherWhy(err.code))}`;
    } finally {
      button.disabled = false;
    }
  });
  foldGroups(root);
}
