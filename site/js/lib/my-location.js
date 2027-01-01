// "My location" (RING-3, owner's decision): the phone is asked only after a tap, once, without high accuracy. The
// position is rounded to 2 decimals (about 1 km) inside the callback, so the precise one never leaves that function:
// it is not kept, not sent and not written to a log.
const round = (n) => Math.round(n * 100) / 100;
const WHY = { 1: "denied", 3: "timeout" };
const fail = (code) => Object.assign(new Error(code), { code });

// Resolves with { lat, lon }; rejects with code "none", "denied", "timeout" or "unavailable".
export function locate(geo = globalThis.navigator?.geolocation) {
  return new Promise((resolve, reject) => {
    if (!geo) { reject(fail("none")); return; }
    geo.getCurrentPosition(
      ({ coords }) => {
        const lat = round(coords.latitude);
        const lon = round(coords.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lon)) resolve({ lat, lon });
        else reject(fail("unavailable"));
      },
      (err) => reject(fail(WHY[err && err.code] || "unavailable")),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    );
  });
}
