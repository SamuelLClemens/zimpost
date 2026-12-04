// The picture of the day and "on this day" for At a glance. One call to /api/daily per page load
// (the server caches it for hours). Nothing personal is sent; the body is only today's local date.
// Returns null when the key is missing, the phone is offline or the server says no: the card then
// simply shows nothing extra.
let memo = null;

export async function loadDaily(api, date) {
  if (memo && memo.date === date) return memo.data;
  try {
    const data = await api("daily", { date });
    const ok = data && typeof data === "object" ? data : null;
    if (ok) memo = { date, data: ok };
    return ok;
  } catch (err) {
    return null;
  }
}

// Plain checks so the card never puts unchecked values into the page.
export function safePicture(p) {
  if (!p || typeof p !== "object" || typeof p.image !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.image)) return null;
  const page = typeof p.page === "string" && /^https:\/\/commons\.wikimedia\.org\//.test(p.page) ? p.page : "";
  return { image: p.image, description: String(p.description || p.title || "").slice(0, 240), artist: String(p.artist || "").slice(0, 80), licence: String(p.licence || "").slice(0, 40), page };
}

export function safeHistory(list) {
  return (Array.isArray(list) ? list : []).filter((e) => e && Number.isFinite(e.year) && typeof e.text === "string" && e.text).slice(0, 5).map((e) => ({ year: e.year, text: e.text.slice(0, 200) }));
}
