"""Rebuilds src/data/*.json and public/img from the source files.
usage: python tools/prepare_data.py "source files/index 4.html" "source files/kepler.gl.html"
Chart shapes (bot equity curve, gold history, Monte Carlo bars) are measured from
the chart images in Hieu's portfolio, because the underlying data was not supplied."""
import sys, re, json, base64, io, html, os
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT, IMG = ROOT + '/src/data', ROOT + '/public/img'
os.makedirs(OUT, exist_ok=True); os.makedirs(IMG, exist_ok=True)
dump = lambda n, o: open(f'{OUT}/{n}.json', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))

# ---- stores
L = open(sys.argv[2], encoding='utf-8').read().split('\n')
line = next(l for l in L if l.strip().startswith('const datasets = '))
D = {x['data']['id']: x['data'] for x in json.loads(line.strip()[17:].rstrip(';'))}
def rows(i):
    f = [q['name'] for q in D[i]['fields']]
    return [dict(zip(f, r)) for r in D[i]['allData']]
lc = rows('longchau')
dump('stores', {
    'lc': [[round(r['longitude'], 4), round(r['latitude'], 4), int(r['competitors_1km'] == 0), r['other_longchau_1km']] for r in lc],
    'rivals': [[round(r['longitude'], 4), round(r['latitude'], 4), k] for k, i in enumerate(('pharmacity', 'ankhang')) for r in rows(i)]})

# ---- portfolio html
s = open(sys.argv[1], encoding='utf-8', errors='replace').read()
img = lambda uri: Image.open(io.BytesIO(base64.b64decode(uri.split(',', 1)[1]))).convert('RGB')
def save(im, name, w, q=82):
    im = im.copy()
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{IMG}/{name}.webp', quality=q, method=6); return [im.width, im.height]
strip = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()
undash = lambda x: re.sub(r'\s*—\s*', ', ', x).replace('–', '-')

main = s[:s.index('<template id="template-')]
alls = {html.unescape(a): u for u, a in re.findall(r'<img[^>]*?src="(data:[^"]+)"[^>]*?alt="([^"]*)"', main)}
def pick(sub): return img(next(u for a, u in alls.items() if sub in a))
portrait = pick('Professional waist-up'); save(portrait, 'portrait', 1100)
for sub, n in (('seated together', 'team-stage'), ('university information-event', 'team-event'), ('Experience Day event guide', 'experience-day'), ('recruitment activity', 'recruitment')):
    try: print(n, save(pick(sub), n, 1500))
    except StopIteration: print('missing', n, [a[:90] for a in alls if 'Ambassador' in a])

projects = []
for tid, body in re.findall(r'<template id="template-([\w-]+)">(.*?)</template>', s, flags=re.S):
    p = {'id': tid, 'title': strip(re.search(r'<h2[^>]*>(.*?)</h2>', body, re.S).group(1)),
         'meta': strip(re.search(r'dialog-meta">(.*?)</p>', body, re.S).group(1)),
         'lead': undash(strip(re.search(r'lead-copy">(.*?)</p>', body, re.S).group(1))), 'sections': [], 'images': []}
    for sec in re.findall(r'<section class="dialog-section[^>]*>(.*?)</section>', body, re.S):
        p['sections'].append({'h': strip(re.search(r'<h3>(.*?)</h3>', sec, re.S).group(1)),
            'li': [undash(strip(x)) for x in re.findall(r'<li>(.*?)</li>', sec, re.S)],
            'p': [undash(strip(x)) for x in re.findall(r'<p>(.*?)</p>', sec, re.S)]})
    for k, fig in enumerate(re.findall(r'<figure>(.*?)</figure>', body, re.S)):
        u, a = re.search(r'src="(data:[^"]+)"', fig).group(1), re.search(r'<img[^>]*alt="([^"]*)"', fig).group(1)
        n = f'{tid}-{k+1}'; wh = save(img(u), n, 1200, 80)
        p['images'].append({'src': n, 'w': wh[0], 'h': wh[1], 'alt': html.unescape(a), 'cap': undash(strip(re.search(r'<figcaption>(.*?)</figcaption>', fig, re.S).group(1)))})
    projects.append(p); print(tid, '|', p['meta'][:120], '|', len(p['images']))
dump('projects', projects)

# ---- charts measured from images
im = pick('English performance chart'); px = im.load(); eq = []
for x in range(148, 1621, 4):
    ys = [y for y in range(165, 692) if px[x, y][1] > 130 and px[x, y][1] - px[x, y][0] > 70 and px[x, y][1] - px[x, y][2] > 30]
    if ys: eq.append(round((689 - sum(ys[:4]) / len(ys[:4])) / 520 * 213, 1))
    else: eq.append(eq[-1] if eq else 0)
g = next(im for im in (img(u) for u in re.findall(r'src="(data:image[^"]+)"', s[s.index('template-xau-usd-forecasting'):s.index('template-kale-beverages')])) if im.size == (879, 586))
px = g.load(); gold = []
for x in range(125, 645, 2):
    ys = [y for y in range(165, 425) if sum(px[x, y]) < 200]
    if ys: gold.append(round(1000 + (398 - sum(ys) / len(ys)) / (398 - 220) * 3000))
print('gold img', g.size, len(gold), gold[:3], gold[-3:], 'equity', len(eq), eq[:3], eq[-3:], max(eq))
hist = [6, 9, 22, 32, 68, 97, 132, 128, 186, 161, 136, 150, 107, 73, 47, 22, 6, 6, 2, 1, 1]
dump('charts', {'equity': eq, 'gold': gold, 'hist': hist})

# ---- portrait mosaic: luminance grid, exactly one cell per store
W, H = 43, 62
c = portrait; w, h = c.size
cw = int(w * .52); ch = int(cw * H / W); x0 = int(w * .532 - cw / 2); y0 = int(h * .03)
crop = c.crop((x0, y0, x0 + cw, y0 + ch)); crop.save(f'{IMG}/portrait-crop.webp', quality=88)
t = crop.resize((W, H), Image.LANCZOS)
dump('portrait', {'w': W, 'h': H, 'rgb': [list(t.getpixel((x, y))) for y in range(H) for x in range(W)]})
