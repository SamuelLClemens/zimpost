// Stand-ins for browser and worker globals that macOS jsc lacks, so function tests can run there.
// Import this module FIRST in a test (imports run in order). Only what the functions use is built.
if (typeof URL === "undefined") {
  globalThis.URL = class {
    constructor(text, base) {
      let s = String(text);
      if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) {
        if (!base) throw new TypeError("bad url");
        const b = base instanceof URL ? base : new URL(base);
        if (s.startsWith("//")) s = `${b.protocol}${s}`;
        else if (s.startsWith("/")) s = `${b.protocol}//${b.host}${s}`;
        else s = `${b.protocol}//${b.host}${b.pathname.replace(/[^/]*$/, "")}${s}`;
      }
      const m = /^([a-z][a-z0-9+.-]*:)\/\/(?:([^\/?#@:]*)(?::([^\/?#@]*))?@)?([^\/:?#]+)(?::(\d+))?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(s);
      if (!m) throw new TypeError("bad url");
      this.protocol = m[1].toLowerCase();
      this.username = m[2] || "";
      this.password = m[3] || "";
      this.hostname = m[4].toLowerCase();
      this.port = m[5] || "";
      this.host = this.port ? `${this.hostname}:${this.port}` : this.hostname;
      this.pathname = m[6] || "/";
      this.search = m[7] || "";
      this.hash = m[8] || "";
      const query = this.search.replace(/^\?/, "");
      const pairs = new Map();
      for (const part of query ? query.split("&") : []) {
        const i = part.indexOf("=");
        pairs.set(decodeURIComponent(i < 0 ? part : part.slice(0, i)), decodeURIComponent(i < 0 ? "" : part.slice(i + 1)));
      }
      this.searchParams = { get: (k) => (pairs.has(k) ? pairs.get(k) : null) };
    }
    get origin() { return `${this.protocol}//${this.host}`; }
    get href() { return `${this.protocol}//${this.host}${this.pathname}${this.search}${this.hash}`; }
    toString() { return this.href; }
  };
}
if (typeof TextEncoder === "undefined") {
  globalThis.TextEncoder = class { encode(s) { return Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); } };
}
