// Open-Meteo (CC BY 4.0, no key, CORS open). Called straight from the phone.
// Only a rounded latitude and longitude (about 1 km) leave the device; no name goes to the forecast call.
const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const FRESH_MS = 15 * 60 * 1000;

const round = (n) => Math.round(n * 100) / 100;

export async function findPlace(name) {
  const url = `${GEO}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("lookup failed");
  const json = await res.json();
  const hit = json.results && json.results[0];
  if (!hit) return null;
  return { name: hit.name, region: hit.admin1 || "", country: hit.country || "", lat: round(hit.latitude), lon: round(hit.longitude) };
}

export function weatherKey(place, units) {
  return `${place.lat},${place.lon},${units}`;
}

// Returns the cached reading when it is fresh, otherwise fetches a new one.
export async function loadWeather(place, units, cached) {
  const key = weatherKey(place, units);
  if (cached && cached.key === key && Date.now() - cached.fetched < FRESH_MS) return cached;
  const unit = units === "f" ? "&temperature_unit=fahrenheit" : "";
  const url = `${FORECAST}?latitude=${place.lat}&longitude=${place.lon}` +
    "&current=temperature_2m,apparent_temperature,weather_code,is_day" +
    `&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1${unit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("forecast failed");
  const j = await res.json();
  return {
    key,
    fetched: Date.now(),
    temp: Math.round(j.current.temperature_2m),
    feels: Math.round(j.current.apparent_temperature),
    code: j.current.weather_code,
    day: j.current.is_day === 1,
    hi: Math.round(j.daily.temperature_2m_max[0]),
    lo: Math.round(j.daily.temperature_2m_min[0]),
  };
}

// WMO weather codes grouped into a label and an icon.
export function describe(code, day) {
  if (code === 0) return { label: day ? "Clear" : "Clear night", icon: day ? "sun" : "moon" };
  if (code <= 2) return { label: "Partly cloudy", icon: "partly" };
  if (code === 3) return { label: "Overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "fog" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "rain" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: "Rain", icon: "rain" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: "Snow", icon: "snow" };
  if (code >= 95) return { label: "Thunderstorm", icon: "storm" };
  return { label: "Cloudy", icon: "cloud" };
}
