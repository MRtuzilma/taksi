"""3D BINOLAR: OpenStreetMap + Microsoft (sun'iy yo'ldosh suratidan olingan, qishloqlar ham bor, ODbL).
Ishlatish: python scripts/buildings.py osm.geojsonseq chiqish.geojsonseq   (keyin tippecanoe bilan pmtiles qilinadi)
Microsoft binosi OSM binosi ustiga tushsa, OSM'niki qoladi."""
import csv, gzip, io, json, math, sys, urllib.request

W, S, E, N = 60.0, 40.95, 61.8, 42.05
LINKS = "https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv"
TALL = {"apartments", "hotel", "hospital", "office", "dormitory"}
MID = {"school", "kindergarten", "university", "college", "public", "retail", "commercial", "mosque", "train_station"}

def get(url):
    for k in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "shaharga-xarita"}), timeout=300).read()
        except Exception as e:
            print("qayta:", url[-80:], e, flush=True)
    raise SystemExit("yuklab bo'lmadi: " + url)

def qk(z, lon, lat):
    n = 2 ** z; x = int((lon + 180) / 360 * n); r = math.radians(lat); y = int((1 - math.asinh(math.tan(r)) / math.pi) / 2 * n)
    return "".join(str(((x >> i) & 1) | (((y >> i) & 1) << 1)) for i in range(z - 1, -1, -1))

src, dst = sys.argv[1:3]
CELL = 0.0004; grid = {}; n_osm = n_ms = 0
out = open(dst, "w")
def put(ring, h):
    out.write(json.dumps({"type": "Feature", "properties": {"h": h}, "geometry": {"type": "Polygon", "coordinates": [[[round(a, 6), round(b, 6)] for a, b in ring]]}}, separators=(",", ":")) + "\n")
for line in open(src, encoding="utf8"):
    s = line.lstrip("\x1e").strip()
    if not s: continue
    f = json.loads(s); p = f.get("properties") or {}; g = f.get("geometry") or {}; b = p.get("building")
    if not b or b == "no": continue
    try: h = float(str(p.get("height", "")).split()[0])
    except Exception:
        try: h = float(p.get("building:levels")) * 3.1
        except Exception: h = 12.4 if b in TALL else 6.2 if b in MID else 3.4
    for poly in [g["coordinates"]] if g.get("type") == "Polygon" else g.get("coordinates", []) if g.get("type") == "MultiPolygon" else []:
        r = poly[0]
        if len(r) < 4: continue
        put(r, round(min(90, max(2.8, h)), 1)); n_osm += 1
        xs = [a for a, _ in r]; ys = [c for _, c in r]; box = (min(xs), min(ys), max(xs), max(ys))
        for i in range(int(box[0] / CELL), int(box[2] / CELL) + 1):
            for j in range(int(box[1] / CELL), int(box[3] / CELL) + 1): grid.setdefault((i, j), []).append(r)

def inside(x, y, r):
    c = False; j = len(r) - 1
    for i in range(len(r)):
        (xi, yi), (xj, yj) = r[i], r[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        j = i
    return c

want = set(); x = W
while x <= E + 0.2:
    y = S
    while y <= N + 0.2: want.add(qk(9, min(x, E), min(y, N))); y += 0.2
    x += 0.2
rows = [r for r in csv.DictReader(io.StringIO(get(LINKS).decode("utf-8-sig"))) if r["QuadKey"].zfill(9) in want]
print("Microsoft fayllari:", sorted({(r["Location"], r["QuadKey"]) for r in rows}), flush=True)
seen = set()
for r in rows:
    if r["Url"] in seen: continue
    seen.add(r["Url"])
    for line in gzip.decompress(get(r["Url"])).decode().splitlines():
        try: f = json.loads(line)
        except Exception: continue
        g = f["geometry"]
        if g["type"] != "Polygon": continue
        ring = g["coordinates"][0]; k = len(ring) - 1
        if k < 3: continue
        cx = sum(a for a, _ in ring[:k]) / k; cy = sum(b for _, b in ring[:k]) / k
        if not (W <= cx <= E and S <= cy <= N): continue
        if any(inside(cx, cy, q) for q in grid.get((int(cx / CELL), int(cy / CELL)), ())): continue
        h = (f.get("properties") or {}).get("height") or -1
        put(ring, round(min(60, max(2.8, h if h > 0 else 3.4)), 1)); n_ms += 1
out.close()
print(f"Binolar: OSM {n_osm}, Microsoft {n_ms}, jami {n_osm + n_ms}", flush=True)
if n_osm + n_ms < 60000: raise SystemExit("Binolar juda kam chiqdi, eski xarita qoladi")
json.dump({"osm": n_osm, "ms": n_ms}, open("/tmp/bino.json", "w"))
