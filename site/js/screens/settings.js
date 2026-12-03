import * as store from "../lib/store.js";
import { esc } from "../lib/dom.js";
import { findPlace } from "../lib/weather.js";
import { secretsHtml, bindSecrets } from "./settings-secrets.js";

export function render(root) {
  root.dataset.screen = "settings";
  const place = store.get("place");
  const units = store.get("units", "c");
  const saved = place ? place.name : "";
  root.innerHTML = `
    <form class="card" id="settings" novalidate>
      <div class="field">
        <label for="city">Your city</label>
        <input id="city" name="city" type="text" autocomplete="off" autocapitalize="words" value="${esc(saved)}" placeholder="For example, Tel Aviv">
        <p class="hint">Stored on this phone only. Used to look up the weather.</p>
      </div>
      <div class="field">
        <label for="units">Temperature</label>
        <select id="units" name="units">
          <option value="c"${units === "c" ? " selected" : ""}>Celsius</option>
          <option value="f"${units === "f" ? " selected" : ""}>Fahrenheit</option>
        </select>
      </div>
      <button class="btn" type="submit">Save</button>
      <p class="hint" id="status" role="status"></p>
    </form>${secretsHtml()}`;
  bindSecrets(root);
  const form = root.querySelector("#settings");
  const city = root.querySelector("#city");
  const status = root.querySelector("#status");
  const button = root.querySelector("button");

  // An unsaved edit blocks automatic reloads (update delivery rule).
  const markDirty = () => {
    const dirty = city.value.trim() !== saved || form.units.value !== units;
    if (dirty) form.dataset.dirty = "1"; else delete form.dataset.dirty;
  };
  city.addEventListener("input", markDirty);
  form.units.addEventListener("change", markDirty);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = city.value.trim();
    if (!name) { status.textContent = "Type a city first."; return; }
    button.disabled = true;
    status.textContent = "Looking up...";
    try {
      const found = name === saved && place ? place : await findPlace(name);
      if (!found) { status.textContent = "City not found. Try another spelling."; return; }
      store.set("place", found);
      store.set("units", form.units.value);
      store.remove("weather");
      delete form.dataset.dirty;
      location.hash = "#/";
    } catch (err) {
      status.textContent = "Could not look up the city. Check your connection.";
    } finally {
      button.disabled = false;
    }
  });
}
