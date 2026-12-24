"""Checks daylight sections, dialogs, keyboard, reduced motion. usage: python tools/ui.py OUTDIR (server on :4173)"""
import sys, time
from playwright.sync_api import sync_playwright
o = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    def page(w, h, **k):
        g = b.new_context(viewport={'width': w, 'height': h}, **k).new_page()
        g.on('pageerror', lambda e: print('PAGEERROR', e)); g.on('response', lambda r: r.status >= 400 and print(r.status, r.url))
        g.goto('http://localhost:4173/?fast'); g.wait_for_selector('html[data-ready]', timeout=40000); time.sleep(.6); return g
    to = "([s,d])=>{const e=document.querySelector(s);scrollTo({top:e.getBoundingClientRect().top+scrollY+d,behavior:'instant'})}"
    g = page(1440, 810); n = 0
    def shot(name): g.screenshot(path=f'{o}/ui_{name}.png')
    for name, s, d in (('a', '.reel', 0), ('b', '.reel', 1100), ('c', '.reel', 2500), ('d', '.reel', 3900), ('e', '.more', 0), ('f', '.people', 120), ('g', '.principles', 60)):
        base = g.evaluate("document.querySelector('.reel').parentElement.getBoundingClientRect().top+scrollY") if s == '.reel' else None
        if base is not None: g.evaluate("y=>scrollTo({top:y,behavior:'instant'})", base + d)
        else: g.evaluate(to, [s, d])
        time.sleep(1.4); shot(name)
    g.locator('#principles summary').nth(1).click(); time.sleep(.7); shot('g')
    g.locator('.bar [data-open=sheet]').click(); time.sleep(.8); shot('h'); g.keyboard.press('Escape'); time.sleep(.2)
    print('focus returns', g.evaluate("document.activeElement.dataset.open"))
    g.locator('#rows button').first.scroll_into_view_if_needed(); g.locator('#rows button').first.click(); time.sleep(1.2); shot('i')
    print('dialog', g.evaluate("document.querySelector('#project').open")); g.keyboard.press('Escape')
    r = page(1440, 810, reduced_motion='reduce'); r.evaluate(to, ['[data-s="4"]', 200]); time.sleep(.8); r.screenshot(path=f'{o}/ui_j.png')
    m = page(390, 844, is_mobile=True, has_touch=True)
    for name, s, d in (('k', '.panel', -80), ('l', '#rows', -60), ('m', '.role', -300)): m.evaluate(to, [s, d]); time.sleep(1); m.screenshot(path=f'{o}/ui_{name}.png')
    m.evaluate("document.querySelector('.bar [data-open=sheet]').click()"); time.sleep(.7); m.screenshot(path=f'{o}/ui_n.png')
    print('mobile overflow', m.evaluate('document.documentElement.scrollWidth-innerWidth')); b.close()
from PIL import Image
c = Image.new('RGB', (1920, 2700 ))
for i, n in enumerate('abcdefghij'): c.paste(Image.open(f'{o}/ui_{n}.png').convert('RGB').resize((960, 540)), (i % 2 * 960, i // 2 * 540))
c.save(f'{o}/ui.jpg', quality=88)
c = Image.new('RGB', (1560, 844))
for i, n in enumerate('klmn'): c.paste(Image.open(f'{o}/ui_{n}.png').convert('RGB').resize((390, 844)), (i * 390, 0))
c.save(f'{o}/uim.jpg', quality=88)
