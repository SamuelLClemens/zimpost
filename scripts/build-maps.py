#!/usr/bin/env python3
"""One-time converter (ZP-N2): Natural Earth 5.1.2 GeoJSON -> site/data/maps/<iso2>.json and index.json.

Natural Earth is public domain (naturalearthdata.com/about/terms-of-use). Run offline, by hand, when the
shapes change; the result is committed. Never run by CI or by the phone.

  python3 -I scripts/build-maps.py DIR        DIR holds (from github.com/nvkelso/natural-earth-vector, tag v5.1.2):
    ne_50m_admin_0_countries.geojson, ne_10m_admin_1_states_provinces.geojson,
    ne_50m_admin_0_breakaway_disputed_areas.geojson, ne_50m_admin_0_boundary_lines_disputed_areas.geojson

Each country file: {v, iso, name, w, h, outline, regions:[{n, d}], disputed:[{n, note, d, line}]}.
`d` is an SVG path of whole numbers in a viewBox 0 0 w h (w = 1000). Far-flung parts (Alaska, Hawaii, overseas
territories) are left off so the outline stays readable; the file says so in `trimmed`.
"""
import json, math, re, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "site" / "data" / "maps"
W = 1000
LIMIT = 55_000          # bytes per country file (design target: under 60 KB)
FAR_DEG = 45            # a polygon this far from the largest one is dropped from the outline


def polys(g):
    if not g:
        return []
    return g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]] if g["type"] == "Polygon" else []


def lines(g):
    if not g:
        return []
    return g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]] if g["type"] == "LineString" else []


def area(ring):
    return abs(sum(ring[i][0] * ring[i - 1][1] - ring[i - 1][0] * ring[i][1] for i in range(len(ring)))) / 2


def centroid(ring):
    return (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))


