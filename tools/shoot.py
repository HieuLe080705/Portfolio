"""Screenshots of every scene. usage: python tools/shoot.py OUTDIR [desktop|mobile] [scene:hold ...]"""
import sys, time
from playwright.sync_api import sync_playwright
out, kind = sys.argv[1], sys.argv[2]
stops = [s.split(':') for s in sys.argv[3:]] or [[str(i), '0.6'] for i in range(9)]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    v = {'width': 1440, 'height': 810} if kind == 'desktop' else {'width': 390, 'height': 844}
    pg = b.new_page(viewport=v, device_scale_factor=1)
    pg.on('console', lambda m: print(m.type, m.text[:300]) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: print('PAGEERROR', e))
    pg.goto('http://localhost:4173/?fast&seed=8'); pg.wait_for_selector('html[data-ready]', timeout=40000); time.sleep(.8)
    for s, h in stops:
        pg.evaluate("""([s,h])=>{const e=document.querySelector(s=='m'?'#market':s=='q'?'#quantum':`[data-s="${s}"]`),r=e.getBoundingClientRect(),t=r.top+scrollY;
          const y=+h<0? t+ +h*innerHeight : t+ +h*(e.offsetHeight-innerHeight); scrollTo({top:y,behavior:'instant'})}""", [s, h])
        time.sleep(1.1); pg.screenshot(path=f'{out}/{kind}_{s}_{h}.png')
    print('overflow', pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
    b.close()
