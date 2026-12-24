"""Trades on the market floor and measures frame rate. usage: python tools/floor_test.py trade OUTDIR | fps (server on :4173)"""
import sys, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    def page(w=1440, h=810, **k):
        g = b.new_context(viewport={'width': w, 'height': h}, **k).new_page()
        g.on('pageerror', lambda e: print('PAGEERROR', e)); g.on('console', lambda m: m.type in ('error',) and print(m.text[:200]))
        g.goto('http://localhost:4173/?fast&seed=8'); g.wait_for_selector('html[data-ready]', timeout=40000); time.sleep(.5); return g
    go = "([s,k])=>{const e=document.querySelector(s);scrollTo({top:e.getBoundingClientRect().top+scrollY+k*(e.offsetHeight-innerHeight),behavior:'instant'})}"
    if sys.argv[1] == 'trade':
        g = page(); g.evaluate(go, ['#market', .4]); time.sleep(1)
        T = lambda s: g.locator(s).inner_text()
        last = T('#lasttag'); time.sleep(1.5); print('price moves', last, '->', T('#lasttag'))
        g.click('[data-trade="1"]'); print(T('#told')); time.sleep(.6); print('P&L', T('#youpnl')); g.click('[data-close-pos]'); print(T('#told')); g.click('[data-close-pos]'); print(T('#told'))
        for _ in range(6): g.click('[data-trade="-1"]')
        print(T('#told')); g.click('[data-shock]'); print(T('#told')); time.sleep(1.5); print('P&L after shock', T('#youpnl'))
        g.click('#play'); time.sleep(.2); a = T('#lasttag') + T('#bids'); time.sleep(.8); print('pause holds', a == T('#lasttag') + T('#bids'), T('#play'))
        r = page(reduced_motion='reduce'); r.evaluate(go, ['#market', .4]); time.sleep(.6); a = r.locator('#bids').inner_text(); time.sleep(.7)
        print('reduced motion starts still', a == r.locator('#bids').inner_text(), r.locator('#play').inner_text()); r.click('[data-trade="1"]'); print(r.locator('#told').inner_text())
        for w, h in ((1024, 768), (1280, 640), (1920, 1080), (390, 700)):
            q = page(w, h); q.evaluate(go, ['#market', .5]); time.sleep(.6); q.screenshot(path=f'{sys.argv[2]}/fl_{w}.png')
            print(w, h, q.evaluate("(()=>{const p=document.querySelector('#market .pin'),d=document.querySelector('.desk small').getBoundingClientRect(),s=document.querySelector('.say').getBoundingClientRect(),k=document.querySelector('.desk').getBoundingClientRect();return {overflowX:document.documentElement.scrollWidth-innerWidth,pinOverflow:p.scrollHeight-p.clientHeight,bottomGap:innerHeight-d.bottom|0,wallGap:k.top-s.bottom|0,sayTop:s.top|0}})()"))
    else:
        for name, w, h, k in (('desktop', 1440, 810, {}), ('phone size', 390, 844, {'device_scale_factor': 2})):
            g = page(w, h, **k)
            for s, at in (('.hero', .1), ('[data-s="4"]', .5), ('#market', .5)):
                g.evaluate(go, [s, at]); time.sleep(.6)
                ms = g.evaluate("()=>new Promise(r=>{const a=[];let l=performance.now();const f=n=>{a.push(n-l);l=n;a.length<180?requestAnimationFrame(f):r(a.slice(10).sort((x,y)=>x-y))};requestAnimationFrame(f)})")
                print(name, s, 'median %.1f ms' % ms[len(ms)//2], 'p95 %.1f ms' % ms[int(len(ms)*.95)])
    b.close()
