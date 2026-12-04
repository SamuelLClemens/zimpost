// Stand-ins for the two jsc shell globals the tests use, so the same test files run under Node in CI.
// Loaded with `node --import ./scripts/node_shims.mjs scripts/test_x.js` (see check_tests in check.py).
import { readFileSync } from "node:fs";

if (typeof globalThis.print === "undefined") globalThis.print = (...parts) => console.log(...parts);
if (typeof globalThis.read === "undefined") globalThis.read = (path) => readFileSync(path, "utf8");
if (typeof globalThis.quit === "undefined") globalThis.quit = (code) => process.exit(code || 0);
