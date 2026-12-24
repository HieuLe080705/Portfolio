"""Opens the built file by double-click path, plays the film, tests the no-3D fallback. usage: python tools/final_test.py OUTDIR (after npm run build, server on :4173)"""
import sys, time, pathlib
from playwright.sync_api import sync_playwright
o = sys.argv[1]; url = pathlib.Path('dist/index.html').resolve().as_uri()
go = "([s,k])=>{const e=document.querySelector(s);scrollTo({top:e.getBoundingClientRect().top+scrollY+k*(e.offsetHeight-innerHeight),behavior:'instant'})}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    g = b.new_page(viewport={'width': 1280, 'height': 720}); g.on('pageerror', lambda e: print('PAGEERROR', e)); g.on('console', lambda m: m.type == 'error' and print('console:', m.text[:160])); g.on('requestfailed', lambda r: print('failed', r.url[-60:]))
    g.goto(url + '?fast&seed=8'); g.wait_for_selector('html[data-ready]', timeout=30000); time.sleep(1); print('opens from disk')
    g.click('.hero [data-open=film]'); time.sleep(2.5); print('film', g.evaluate("(()=>{const v=document.querySelector('#film video');return [v.readyState,v.currentTime>0.5,v.duration]})()")); g.keyboard.press('Escape')
    g.evaluate(go, ['#market', .5]); time.sleep(1); g.screenshot(path=o + '/f_a.png')
    for w in (1024, 1100, 1241, 1280, 1366, 1440):
        g.set_viewport_size({'width': w, 'height': 720}); time.sleep(.2); print(w, 'rules to P&L gap', g.evaluate("Math.round(document.querySelector('#rules li:last-child b').getBoundingClientRect().right < document.querySelector('.pnl').getBoundingClientRect().left || document.querySelector('.bot').getBoundingClientRect().bottom <= document.querySelector('.pnl').getBoundingClientRect().top)") and 'ok')
    g.set_viewport_size({'width': 1280, 'height': 720}); g.evaluate(go, ['#contact', .95]); time.sleep(2); g.screenshot(path=o + '/f_b.png')
    print('dashes in page text', g.evaluate("(document.querySelector('main').innerText.match(/[\\u2013\\u2014]/g)||[]).length"))
    print('missing images', g.evaluate("Promise.all([...document.querySelectorAll('main img')].map(i=>{i.loading='eager';return i.decode().then(()=>0,()=>i.src)})).then(a=>a.filter(Boolean))"))
    b.close(); b = p.chromium.launch(args=['--disable-gpu', '--disable-3d-apis'])
    g = b.new_page(viewport={'width': 1280, 'height': 720}); g.on('pageerror', lambda e: print('no-3D PAGEERROR', e)); g.goto('http://localhost:4173/?fast&seed=8'); g.wait_for_selector('html[data-ready]', timeout=30000); time.sleep(.5); g.screenshot(path=o + '/f_c.png'); g.evaluate(go, ['#market', .5]); time.sleep(1); g.screenshot(path=o + '/f_d.png'); b.close()
from PIL import Image
c = Image.new('RGB', (1920, 1080))
for i, n in enumerate('abcd'): c.paste(Image.open(f'{o}/f_{n}.png').convert('RGB').resize((960, 540)), (i % 2 * 960, i // 2 * 540))
c.save(o + '/final.jpg', quality=88)
