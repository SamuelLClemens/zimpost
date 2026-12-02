import * as store from "../lib/store.js";
import { esc } from "../lib/dom.js";
import { icon } from "../lib/icons.js";
import { loadWeather, describe, weatherKey } from "../lib/weather.js";

function placeLabel(place) {
  return [place.name, place.region, place.country].filter(Boolean).join(", ");
}

function paint(root, place, w, units, notice) {
  const d = describe(w.code, w.day);
  const mins = Math.max(0, Math.round((Date.now() - w.fetched) / 60000));
  const deg = units === "f" ? "°F" : "°C";
  root.innerHTML = `
    <section class="card hero">
      <p class="place">${esc(placeLabel(place))}</p>
      <div class="wx">${icon(d.icon)}
        <div><div class="temp">${w.temp}°</div><div class="cond">${esc(d.label)}</div></div>
      </div>
      <div class="hilo"><div><span>High</span>${w.hi}${deg}</div><div><span>Low</span>${w.lo}${deg}</div><div><span>Feels like</span>${w.feels}${deg}</div></div>
      <p class="meta">Updated ${mins < 1 ? "just now" : mins + " min ago"}. Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0).</p>
      ${notice ? `<p class="notice">${esc(notice)}</p>` : ""}
    </section>`;
}

export async function render(root) {
  root.dataset.screen = "today";
  const place = store.get("place");
  const units = store.get("units", "c");
  if (!place) {
    root.innerHTML = `<section class="card hero"><h1>Welcome</h1>
      <p>Type your city once in Settings. It stays on this phone and is never saved on a server.</p>
      <a class="btn" href="#/settings">Open Settings</a></section>`;
    return;
  }
  const cached = store.get("weather");
  const usable = cached && cached.key === weatherKey(place, units) ? cached : null;
  if (usable) paint(root, place, usable, units, "");
  else root.innerHTML = '<section class="card hero skeleton">Loading weather...</section>';
  try {
    const w = await loadWeather(place, units, usable);
    store.set("weather", w);
    if (root.dataset.screen === "today") paint(root, place, w, units, "");
  } catch (err) {
    if (root.dataset.screen !== "today") return;
    if (usable) paint(root, place, usable, units, "Could not refresh. Showing the last reading.");
    else root.innerHTML = '<section class="card hero"><h1>No weather yet</h1><p class="notice">Could not load the forecast. Check your connection and reopen the app.</p></section>';
  }
}
