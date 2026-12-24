"""Builds the map assets from public data (terrain tiles, NASA night lights, geoBoundaries, OpenStreetMap).
usage: python tools/prepare_geo.py RAW_FOLDER      writes src/assets/geo-*.{webp,png} and src/data/geo.json"""
import sys, json, math, pathlib, numpy as np, cv2
from shapely.geometry import shape, LineString, Polygon, MultiPolygon, box, Point
from shapely.ops import polygonize, unary_union, linemerge
raw = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).parent.parent
LON0, LON1, LAT0, LAT1 = 101.4, 117.4, 6.4, 24.0     # the map window, shared with src/geo.js
W, H = 1440, 1584                                      # 90 px per degree
lon = LON0 + (np.arange(W) + .5) / W * (LON1 - LON0); lat = LAT1 - (np.arange(H) + .5) / H * (LAT1 - LAT0)
# terrain: web-mercator tiles -> plain lon/lat
f = next(raw.glob('dem_*.png')); _, x0, y0 = f.stem.split('_'); x0, y0 = int(x0), int(y0)
im = cv2.imread(str(f))[:, :, ::-1].astype(np.float32); dem = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
n = 128 * 256
mx = (lon + 180) / 360 * n - x0 * 256; my = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - y0 * 256
MX, MY = np.meshgrid(mx.astype(np.float32), my.astype(np.float32)); h = cv2.remap(dem, MX, MY, cv2.INTER_LINEAR)
night = cv2.imread(str(raw / 'night.png')).astype(np.float32)
s = night.shape[0]; NX, NY = np.meshgrid(((lon - 101) / 17 * s).astype(np.float32), ((24 - lat) / 17 * s).astype(np.float32))
li = cv2.remap(night, NX, NY, cv2.INTER_AREA); li = np.clip((li[..., 1] - 42) / 200, 0, 1)
# country outline
g = json.load(open(raw / 'vn.geojson', encoding='utf-8')); vn = unary_union([shape(x['geometry']).buffer(0) for x in g['features']])
def ras(geom):
    m = np.zeros((H * 2, W * 2), np.uint8)
    for p in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        q = lambda c: np.round(np.c_[(np.array(c)[:, 0] - LON0) / (LON1 - LON0) * W * 2, (LAT1 - np.array(c)[:, 1]) / (LAT1 - LAT0) * H * 2]).astype(np.int32)
        cv2.fillPoly(m, [q(p.exterior.coords)], 255)
    return m
m = ras(vn); m = m & (cv2.resize((h > -3).astype(np.uint8) * 255, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR))
def sdf(a): return cv2.distanceTransform((a > 127).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((a <= 127).astype(np.uint8), cv2.DIST_L2, 5)
sd = np.clip(sdf(m) / 64 * .5 + .5, 0, 1)             # +-64 half pixels
land = np.clip(sdf(cv2.resize((h > 0).astype(np.uint8) * 255, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR)) / 64 * .5 + .5, 0, 1)
# relief, lit from the north west at two scales so ridges and massifs both read
def shade(z, ex):
    gy, gx = np.gradient(z / 1237.0 * ex); nz = 1 / np.sqrt(gx * gx + gy * gy + 1); a = math.radians(315); e = math.radians(42)
    return np.clip((-gx * math.sin(a) * -1 * -1 + gy * math.cos(a)) * nz * math.cos(e) + nz * math.sin(e), 0, 1)
z = np.where(h > 0, h, h * .25); rel = .62 * shade(z, 3.2) + .38 * shade(cv2.GaussianBlur(z, (0, 0), 5), 7)
relief = np.clip((rel - .2) / .75, 0, 1)
A = root / 'src/assets'; A.mkdir(exist_ok=True)
cv2.imwrite(str(A / 'geo-relief.webp'), (np.hstack([relief, np.sqrt(li)]) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 74])
w2, h2 = 480, 528; sm = lambda a: cv2.resize(a.astype(np.float32), (w2, h2), interpolation=cv2.INTER_AREA)
hh = np.sqrt(np.clip(cv2.GaussianBlur(h, (0, 0), 1.6), 0, 3000) / 3000)
cv2.imwrite(str(A / 'geo-shape.png'), (np.dstack([sm(land), sm(sd), sm(hh)]) * 255).round().astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])  # b land, g country, r height
stores = json.load(open(root / 'src/data/stores.json'))
small = sm(hh)
def alt(lo, la): return float(small[min(h2 - 1, max(0, int((LAT1 - la) / (LAT1 - LAT0) * h2))), min(w2 - 1, max(0, int((lo - LON0) / (LON1 - LON0) * w2)))])
# Hanoi: roads and water, coordinates in 1e-5 degree steps from the city centre
C = (105.835, 21.018); Q = lambda c: [v for p in c for v in (round((p[0] - C[0]) * 1e5), round((p[1] - C[1]) * 1e5))]
R = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3}; by = [[], [], [], []]
for e in json.load(open(raw / 'roads.json', encoding='utf-8'))['elements']: by[R[e['tags']['highway']]].append(LineString([(p['lon'], p['lat']) for p in e['geometry']]))
roads = []
for k, ls in enumerate(by):
    mg = linemerge(unary_union(ls)); parts = list(mg.geoms) if hasattr(mg, 'geoms') else [mg]
    keep = [p.simplify(.00012 if k < 3 else .0002) for p in parts if p.length > (.0015 if k < 3 else .003)]
    roads.append([Q(p.coords) for p in keep])
wat = []
for e in json.load(open(raw / 'water.json', encoding='utf-8'))['elements']:
    if e['type'] == 'way': c = [(p['lon'], p['lat']) for p in e['geometry']]; ps = [Polygon(c).buffer(0)] if len(c) > 3 and c[0] == c[-1] else []
    else:
        o = [LineString([(p['lon'], p['lat']) for p in m['geometry']]) for m in e['members'] if m.get('role') != 'inner' and 'geometry' in m]; i = [LineString([(p['lon'], p['lat']) for p in m['geometry']]) for m in e['members'] if m.get('role') == 'inner' and 'geometry' in m]
        ps = [unary_union(list(polygonize(unary_union(o)))).difference(unary_union(list(polygonize(unary_union(i)))) if i else Polygon())] if o else []
    wat += [p for p in ps if not p.is_empty and p.area > 4e-6]
w = unary_union(wat).intersection(box(105.55, 20.8, 106.12, 21.24)).simplify(.00018); w = [p for p in (w.geoms if hasattr(w, 'geoms') else [w]) if p.area > 5e-6]
water = [[Q(p.exterior.coords)] + [Q(r.coords) for r in p.interiors if Polygon(r).area > 3e-6] for p in w]
out = {'alt': [round(alt(a, b), 3) for a, b, *_ in stores['lc']], 'roads': roads, 'water': water}
(root / 'src/data/geo.json').write_text(json.dumps(out, separators=(',', ':')))
inside = sum(vn.buffer(.03).contains(Point(a, b)) for a, b, *_ in stores['lc'])
print('stores inside outline', inside, '/', len(stores['lc'])); print('roads', [len(r) for r in roads], [sum(len(x) for x in r) // 2 for r in roads], 'water', len(water)); print('bounds', vn.bounds, 'max height', h.max())
prev = np.hstack([relief, np.sqrt(li), cv2.resize(sm(sd), (W, H))]); cv2.imwrite(str(raw / 'prev.jpg'), cv2.resize((prev * 255).astype(np.uint8), None, fx=.42, fy=.42))
