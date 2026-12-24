"""Tests the opening film gate and the project videos. usage: python tools/gate_test.py OUTDIR (after npm run build, server on :4173)"""
import sys, time, pathlib
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
o = sys.argv[1]; WEB = 'http://localhost:4173/'; DISK = pathlib.Path('dist/index.html').resolve().as_uri()
V = "(()=>{const v=document.querySelector('#gate video');return {src:v.currentSrc.split('/').pop(),t:+v.currentTime.toFixed(1),muted:v.muted,paused:v.paused,fit:v.style.objectFit,open:document.querySelector('#gate').open,hint:!document.querySelector('#g-hint').hidden,gated:document.documentElement.classList.contains('gated')}})()"


def page(p, w, h, **k):
    b = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    g = b.new_context(viewport={'width': w, 'height': h}, **k).new_page()
    g.on('pageerror', lambda e: print('PAGEERROR', e)); g.on('console', lambda m: m.type == 'error' and print('console:', m.text[:160])); g.on('response', lambda r: r.status >= 400 and print(r.status, r.url))
    return b, g


def desktop(p, log):
    b, g = page(p, 1440, 810); g.goto(WEB); g.wait_for_selector('html[data-ready]', timeout=30000); time.sleep(1.5); log('starts', g.evaluate(V)); g.screenshot(path=o + '/g_a.png')
    log('page hidden behind', g.evaluate("getComputedStyle(document.querySelector('main')).visibility"))
    g.click('#gate video'); time.sleep(1); log('after a click anywhere (muted should be False)', g.evaluate(V))
    g.evaluate("document.querySelector('#gate video').currentTime=19.0"); time.sleep(.85); g.screenshot(path=o + '/g_b.png'); time.sleep(.5); g.screenshot(path=o + '/g_c.png'); time.sleep(2.2); g.screenshot(path=o + '/g_d.png')
    log('after the film', g.evaluate(V), 'scrolls', g.evaluate("(scrollTo(0,300),scrollY)")); g.reload(); g.wait_for_selector('html[data-ready]', timeout=30000); log('second load shows the film again (should be True):', g.evaluate("document.querySelector('#gate').open")); g.click('#g-skip'); time.sleep(3)
    g.click('.hero [data-open=film]'); time.sleep(1.5); log('dialog film', g.evaluate("(()=>{const v=document.querySelector('#film video');return [v.currentSrc.split('/').pop(),v.currentTime>.4,v.muted,v.duration]})()")); g.keyboard.press('Escape')
    g.evaluate("(()=>{const e=document.querySelector('.reel').parentElement;scrollTo({top:e.getBoundingClientRect().top+scrollY+700,behavior:'instant'})})()"); time.sleep(2.5)
    pv = "[...document.querySelectorAll('.panel video')].map(v=>v.paused?0:1).join('')"; log('project videos playing on screen', g.evaluate(pv)); g.screenshot(path=o + '/g_e.png')
    g.evaluate("document.querySelector('#loops').click()"); time.sleep(.3); log('after Pause videos', g.evaluate(pv), g.evaluate("document.querySelector('#loops').textContent")); b.close()


def others(p, log):
    b, g = page(p, 390, 844, is_mobile=True, has_touch=True, device_scale_factor=2); g.goto(WEB); g.wait_for_selector('html[data-ready]', timeout=30000); time.sleep(4.2); log('phone', g.evaluate(V)); g.screenshot(path=o + '/g_f.png')
    g.click('#g-skip'); time.sleep(3.5); log('phone after skip', g.evaluate(V)['open']); g.screenshot(path=o + '/g_g.png'); b.close()
    b, g = page(p, 1440, 810, reduced_motion='reduce'); g.goto(WEB); g.wait_for_selector('html[data-ready]', timeout=30000); log('reduced motion: film open', g.evaluate("document.querySelector('#gate').open"), 'button', g.evaluate("document.querySelector('#loops').textContent")); b.close()
    b, g = page(p, 1280, 720); g.goto(DISK); g.wait_for_selector('html[data-ready]', timeout=30000); time.sleep(1.2); log('from disk', g.evaluate(V)); g.keyboard.press('Escape'); time.sleep(.9); log('Escape leaves', not g.evaluate(V)['open'])
    log('posters missing', g.evaluate("Promise.all([...document.querySelectorAll('.panel video')].map(v=>new Promise(r=>{const i=new Image();i.onload=()=>r(0);i.onerror=()=>r(v.poster);i.src=v.poster}))).then(a=>a.filter(Boolean))")); b.close()


def run(f):
    out = []
    with sync_playwright() as p:
        try: f(p, lambda *a: out.append(' '.join(map(str, a))))
        except Exception as e: out.append(f'FAILED {f.__name__}: {e}')
    return out


with ThreadPoolExecutor(2) as x:
    for r in x.map(run, (desktop, others)): print('\n'.join(r))
from PIL import Image
c = Image.new('RGB', (1920, 1620 + 0))
for i, n in enumerate('abcde'): c.paste(Image.open(f'{o}/g_{n}.png').convert('RGB').resize((960, 540)), (i % 2 * 960, i // 2 * 540))
for i, n in enumerate('fg'): c.paste(Image.open(f'{o}/g_{n}.png').convert('RGB').resize((249, 540)), (1100 + i * 300, 1080))
c.save(o + '/gate.jpg', quality=88)
