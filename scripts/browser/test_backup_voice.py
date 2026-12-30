#!/usr/bin/env python3
"""Headless Chrome: voice recordings survive a backup and a restore (fix/backup-voice).

Run: python3 -I scripts/browser/test_backup_voice.py   (needs Chrome; CHROME=path to override)
Seeds made-up audio bytes on a note, saves a backup through the Settings button and restores it through
the confirm step: on an empty phone, on the same phone with a file from before the fix (the recording is
{}), with a file that lacks the recording, the note or the whole piece, and with a write that fails.
The bytes are compared each time.
"""
import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import harness as h
from test_backup import HOOK, PICK, open_locked, save_locked

SIZE = 300000

# Two clips on one note, filled with every byte value; `seed` makes each one different.
SEED = """(async () => {
  const p = await import('/js/lib/pieces.js');
  const nd = await import('/js/lib/note-doc.js');
  const clip = (id, seed) => ({id, type: 'audio/mp4', ms: 5000, created: 1,
    blob: new Blob([Uint8Array.from({length: %d}, (_, i) => (i * 7 + seed + (i >> 9)) %% 256)], {type: 'audio/mp4'})});
  let d = nd.save(nd.emptyDoc(), 'nt-a', 'With voice', 0);
  d = nd.addClip(d, 'nt-a', clip('cl-1', 1));
  d = nd.addClip(d, 'nt-a', clip('cl-2', 2));
  await p.replaceAll([{pid: 'p-voice', type: 'notes', sid: 'me', owner: 'me', schema: 1, rev: 1, level: 'private', grants: [], kind: 'doc', updated: 1, data: d}]);
  return true;
})()""" % SIZE

# {clip id: "length:type:sha256"} read straight from the database; a clip that is not audio reads "lost".
SNAP = """(async () => {
  const db = await new Promise((res) => { const r = indexedDB.open('zimpost'); r.onsuccess = () => res(r.result); });
  const all = await new Promise((res) => { const q = db.transaction('pieces').objectStore('pieces').getAll(); q.onsuccess = () => res(q.result); });
  db.close();
  const out = {};
  for (const rec of all) for (const n of (rec.data && rec.data.notes) || []) for (const c of n.audio || []) {
    if (!(c.blob instanceof Blob)) { out[c.id] = 'lost'; continue; }
    const hash = await crypto.subtle.digest('SHA-256', await c.blob.arrayBuffer());
    out[c.id] = c.blob.size + ':' + c.blob.type + ':' + Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return out;
})()"""

WIPE = "(async () => { const p = await import('/js/lib/pieces.js'); return p.replaceAll([]); })()"
# The next write of a piece aborts its transaction, as a full phone does.
FULL = """(() => { const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...a) { const r = put.apply(this, a); IDBObjectStore.prototype.put = put; this.transaction.abort(); return r; };
  return true; })()"""


# The next put throws at once (not a transaction abort).
THROWS = """(() => { const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () { IDBObjectStore.prototype.put = put; throw new Error('put refused'); };
  return true; })()"""

BUILD = """(async () => { const b = await import('/js/lib/backup.js'); const report = {};
  const f = JSON.parse(await b.build(%s, new Date(), report));
  return {report, audio: f.pieces.flatMap((p) => (p.data.notes || []).flatMap((n) => n.audio || [])).length}; })()"""


def restore(cdp, c, text, label, full=False, want=None, code=None):
    cdp.value("document.querySelector('#bk-status').textContent = ''; true")
    if code:
        open_locked(cdp, text, code)
    else:
        cdp.value(PICK + "(" + json.dumps(text) + ")", wait=True)
    c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-go]')", timeout=30), label + ": preview shows")
    if full:
        cdp.value(FULL)
    cdp.value("document.querySelector('[data-bk-go]').click(); true")
    want = want or ("Nothing was changed" if full else "^Restored")
    c.ok(h.wait_for(cdp, "/%s/.test(document.querySelector('#bk-status').textContent)" % want, timeout=15), label + ": status")


def main():
    tmp = tempfile.mkdtemp(prefix="zp-bkv-")
    c = h.Checks("backup-voice")
    h.build_release(Path(tmp) / "site")
    srv = h.Server(Path(tmp) / "site")
    chrome, profile, cdp = h.start_chrome(375, 812)
    try:
        cdp.call("Page.navigate", url=srv.url + "#/settings")
        c.ok(h.wait_for(cdp, "!!document.querySelector('[data-bk-save]')", timeout=25), "Settings shows the backup card")
        cdp.value(HOOK)
        c.ok(cdp.value(SEED, wait=True) is True, "seeded two made-up recordings")
        before = cdp.value(SNAP, wait=True)
        c.ok(len(before) == 2 and "lost" not in before.values(), "both recordings are on the phone", str(before))

        locked, code = save_locked(cdp)
        c.ok(bool(locked), "a backup file was produced")
        print(f"     locked file {len(locked) * 3 // 4} bytes for {2 * SIZE} bytes of audio")
        # The readable form, as the app saved it before locked files: old files must still restore.
        saved = cdp.value("(async () => (await import('/js/lib/backup.js')).build())()", wait=True)

        cdp.value(WIPE, wait=True)
        restore(cdp, c, locked, "empty phone", code=code)
        after = cdp.value(SNAP, wait=True)
        c.ok(after == before, "empty phone: the audio bytes come back", str(after))

        # A file made before the fix holds {} where each recording was.
        old = json.loads(saved)
        for clip in old["pieces"][0]["data"]["notes"][0]["audio"]:
            clip["blob"] = {}
        cdp.value(SEED, wait=True)
        restore(cdp, c, json.dumps(old), "old file")
        after = cdp.value(SNAP, wait=True)
        c.ok(after == before, "old file: the recordings on the phone are kept", str(after))

        for label, cut in (("file without one recording", lambda f: f["pieces"][0]["data"]["notes"][0]["audio"].pop()),
                           ("file without the note", lambda f: f["pieces"][0]["data"].update(notes=[])),
                           ("file without the piece", lambda f: f.update(pieces=[]))):
            older = json.loads(saved)
            cut(older)
            cdp.value(SEED, wait=True)
            restore(cdp, c, json.dumps(older), label)
            after = cdp.value(SNAP, wait=True)
            c.ok(after == before, label + ": the recordings on the phone are kept", str(after))

        cdp.value(SEED, wait=True)
        restore(cdp, c, saved, "full phone", full=True)
        after = cdp.value(SNAP, wait=True)
        c.ok(after == before, "full phone: the old recordings survive", str(after))

        cdp.value(SEED, wait=True)
        cdp.value(THROWS)
        restore(cdp, c, saved, "put throws", full=False, want="Nothing was changed")
        after = cdp.value(SNAP, wait=True)
        c.ok(after == before, "put throws: the old recordings survive", str(after))

        r = cdp.value(BUILD % "{max: 1000000 / 2}", wait=True)
        c.ok(r["report"] == {"leftOut": 2} and r["audio"] == 0, "over the size limit: saved without recordings and says so", str(r))
        r = cdp.value(BUILD % "{pieces: {allRecords: async (o) => { if (o && o.strict) throw new Error('x'); return []; }}}", wait=True)
        c.ok(r["report"] == {"unread": True}, "unreadable database: the file is marked incomplete", str(r))
    finally:
        h.stop_chrome(chrome, profile)
        srv.close()
        shutil.rmtree(tmp, ignore_errors=True)
    c.finish()


if __name__ == "__main__":
    main()
