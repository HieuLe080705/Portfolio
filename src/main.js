import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createWorld, GROUND, LABELS, BOT_W, marketY } from './world.js';
import { createFloor } from './floor.js';
import photo from './assets/portrait-crop.webp?inline'; // embedded, so it also loads when the page is opened from disk
import projects from './data/projects.json';
import { FEATURED, MORE, PRINCIPLES } from './content.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (still) root.classList.add('still');
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const clean = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- content
$('.track').insertAdjacentHTML('beforeend', FEATURED.map((p) => {
  const d = byId[p.id];
  return `<button class="panel ${p.cls || ''}" data-project="${p.id}" style="--pw:${p.w}px"><span><strong>${p.fig}</strong><span>${p.note}</span></span><span class="shot"><video muted loop playsinline preload="none" width="1200" height="750" poster="./loop/${p.id}.webp" src="./loop/${p.id}.mp4" role="img" aria-label="${p.see}"></video></span><footer><h3>${clean(d.title)}</h3><span>${p.mark}</span></footer></button>`;
}).join(''));
$('#rows').innerHTML = MORE.map((p) => p.flat
  ? `<li><div class="flat"><b>${p.title}</b><div><p>${p.text}</p><small>${p.mark}</small></div></div></li>`
  : `<li><button data-project="${p.id}"><b>${clean(byId[p.id].title)}</b><div><p>${p.text}</p><small>${p.mark}</small></div></button></li>`).join('');
$('#principles').innerHTML = PRINCIPLES.map(([a, b]) => `<details name="p"><summary>${a}</summary><p>${b}</p></details>`).join('');
$$('.role li').forEach((li, i) => li.style.setProperty('--i', i));
$$('.people figure img').forEach((im) => { const c = document.createElement('div'); c.className = 'crop'; im.replaceWith(c); c.append(im); });

// ---------- smooth scroll
let lenis = null;
if (!still) {
  lenis = new Lenis({ lerp: 0.095, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

// ---------- dialogs. Projects morph from their panel with the View Transitions API.
const morph = (from, to, fn) => {
  if (still || !document.startViewTransition || !from) return fn();
  from.style.viewTransitionName = 'case';
  const vt = document.startViewTransition(() => { from.style.viewTransitionName = ''; fn(); to.style.viewTransitionName = 'case'; });
  vt.finished.finally(() => { to.style.viewTransitionName = ''; });
};
let opener = null;
const open = (d) => { d.showModal(); d.scrollTop = 0; lenis?.stop(); };
const shut = (d) => { d.close(); };
$$('dialog:not(.gate)').forEach((d) => {
  d.setAttribute('data-lenis-prevent', '');
  d.addEventListener('close', () => { $('video', d)?.pause(); lenis?.start(); opener?.focus({ preventScroll: true }); opener = null; });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) shut(d); });
});
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'), p = e.target.closest('[data-project]');
  if (o) { opener = o; const d = $('#' + o.dataset.open), v = $('video', d); if (v && !v.src) v.src = filmSrc(); open(d); v?.play().catch(() => {}); }
  if (p) {
    opener = p; const d = byId[p.dataset.project];
    $('#pj').innerHTML = `<h2 id="pj-h">${clean(d.title)}</h2><p class="meta">${clean(d.meta.replace(/\s*[|·]\s*/g, ', ').replace(/\s*—\s*/g, ', '))}</p><div class="body"><div><p class="lead">${clean(d.lead)}</p>${d.sections.map((s) => `<h3>${clean(s.h)}</h3>${s.li.length ? `<ul>${s.li.map((x) => `<li>${clean(x)}</li>`).join('')}</ul>` : ''}${s.p.map((x) => `<p>${clean(x)}</p>`).join('')}`).join('')}</div><div>${d.images.map((m) => `<figure><img src="./img/${m.src}.webp" width="${m.w}" height="${m.h}" loading="lazy" alt="${clean(m.alt).replace(/"/g, '&quot;')}"><figcaption>${clean(m.cap)}</figcaption></figure>`).join('')}</div></div>`;
    morph(p, $('#project'), () => open($('#project')));
  }
});

