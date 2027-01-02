// The locked backup file (MP-7, docs/mp-7-design.md 3.1 and 3.2): make a code, lock bytes, open them.
// Web Crypto only. No page access, no storage, no network. Nothing here keeps or logs a passphrase or a key.
//
//   "ZPLOCK01" | header length (4 bytes, big endian) | header (UTF-8 JSON) | parts | SHA-256 of all before
//   each part: IV (12 random bytes), then the AES-256-GCM ciphertext with its 16 byte tag.
// Part 0 is the backup JSON, padded with spaces to a 64 KB step; each further part is one recording.
// The additional data of every part is the exact header bytes, the part number and the part count.

export const ROUNDS = 600000;
const MAX_ROUNDS = 2000000;
const MAX_HEADER = 65536;
const MAGIC = "ZPLOCK01";
const FORMAT = "zimpost-backup-locked";
const TEXT_FORMAT = "zimpost-backup-locked-text";   // the same bytes as base64 in a .json file
const STEP = 65536;
const IV = 12;
const TAG = 16;
const SUM = 32;
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";   // Crockford: 32 letters, no I, L, O or U
const CODE_LENGTH = 20;
const MIN_PHRASE = 16;

const fail = (code) => Object.assign(new Error(code), { code });
const utf8 = (s) => new TextEncoder().encode(s);

// 20 letters, 100 bits, as four groups of five. 256 is a multiple of 32, so every letter is equally likely.
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  const letters = Array.from(bytes, (b) => ALPHABET[b & 31]).join("");
  return letters.match(/.{5}/g).join("-");
}

// One function for saving and for opening, so the same typing always gives the same key. Text that reads as a
// code (20 letters of the set, case, spaces and hyphens ignored, O as 0, I and L as 1) is taken as one;
// anything else is a phrase, trimmed.
export function prepare(text) {
  const s = String(text || "").normalize("NFKC").trim();
  const code = s.replace(/[\s-]/g, "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");
  return isCode(code) ? code : s;
}

// Whether the text is already in the shape of a prepared code.
const isCode = (s) => s.length === CODE_LENGTH && [...s].every((ch) => ALPHABET.includes(ch));
export const isAppCode = (text) => isCode(prepare(text));

// Letters and keys that stand next to each other, in both directions.
const RUNS = ["abcdefghijklmnopqrstuvwxyz", "01234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"]
  .flatMap((run) => [run, [...run].reverse().join("")]);

// Why an own phrase is not enough: "short", "repeated" (one pattern, with up to 3 characters after it), "few"
// (under 5 different characters), "common" (one word of up to 14 letters with only digits or signs around it), "sequence" (most characters follow their neighbour, as in 123456) or null.
export function phraseProblem(text) {
  const s = String(text || "").normalize("NFKC").trim();
  const chars = [...s.toLowerCase()];
  if ([...s].length < MIN_PHRASE) return "short";
  if (/^([\s\S]+?)\1+[\s\S]{0,3}$/.test(s.toLowerCase())) return "repeated";
  if (new Set(chars.filter((c) => c.trim())).size < 5) return "few";
  if (/^[^\p{L}]*\p{L}{1,14}[^\p{L}]*$/u.test(s)) return "common";
  const steps = chars.slice(1).filter((c, i) => RUNS.some((run) => run.includes(chars[i] + c))).length;
  return steps >= (chars.length - 1) * 0.7 ? "sequence" : null;
}

function toBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64(text) {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(passphrase, salt, rounds, use) {
  const base = await crypto.subtle.importKey("raw", utf8(prepare(passphrase)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, base,
    { name: "AES-GCM", length: 256 }, false, [use]);
}

function aad(header, n, count) {
  const out = new Uint8Array(header.length + 8);
  out.set(header);
  const view = new DataView(out.buffer);
  view.setUint32(header.length, n);
  view.setUint32(header.length + 4, count);
  return out;
}

function join(chunks) {
  const out = new Uint8Array(chunks.reduce((sum, c) => sum + c.length, 0));
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

// main: the backup JSON text. recordings: an array of Uint8Array. Returns the file's bytes.
export async function lock(main, recordings, passphrase) {
  const text = utf8(main);
  const padded = new Uint8Array(Math.max(1, Math.ceil(text.length / STEP)) * STEP).fill(32);
  padded.set(text);
  const plain = [padded, ...recordings];
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const header = utf8(JSON.stringify({
    format: FORMAT, version: 1, kdf: { name: "PBKDF2", hash: "SHA-256", rounds: ROUNDS, salt: toBase64(salt) },
    cipher: "AES-256-GCM", parts: plain.map((p) => p.length + TAG),
  }));
  if (header.length > MAX_HEADER) throw fail("tooMany");
  const key = await deriveKey(passphrase, salt, ROUNDS, "encrypt");
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, header.length);
  const chunks = [utf8(MAGIC), length, header];
  for (let i = 0; i < plain.length; i += 1) {
    const iv = crypto.getRandomValues(new Uint8Array(IV));
    const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(header, i, plain.length) }, key, plain[i]);
    chunks.push(iv, new Uint8Array(sealed));
  }
  chunks.push(new Uint8Array(await crypto.subtle.digest("SHA-256", join(chunks))));
  return join(chunks);
}

const startsWith = (bytes, word) => bytes.length >= word.length && [...word].every((ch, i) => bytes[i] === ch.charCodeAt(0));

// The .json form of a locked file, for a share sheet that refuses a binary one.
export const asText = (bytes) => JSON.stringify({ format: TEXT_FORMAT, data: toBase64(bytes) });

// The locked bytes inside a picked file, or null when it is not a locked backup at all.
export function lockedBytes(file) {
  if (startsWith(file, MAGIC)) return file;
  if (!startsWith(file, `{"format":"${TEXT_FORMAT}"`)) return null;
  try { return fromBase64(JSON.parse(new TextDecoder().decode(file)).data); } catch (err) { return new Uint8Array(0); }
}

function readHeader(bytes) {
  if (!startsWith(bytes, MAGIC) || bytes.length < MAGIC.length + 4 + SUM) return null;
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(MAGIC.length);
  const from = MAGIC.length + 4;
  if (n < 2 || n > MAX_HEADER || from + n + SUM > bytes.length) return null;
  const raw = bytes.slice(from, from + n);
  try { return { raw, json: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw)), from: from + n }; } catch (err) { return null; }
}

// Everything is checked before any key work. Then every part is opened; one failure refuses the whole file.
// Errors carry code "damaged", "newer" or "wrong".
export async function open(bytes, passphrase) {
  const head = readHeader(bytes);
  const newer = Boolean(head && head.json && head.json.format === FORMAT && head.json.version > 1);
  if (!head) throw fail("damaged");
  const body = bytes.subarray(0, bytes.length - SUM);
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
  if (newer) throw fail("newer");
  if (!sum.every((b, i) => b === bytes[body.length + i])) throw fail("damaged");
  const h = head.json || {};
  const kdf = h.kdf || {};
  if (h.format !== FORMAT || h.version !== 1 || h.cipher !== "AES-256-GCM" || kdf.name !== "PBKDF2" || kdf.hash !== "SHA-256" ||
    !Number.isInteger(kdf.rounds) || kdf.rounds < ROUNDS || kdf.rounds > MAX_ROUNDS || typeof kdf.salt !== "string" ||
    !Array.isArray(h.parts) || !h.parts.length || !h.parts.every((p) => Number.isInteger(p) && p >= TAG) ||
    h.parts.reduce((all, p) => all + IV + p, head.from) !== body.length) throw fail("damaged");
  let salt;
  try { salt = fromBase64(kdf.salt); } catch (err) { throw fail("damaged"); }
  if (salt.length !== 16) throw fail("damaged");
  const key = await deriveKey(passphrase, salt, kdf.rounds, "decrypt");
  const parts = [];
  let at = head.from;
  for (let i = 0; i < h.parts.length; i += 1) {
    const iv = bytes.subarray(at, at + IV);
    const sealed = bytes.subarray(at + IV, at + IV + h.parts[i]);
    at += IV + h.parts[i];
    try {
      parts.push(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: aad(head.raw, i, h.parts.length) }, key, sealed)));
    } catch (err) { throw fail("wrong"); }
  }
  return { main: new TextDecoder().decode(parts[0]).trimEnd(), recordings: parts.slice(1) };
}
