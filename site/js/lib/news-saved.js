// Saved stories (slice 9d, docs/news-design.md 6a). Pure functions over a list of records; the News card keeps
// the list in its private piece. A record holds the headline, outlet, date, the short summary, the owner's note
// and the link (no article text). Removal is a tombstone for 10 seconds (Undo), then only { id, removed } stays.
// Nothing here touches storage or the network, and nothing drops a record except the owner's tap.
export const UNDO_MS = 10 * 1000;
export const RECHECK_MS = 24 * 3600 * 1000;
const EXPORT_VERSION = 1;

export function makeId() {
  const a = new Uint8Array(6);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(a);
  else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return "sv-" + Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

const iso = (ms) => (ms ? new Date(ms).toISOString().replace(/\.\d+Z$/, "Z") : null);
const str = (v, max) => String(v === undefined || v === null ? "" : v).slice(0, max);
const httpsUrl = (v) => { const s = str(v, 600); return /^https:\/\/[^\s]+$/i.test(s) ? s : ""; };

export const live = (list) => (list || []).filter((r) => r && r.url && !r.removed);
export const has = (list, url) => live(list).some((r) => r.url === url);

export function newItem(story, feed, now = Date.now(), archiveOn = true) {
  return {
    id: makeId(), url: story.link, feed: feed ? feed.id : str(story.feed, 40), outlet: feed ? feed.outlet : "", lang: "en",
    published: iso(story.time), saved: iso(now), title: str(story.title, 300), summary: str(story.summary, 300),
    titleEn: null, summaryEn: null, translatedBy: null, thread: null, tags: [], note: "",
    archive: { state: archiveOn ? "unchecked" : "off", url: null, at: null, checked: null, rechecked: false },
  };
}

export function add(list, item) {
  if (!httpsUrl(item.url) || has(list, item.url)) return list;
  return [...(list || []), item];
}

const edit = (list, id, fn) => (list || []).map((r) => (r && r.id === id && r.url ? fn(r) : r));
export const setNote = (list, id, note) => edit(list, id, (r) => ({ ...r, note: str(note, 1000) }));
export const setArchive = (list, id, patch) => edit(list, id, (r) => ({ ...r, archive: { ...r.archive, ...patch } }));
export const remove = (list, id, now = Date.now()) => edit(list, id, (r) => ({ ...r, removed: now }));
export function undo(list, id) {
  return (list || []).map((r) => { if (r && r.id === id && r.url) { const { removed, ...rest } = r; return rest; } return r; });
}
// After the Undo window a removed record keeps only its id and time (a tombstone, so two devices agree later).
export function purge(list, now = Date.now()) {
  return (list || []).map((r) => (r && r.removed && r.url && now - r.removed > UNDO_MS ? { id: r.id, removed: r.removed } : r));
}

// Items whose archive state is "none" and whose single re-check is due (24 hours after the first check).
export function dueRecheck(list, now = Date.now()) {
  return live(list).filter((r) => r.archive && r.archive.state === "none" && !r.archive.rechecked && r.archive.checked && now - Date.parse(r.archive.checked) > RECHECK_MS);
}

const flat = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const FILTERS = [["all", "All"], ["note", "With a note"], ["copy", "Archive copy"], ["nocopy", "No archive copy"]];

export function find(list, { q = "", filter = "all" } = {}) {
  const need = flat(q).split(/[^a-z0-9]+/).filter(Boolean);
  return live(list).filter((r) => {
    if (filter === "note" && !r.note) return false;
    if (filter === "copy" && !(r.archive && r.archive.state === "found")) return false;
    if (filter === "nocopy" && r.archive && r.archive.state === "found") return false;
    const hay = flat(`${r.title} ${r.summary} ${r.note} ${r.outlet} ${(r.tags || []).join(" ")}`);
    return need.every((w) => hay.includes(w));
  }).sort((a, b) => String(b.saved).localeCompare(String(a.saved)));
}

const day = (s) => (s ? String(s).slice(0, 10) : "");
export function toMarkdown(list, now = Date.now()) {
  const items = find(list);
  const lines = [`# Saved stories`, "", `Exported ${day(iso(now))}. ${items.length} stories.`, ""];
  for (const r of items) {
    lines.push(`## ${r.title.replace(/\n/g, " ")}`, `${[r.outlet, day(r.published)].filter(Boolean).join(", ")}`, "", `- Link: ${r.url}`);
    if (r.archive && r.archive.state === "found" && r.archive.url) lines.push(`- Archive copy: ${r.archive.url}`);
    if (r.summary) lines.push("", r.summary);
    if (r.note) lines.push("", `Note: ${r.note.replace(/\n/g, " ")}`);
    lines.push("");
  }
  return lines.join("\n");
}

export const toJson = (list, now = Date.now()) => JSON.stringify({ app: "zimpost-saved", version: EXPORT_VERSION, exported: iso(now), items: (list || []).filter((r) => r && r.url) }, null, 1);

// Reads an export back. Returns { list, added, skipped, error }. Only https links, text fields cut to size;
// a story already saved (same link) is kept as it is. Nothing is removed.
export function fromJson(text, list = []) {
  let data;
  try { data = JSON.parse(String(text)); } catch (err) { return { list, added: 0, skipped: 0, error: "That file is not a Zimpost export." }; }
  if (!data || data.app !== "zimpost-saved" || !Array.isArray(data.items)) return { list, added: 0, skipped: 0, error: "That file is not a Zimpost export." };
  let next = list || [];
  let added = 0;
  let skipped = 0;
  for (const r of data.items.slice(0, 5000)) {
    const url = httpsUrl(r && r.url);
    if (!url || has(next, url)) { skipped++; continue; }
    const arch = r.archive && typeof r.archive === "object" ? r.archive : {};
    const copy = httpsUrl(arch.url);
    next = [...next, {
      id: /^sv-[0-9a-f]{12}$/.test(r.id) && !next.some((x) => x.id === r.id) ? r.id : makeId(), url, feed: str(r.feed, 40), outlet: str(r.outlet, 80), lang: str(r.lang, 8) || "en",
      published: str(r.published, 30) || null, saved: str(r.saved, 30) || iso(Date.now()), title: str(r.title, 300), summary: str(r.summary, 300),
      titleEn: null, summaryEn: null, translatedBy: null, thread: null, tags: Array.isArray(r.tags) ? r.tags.slice(0, 10).map((t) => str(t, 30)) : [], note: str(r.note, 1000),
      archive: { state: ["found", "none", "off", "unchecked"].includes(arch.state) ? arch.state : "unchecked", url: copy || null, at: str(arch.at, 30) || null, checked: str(arch.checked, 30) || null, rechecked: arch.rechecked === true },
    }];
    added++;
  }
  return { list: next, added, skipped, error: "" };
}