def dp(pts, eps):
    """Douglas-Peucker, iterative."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        n = math.hypot(dx, dy)
        best, idx = -1, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = math.hypot(x - x1, y - y1) if n == 0 else abs(dy * x - dx * y + x2 * y1 - y2 * x1) / n
            if d > best:
                best, idx = d, i
        if best > eps:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


class Proj:
    def __init__(self, lon0, lat0, scale):
        self.lon0, self.lat0, self.k, self.s = lon0, lat0, math.cos(math.radians(lat0)), scale

    def __call__(self, lon, lat):
        return ((lon - self.lon0) * self.k * self.s, (self.lat0 - lat) * self.s)


def path(rings, proj, eps, close=True):
    parts = []
    for r in rings:
        pts = [proj(x, y) for x, y in r]
        pts = dp(pts, eps)
        ints, last = [], None
        for x, y in pts:
            q = (round(x), round(y))
            if q != last:
                ints.append(q)
                last = q
        if len(ints) < (3 if close else 2):
            continue
        parts.append("M" + "L".join(f"{x} {y}" for x, y in ints) + ("Z" if close else ""))
    return "".join(parts)


def shift_rings(rings, flip):
    return [[(x + 360 if flip and x < 0 else x, y) for x, y, *_ in r] for r in rings]


def build_country(feat, regions, disputed_f, lines_f, eps):
    pr = feat["properties"]
    all_polys = polys(feat["geometry"])
    outer = [p[0] for p in all_polys]
    flip = False
    big = max(outer, key=area)
    allx = [x for r in outer for x, _ in (q[:2] for q in r)]
    if max(allx) > 170 and min(allx) < -170 and centroid(big)[0] > 0:
        flip = True
    outer = shift_rings(outer, flip)
    big = max(outer, key=area)
    bc = centroid(big)
    kept = [r for r in outer if area(r) >= area(big) * 0.0006 and max(abs(centroid(r)[0] - bc[0]), abs(centroid(r)[1] - bc[1])) <= FAR_DEG]
    trimmed = len(kept) < len(outer)
    xs = [x for r in kept for x, _ in r]
    ys = [y for r in kept for _, y in r]
    lon0, lon1, lat0, lat1 = min(xs), max(xs), min(ys), max(ys)
    pad = max(lon1 - lon0, lat1 - lat0) * 0.03 + 0.05
    lon0, lon1, lat0, lat1 = lon0 - pad, lon1 + pad, lat0 - pad, lat1 + pad
    midlat = (lat0 + lat1) / 2
    k = math.cos(math.radians(midlat))
    scale = W / ((lon1 - lon0) * k)
    h = round((lat1 - lat0) * scale)
    if h > 1400:                     # very tall country: fit the height instead
        scale = 1400 / (lat1 - lat0)
        h = 1400
    proj = Proj(lon0, lat1, scale)
    proj.k = k
    wdt = round((lon1 - lon0) * k * scale)

    def inside_box(r):
        c = centroid(r)
        return lon0 <= c[0] <= lon1 and lat0 <= c[1] <= lat1

    out = {"v": 1, "iso": pr["_iso"], "name": pr["NAME_EN"] or pr["ADMIN"], "w": wdt, "h": h,
           "outline": path(kept, proj, eps), "regions": [], "disputed": []}
    if trimmed:
        out["trimmed"] = True
    for rf in regions:
        rr = [p[0] for p in polys(rf["geometry"])]
        rr = shift_rings(rr, flip)
        rr = [r for r in rr if inside_box(r) and area(r) > 0]
        d = path(rr, proj, eps)
        if d:
            out["regions"].append({"n": rf["properties"]["name_en"] or rf["properties"]["name"], "d": d})
    for df in disputed_f:
        rr = shift_rings([p[0] for p in polys(df["geometry"])], flip)
        rr = [r for r in rr if inside_box(r)]
        d = path(rr, proj, eps)
        if d:
            p = df["properties"]
            out["disputed"].append({"n": p.get("NAME") or "", "note": p.get("NOTE_BRK") or p.get("NOTE_ADM0") or "", "d": d})
    for lf in lines_f:
        ll = [[(x + 360 if flip and x < 0 else x, y) for x, y, *_ in ln] for ln in lines(lf["geometry"])]
        ll = [ln for ln in ll if all(lon0 <= x <= lon1 and lat0 <= y <= lat1 for x, y in ln)]
        d = path(ll, proj, eps, close=False)
        if d:
            p = lf["properties"]
            out["disputed"].append({"n": p.get("NAME") or "", "note": p.get("NOTE") or "Disputed line", "d": d, "line": True})
    return out


def main(src):
    src = Path(src)
    load = lambda n: json.load(open(src / n))
    countries = load("ne_50m_admin_0_countries.geojson")["features"]
    admin1 = load("ne_10m_admin_1_states_provinces.geojson")["features"]
    brk = load("ne_50m_admin_0_breakaway_disputed_areas.geojson")["features"]
    dl = load("ne_50m_admin_0_boundary_lines_disputed_areas.geojson")["features"]
    by_iso = {}
    for f in admin1:
        by_iso.setdefault(f["properties"]["iso_a2"], []).append(f)
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.json"):
        old.unlink()
    index = {"v": 1, "source": "Natural Earth 5.1.2, public domain", "countries": [], "regions": {}}
    sizes = {}
    for f in countries:
        p = f["properties"]
        iso = (p.get("ISO_A2_EH") or p.get("ISO_A2") or "").lower()
        if not re.fullmatch(r"[a-z]{2}", iso) or not polys(f["geometry"]):
            continue
        if iso in sizes:             # a territory sharing its parent's code (Ashmore and Cartier): the first feature wins
            continue
        p["_iso"] = iso
        name = p["NAME_EN"] or p["ADMIN"]
        regs = by_iso.get(iso.upper(), [])
        # disputed areas: administered by, or claimed by, this country; lines whose box touches it
        dis = [d for d in brk if d["properties"]["ADMIN"] == p["ADMIN"] or ("Claimed by " + name) in (d["properties"].get("NOTE_BRK") or "")]
        eps = 1.1
        while True:
            res = build_country(f, regs, dis, dl, eps)
            raw = json.dumps(res, separators=(",", ":"), ensure_ascii=False)
            if len(raw.encode()) <= LIMIT or eps > 40:
                break
            eps *= 1.35
        (OUT / f"{iso}.json").write_text(raw + "\n", encoding="utf-8")
        sizes[iso] = len(raw.encode())
        alt = sorted({a for a in (p.get("NAME"), p.get("NAME_LONG"), p.get("ADMIN")) if a and a != name})
        index["countries"].append({"iso": iso, "name": name, "alt": alt})
        for rf in regs:
            rp = rf["properties"]
            rn = rp["name_en"] or rp["name"]
            names = {n for n in (rn, rp["name"]) if n} | {a.strip() for a in (rp.get("name_alt") or "").split("|") if a.strip()}
            for n in names:
                if n and len(n) >= 4:
                    v = iso if n == rn else f"{iso}|{rn}"
                    cur = index["regions"].setdefault(n, [])
                    if v not in cur:
                        cur.append(v)
    for n, v in index["regions"].items():
        index["regions"][n] = v[0] if len(v) == 1 else v
    index["countries"].sort(key=lambda c: c["iso"])
    (OUT / "index.json").write_text(json.dumps(index, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    top = sorted(sizes.items(), key=lambda kv: -kv[1])[:5]
    print(f"{len(sizes)} countries; total {sum(sizes.values())} bytes; largest {top}; index {(OUT / 'index.json').stat().st_size} bytes")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
