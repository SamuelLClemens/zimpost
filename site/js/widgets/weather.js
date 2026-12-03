// Weather widget: today's reading for the place set in Settings. Open-Meteo, no key.
// Touches only host and ctx. The last reading is kept in its piece, so a reopen paints at once.
import { esc } from "../lib/dom.js";
import { icon } from "../lib/icons.js";
import { loadWeather, describe, weatherKey } from "../lib/weather.js";

export const manifest = {
  id: "weather",
  title: "Weather",
  icon: "sun",
  group: "today",
  sizes: ["full"],
  defaults: { size: "full", collapsed: false, config: {} },
  configFields: [], // place and units come from Settings until the edit sheet (slice 4)
  data: "doc",
  refresh: { visible: true, minutes: 15 },
  sharing: "shareable",
};

function placeLabel(place) {
  return [place.name, place.region, place.country].filter(Boolean).join(", ");
}

function paint(host, ctx, place, w, notice) {
  const d = describe(w.code, w.day);
  const mins = Math.max(0, Math.round((Date.now() - w.fetched) / 60000));
  const deg = ctx.config.units === "f" ? "°F" : "°C";
  host.innerHTML = `
    <p class="place">${esc(placeLabel(place))}</p>
    <div class="wx">${icon(d.icon)}
      <div><div class="temp">${w.temp}°</div><div class="cond">${esc(d.label)}</div></div>
    </div>
    <div class="hilo"><div><span>High</span>${w.hi}${deg}</div><div><span>Low</span>${w.lo}${deg}</div><div><span>Feels like</span>${w.feels}${deg}</div></div>
    <p class="meta">Updated ${mins < 1 ? "just now" : mins + " min ago"}. Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0).</p>
    ${notice ? `<p class="notice">${esc(notice)}</p>` : ""}`;
  ctx.summary(`${w.temp}${deg}, ${d.label}, ${place.name}`);
}

export async function render(host, ctx) {
  const { place, units } = ctx.config;
  if (!place) {
    host.innerHTML = `<p>Type your city once in Settings. It stays on this phone and is never saved on a server.</p>
      <a class="btn" href="#/settings">Open Settings</a>`;
    ctx.summary("No city yet");
    return;
  }
  const cached = await ctx.piece.read();
  const usable = cached && cached.key === weatherKey(place, units) ? cached : null;
  if (usable) paint(host, ctx, place, usable, "");
  else {
    host.innerHTML = '<p class="skeleton">Loading weather...</p>';
    ctx.summary("Loading...");
  }
  try {
    const w = await loadWeather(place, units, usable);
    if (w !== usable) await ctx.piece.write(w);
    if (host.isConnected) paint(host, ctx, place, w, "");
  } catch (err) {
    if (!host.isConnected) return;
    if (usable) paint(host, ctx, place, usable, "Could not refresh. Showing the last reading.");
    else {
      host.innerHTML = '<p class="notice">Could not load the forecast. Check your connection and reopen the app.</p>';
      ctx.summary("No weather yet");
    }
  }
}