// ---------- the opening film: once per visit, can be skipped, and ends on the same 3D nameplate the page opens with
const filmSrc = () => (innerWidth / innerHeight < 0.8 ? './film-tall.mp4' : './film.mp4');
let gated = root.classList.contains('gated');
const entered = new Promise((go) => {
  if (!gated) return go(null);
  const gate = $('#gate'), v = $('video', gate), snd = $('#g-sound'), line = $('#g-line'); let left = false;
  const fit = () => { const a = innerWidth / innerHeight; v.style.objectFit = (a > 1.6 && a < 2.1) || (a > 0.52 && a < 0.62) ? 'cover' : 'contain'; };
  const label = () => { snd.textContent = v.muted || v.paused ? 'Play with sound' : 'Mute'; };
  const leave = (whole) => {
    if (left) return; left = true; gated = false;
    try { sessionStorage.setItem('film', '1'); } catch { /* private mode: it plays again next time */ }
    root.classList.remove('gated'); lenis?.start(); go(whole);
    gsap.to(v, { volume: 0, duration: 0.4 });
    gsap.to(gate, { opacity: 0, duration: whole ? 0.9 : 0.5, ease: 'power1.inOut', onComplete: () => { gate.close(); v.pause(); } });
  };
  gate.showModal(); gate.focus(); lenis?.stop(); fit(); addEventListener('resize', fit); v.src = filmSrc();
  // browsers only allow sound after a click, so the film starts silent when it has to and offers the sound
  v.play().catch(() => { v.muted = true; return v.play(); }).catch(() => {}).then(label);
  snd.addEventListener('click', () => { if (v.muted || v.paused) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); } else v.muted = true; label(); });
  $('#g-skip').addEventListener('click', () => leave(false)); gate.addEventListener('cancel', (e) => { e.preventDefault(); leave(false); });
  v.addEventListener('ended', () => leave(true)); v.addEventListener('error', () => leave(false));
  v.addEventListener('timeupdate', () => { line.style.transform = `scaleX(${v.currentTime / (v.duration || 20)})`; });
  setTimeout(() => { if (!v.currentTime && !v.paused) leave(false); }, 9000); // a line too slow for film still gets the page
});

// ---------- project videos play only while they are on screen, and one button stops them all
{
  const all = $$('.panel video'), btn = $('#loops'), seen = new Map(); let on = !still;
  const sync = () => all.forEach((v) => { if (on && seen.get(v)) v.play().catch(() => {}); else v.pause(); });
  const io = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting)); sync(); }, { threshold: 0.25 }); all.forEach((v) => io.observe(v));
  const name = () => { btn.textContent = on ? 'Pause videos' : 'Play videos'; }; name(); btn.addEventListener('click', () => { on = !on; name(); sync(); });
}

// ---------- scroll drives one number (f) plus the progress inside each scene
const scenes = $$('[data-s]'), trans = Array(9).fill(0), hold = Array(9).fill(0);
scenes.forEach((el) => {
  const i = +el.dataset.s;
  if (i) ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'top top', onUpdate: (s) => { trans[i] = s.progress; }, onRefresh: (s) => { trans[i] = s.progress; } });
  ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { hold[i] = s.progress; }, onRefresh: (s) => { hold[i] = s.progress; } });
});
// the trading floor: enter = tiles leave the backtest and become the order book, hold = camera drift
const floor = createFloor($('#market'), still, seedOf()), fl = { in: 0, hold: 0, q: 0, qh: 0 };
function seedOf() { return +new URLSearchParams(location.search).get('seed') || Math.floor(Math.random() * 1e9); }
for (const [k, start, end] of [['q', 'top 85%', 'top top'], ['qh', 'top top', 'bottom bottom']]) ScrollTrigger.create({ trigger: '#quantum', start, end, onUpdate: (s) => { fl[k] = s.progress; }, onRefresh: (s) => { fl[k] = s.progress; } });
ScrollTrigger.create({ trigger: '#market', start: 'top 75%', end: 'top top', onUpdate: (s) => { fl.in = s.progress; }, onRefresh: (s) => { fl.in = s.progress; } });
ScrollTrigger.create({ trigger: '#market', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { fl.hold = s.progress; }, onRefresh: (s) => { fl.hold = s.progress; } });
const time = $('#time'), bar = $('#daybar');
const tick = (s) => { const m = 540 + Math.round(s.progress * 345); time.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; bar.style.transform = `scaleX(${s.progress})`; };
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: tick, onRefresh: tick });

