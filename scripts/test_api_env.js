// Shared mock environment for the /api/* tests (ZP-T1). Import it FIRST in a test. It installs stand-ins
// for Response, Request, fetch, the edge cache and crypto, so no test makes a real request and no real
// key is used. Runs under jsc -m on macOS and under Node in CI. Nothing here is a test by itself.
import "./jsc_shims.js";

class Headers_ {
  constructor(init) { this.m = new Map(Object.entries(init || {}).map(([k, v]) => [k.toLowerCase(), v])); }
  get(n) { const v = this.m.get(String(n).toLowerCase()); return v === undefined ? null : v; }
}
class Res {
  constructor(body, init) {
    this.body = body; this.status = (init && init.status) || 200; this.ok = this.status < 300;
    this.headers = new Headers_((init && init.headers) || {});
  }
  async text() { return String(this.body); }
  async json() { return JSON.parse(String(this.body)); }
}
if (typeof URLSearchParams === "undefined") globalThis.URLSearchParams = class { constructor(o) { this.o = o; } toString() { return Object.entries(this.o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&"); } };
globalThis.Response = Res;
globalThis.Request = class { constructor(url) { this.url = url; } };
globalThis.AbortController = class { constructor() { this.signal = {}; } abort() {} };
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.TextDecoder = class { decode(b) { return String.fromCharCode(...b); } };
globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
Object.defineProperty(globalThis, "crypto", { configurable: true, writable: true, value: { subtle: { digest: async (_a, bytes) => {
  let h = 5381; for (const b of bytes) h = ((h * 33) ^ b) >>> 0;
  return Uint8Array.from([h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]).buffer;
} } } });
const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url) || null, put: async (r, res) => { store.set(r.url, res); } } };

export const cacheKeys = () => [...store.keys()];
export const clearCache = () => store.clear();
// A fake, obviously not real, app key that exists only in these tests.
export const KEY = "test-key-not-real";
export const env = { APP_KEY: KEY };

// A response whose body reads in `chunks` pieces, like a fetch Response.
export function upstream(text, status = 200, headers = {}, chunk = 0) {
  const r = new Res(text, { status, headers });
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0) & 255);
  const size = chunk || bytes.length || 1;
  let at = 0;
  r.body = { getReader: () => ({ read: async () => {
    if (at >= bytes.length) return { done: true };
    const value = bytes.slice(at, at + size); at += size; return { done: false, value };
  }, cancel: async () => {} }) };
  return r;
}
export const redirect = (to, status = 302) => upstream("", status, { location: to });

export const calls = [];
let reply = () => upstream("{}");
export function mockFetch(fn) { reply = fn; calls.length = 0; }
globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return reply(String(url)); };

export const req = (method, key, body = "{}", extra = {}) => ({
  method,
  headers: { get: (n) => (n === "x-app-key" ? key : extra[n] === undefined ? null : extra[n]) },
  text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
});

let failed = 0;
export function eq(label, got, want) {
  const a = JSON.stringify(got); const b = JSON.stringify(want);
  if (a !== b) failed++;
  print(a === b ? "ok  " : "FAIL", label, a === b ? "" : `got ${a} wanted ${b}`);
}
export async function call(fn, request, environment = env) {
  const res = await fn({ request, env: environment, waitUntil: () => {} });
  let body = null;
  try { body = res.body ? JSON.parse(res.body) : null; } catch (err) { body = String(res.body); }
  return { status: res.status, body };
}
export const ask = (fn, body, key = KEY) => call(fn, req("POST", key, body));
export function finish(label) {
  if (failed) throw new Error(`${failed} failed`);
  print("all passed:", label);
}
