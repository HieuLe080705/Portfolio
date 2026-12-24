"""Turns tools/i18n/<lang>.txt into src/data/projects.<lang>.json, checks it against the English file, and cuts the CJK fonts to the characters in use.
usage: python tools/build_i18n.py [folder with NotoSansKR.ttf, NotoSansSC.ttf, NotoSansJP.ttf]
Text format, same order as the English file:  ## id | title | meta    L: lead    H: heading    - bullet    P: paragraph    I: alt text || caption"""
import json, re, sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')
root = pathlib.Path(__file__).resolve().parent.parent; en = json.loads((root / 'src/data/projects.json').read_text('utf-8')); bad = 0
num = lambda s: sorted(set(re.findall(r'\d+\.\d+', s.replace(',', ''))))
flat = lambda p: ' '.join([p['title'], p['lead']] + [x for s in p['sections'] for x in s['li'] + s['p']])
for lang in ('vi', 'ko', 'zh', 'ja'):
    out = []
    for line in (root / f'tools/i18n/{lang}.txt').read_text('utf-8').splitlines():
        k, t = (line[:2], line[2:].strip()) if line else ('', '')
        if k == '##': i, title, meta = [x.strip() for x in t.split(' | ', 2)]; out.append(dict(id=i, title=title, meta=meta, lead='', sections=[], images=[]))
        elif k == 'L:': out[-1]['lead'] = t
        elif k == 'H:': out[-1]['sections'].append(dict(h=t, li=[], p=[]))
        elif k == '- ': out[-1]['sections'][-1]['li'].append(t)
        elif k == 'P:': out[-1]['sections'][-1]['p'].append(t)
        elif k == 'I:': a, c = [x.strip() for x in t.split('||')]; out[-1]['images'].append(dict(alt=a, cap=c))
        elif line.strip(): print(lang, 'unknown line', line[:60]); bad += 1
    shape = lambda ps: {p['id']: ([(len(s['li']), len(s['p'])) for s in p['sections']], len(p['images'])) for p in ps}
    a, b = shape(en), shape(out)
    for i in a:
        if a[i] != b.get(i): print(lang, i, 'shape', a[i], b.get(i)); bad += 1
    for p in en:
        q = next((x for x in out if x['id'] == p['id']), None)
        if q and (miss := [n for n in num(flat(p)) if n not in num(flat(q))]): print(lang, p['id'], 'numbers to check', miss)
    if re.search('[\u2013\u2014]', json.dumps(out, ensure_ascii=False)): print(lang, 'has a long dash'); bad += 1
    (root / f'src/data/projects.{lang}.json').write_text(json.dumps({p['id']: {k: v for k, v in p.items() if k != 'id'} for p in out}, ensure_ascii=False, separators=(',', ':')), 'utf-8')
print('text ok' if not bad else f'{bad} problems')
if len(sys.argv) > 1:
    from fontTools import subset
    (root / 'public/fonts').mkdir(exist_ok=True)
    for lang, name in (('ko', 'NotoSansKR'), ('zh', 'NotoSansSC'), ('ja', 'NotoSansJP')):
        chars = set((root / f'src/i18n/{lang}.js').read_text('utf-8') + (root / f'src/data/projects.{lang}.json').read_text('utf-8') + '월화수목금토요일星期一二三四五六日月火水木金曜한국어中文日本語') | {chr(c) for c in range(0x3000, 0x3030)} | set('！（），．：；？％、。「」～・ー')
        chars = {c for c in chars if ord(c) > 0x2E7F or c in '·°×÷≤≥→←↑↓'}
        o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'vert', 'liga', 'ccmp', 'locl']; o.name_IDs = [1, 2]; o.hinting = False; o.notdef_outline = True
        f = subset.load_font(str(pathlib.Path(sys.argv[1]) / f'{name}.ttf'), o); s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
        subset.save_font(f, str(root / f'public/fonts/noto-{lang}.woff2'), o); print(lang, len(chars), 'characters', (root / f'public/fonts/noto-{lang}.woff2').stat().st_size // 1024, 'KB')
sys.exit(bad > 0)