if (!still) {
  // headlines rise word by word, once
  $$('.scene:not(.hero) h2, .lab h2, .say h2, .intro h2, .more h3, .role h2').forEach((h) => {
    const label = h.textContent; h.setAttribute('aria-label', label);
    h.innerHTML = label.split(' ').map((w) => `<span class="w" aria-hidden="true"><span>${clean(w)}</span></span>`).join(' ');
    const sc = h.closest('.scene, .lab');
    gsap.from($$('.w > span', h), { yPercent: 115, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: sc || h, start: sc ? 'top 45%' : 'top 85%' } });
    if (sc) gsap.from($$('p, dl > div, small, .acts, .links', sc), { y: 28, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: sc, start: 'top 30%' } });
  });
  gsap.matchMedia().add('(min-width: 768px) and (min-aspect-ratio: 19/20)', () => {
    const tr = $('.track'), dist = () => tr.scrollWidth - innerWidth;
    const pan = gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.reel', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true, refreshPriority: 1 } });
    // keyboard users: bring a focused panel into view
    const onFocus = (e) => { const st = pan.scrollTrigger, x = e.target.offsetLeft - 80; if (e.target.matches(':focus-visible')) lenis.scrollTo(st.start + Math.min(x, dist()), { immediate: true }); };
    $$('.panel').forEach((p) => { p.addEventListener('focus', onFocus); });
    return () => $$('.panel').forEach((p) => p.removeEventListener('focus', onFocus));
  });
  $$('.people figure img').forEach((im) => gsap.fromTo(im, { scale: 1.16, yPercent: -3 }, { scale: 1.02, yPercent: 2, ease: 'none', scrollTrigger: { trigger: im, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

// results count up to their value the first time they are seen
if (!still) {
  const io = new IntersectionObserver((es) => es.forEach(({ isIntersecting, target: el }) => {
    if (!isIntersecting) return; io.unobserve(el);
    const txt = el.textContent, m = txt.match(/\d[\d,]*\.?\d*/); if (!m) return;
    const end = +m[0].replace(/,/g, ''), dec = (m[0].split('.')[1] || '').length, o = { v: 0 }; el.style.minWidth = `${Math.ceil(el.offsetWidth)}px`;
    gsap.to(o, { v: end, duration: 1.3, ease: 'expo.out', onUpdate: () => { el.textContent = txt.replace(m[0], o.v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })); }, onComplete: () => { el.textContent = txt; } });
  }), { threshold: 0.6 });
  $$('.copy dd, .panel strong').forEach((el) => io.observe(el));
}

// ---------- render loop
const lab = $('#labels'), tags = LABELS.map((l) => { const d = document.createElement('div'); d.className = `${l.left ? 'l' : ''} ${l.plain ? 'pl' : ''}`; d.innerHTML = `<b>${l.a}</b><span>${l.b}</span>`; lab.append(d); return d; });
const nums = $$('.numerals b').map((el) => ({ el, n: +el.dataset.n }));
const hex = GROUND.map((h) => gsap.utils.splitColor(h));
const intro = { v: still ? 1 : 0 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });

(async () => {
  let world;
  const q = new URLSearchParams(location.search);
  try { world = await createWorld($('#world'), { dpr: Math.min(devicePixelRatio, innerWidth < 768 ? 1.75 : 2), photo }); }
  catch (err) { console.warn('WebGL unavailable, showing the text version.', err); root.classList.add('nogl'); $('.hero .pin').insertAdjacentHTML('afterbegin', '<img class="fallback" src="./img/hero-still.webp" width="1800" height="400" alt="">'); }
  const size = () => world?.resize(innerWidth, innerHeight);
  size(); addEventListener('resize', size);
  await document.fonts.ready; ScrollTrigger.refresh();
  let warm = 0;
  entered.then((whole) => {
    if (still) return;
    if (whole) { intro.v = 1; if (scrollY < 80) gsap.from('.hero h1, .hero p, .hero .acts, .bar', { opacity: 0, y: 24, duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: 0.35 }); return; }
    gsap.to(intro, { v: 1, duration: q.has('fast') ? 0.01 : 2.6, ease: 'power2.inOut', delay: q.has('fast') ? 0 : 0.25 });
    if (scrollY < 80 && !q.has('fast')) gsap.from('.hero h1, .hero p, .hero .acts, .bar', { opacity: 0, y: 24, duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: 1.7 });
  });
  let prev = '';
  let before = 0, wasLive = -1;
  gsap.ticker.add((t) => {
    const dt = t - before; before = t;
    if (document.hidden || (gated && warm++ > 2)) return; // behind the film the world draws a few frames to warm up, then rests
    let f = trans.reduce((a, b) => a + b, 0);
    if (still) f = Math.round(f);
    const st = f > 0.001 ? f : intro.v - 1;
    const g = Math.max(0, f), a = Math.min(7, Math.floor(g)), k = g - a;
    const mixc = hex[a].map((v, i) => Math.round(v + (hex[a + 1][i] - v) * Math.min(1, Math.max(0, k * 1.6 - 0.3))));
    const c = `rgb(${mixc.join()})`;
    if (c !== prev) { prev = c; root.style.setProperty('--ground', c); const light = mixc[1] > 130; root.style.setProperty('--dusk', light ? '0%' : '26%'); root.style.setProperty('--barc', light ? '#0d2b26' : '#eef4e9'); }
    const live = still ? Math.round(fl.in) : fl.in, qk = still ? Math.round(fl.q) : fl.q, onFloor = (live > 0 || qk > 0) && f < 6;
    if (onFloor) floor.tick(dt);
    if (live + qk !== wasLive) { wasLive = live + qk; root.style.setProperty('--live', live); root.style.setProperty('--q', qk); }
    nums.forEach(({ el, n }) => {
      const o = (n === 5 ? 1 - Math.min(1, qk * 2) : 1) * Math.min(1, Math.max(0, 1 - Math.abs(f - n) * 1.9)); el.style.opacity = o; el.style.visibility = o ? 'visible' : 'hidden';
      if (o) el.style.setProperty('--w', `${62 + (still ? 30 : (f < n ? o * 14 : 14 + hold[n] * 34))}%`);
    });
    if (!world) return;
    const asleep = f > 6.995 && f < 7.005; $('#world').style.visibility = asleep ? 'hidden' : 'visible';
    if (asleep) return;
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    world.render({ f: st, hold: still ? hold.map((h, i) => (i === 8 ? 1 : 0.8)) : hold, t, px: still ? 0 : ptr.x + Math.sin(t * 0.31) * 0.22, py: still ? 0 : ptr.y + Math.sin(t * 0.23) * 0.16, idle: !still, market: onFloor ? floor.market : null, live: onFloor ? live : 0, quantum: onFloor ? floor.quantum : null, q: onFloor ? qk : 0, qHold: still ? 0.8 : fl.qh, liveHold: still ? 0.6 : fl.hold });
    if (onFloor) { const m = floor.market; floor.tag(world.project(BOT_W / 2 + 0.12, marketY(m.view, m.last, m.alpha), 0.42), live > 0.9 && f < 5.15); }
    LABELS.forEach((l, i) => {
      const h = still ? 0.8 : l.q ? fl.qh : hold[l.s], o = Math.min(1, Math.max(0, 1 - Math.abs(f - l.s) * 6)) * (l.q ? Math.max(0, qk * 5 - 4) * (1 - Math.min(1, live * 5)) : l.s === 5 ? 1 - Math.min(1, qk * 4) : 1) * (l.from ? Math.min(1, Math.max(0, (h - l.from) * 8)) : 1) * (l.to ? Math.min(1, Math.max(0, (l.to - h) * 8)) : 1);
      const d = tags[i]; d.style.opacity = o; if (!o) return;
      let [x, y] = world.project(...(world.compact && l.c || l.p)); const wd = d.offsetWidth; x = l.left ? Math.max(wd + 10, x) : Math.min(innerWidth - wd - 10, x); y = Math.max(118, y); d.style.transform = l.left ? `translate(${x}px, ${y}px) translate(-100%, -100%)` : `translate(${x}px, ${y}px) translateY(-100%)`;
    });
  });
  root.dataset.ready = '1';
})();
