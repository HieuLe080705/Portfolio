import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createWorld, GROUNDS, LABELS, BOT_W, marketY } from './world.js';
import { createFloor } from './floor.js';
import { createReplay } from './replay.js';
import { LANGS, lang, t, onLang, setLang, applyLang } from './i18n/index.js';
import { icons } from './icons.js';
import { createForm } from './form.js';
import photo from './assets/portrait-crop.webp?inline'; // embedded, so it also loads when the page is opened from disk
import projects from './data/projects.json';
import { FEATURED, MORE, PRINCIPLES, DESKS } from './content.js';

gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const query = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const phone = matchMedia('(max-width: 767px), (max-aspect-ratio: 19/20)'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
if (still) root.classList.add('still');
history.scrollRestoration = 'manual'; scrollTo(0, 0);
const clean = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
// a project in the current language; pictures and their sizes always come from the English file
const cat = (desk) => `<small class="cat" data-t="d.n${desk}">${DESKS[desk - 1]}</small>`;
const project = (id) => { const e = byId[id], l = lang.projects?.[id]; return l ? { ...e, ...l, images: e.images.map((m, i) => ({ ...m, ...l.images[i] })) } : e; };
icons();

// ---------- cards: built once, their words are filled in per language
$('.track').insertAdjacentHTML('beforeend', FEATURED.map((p) => `<button class="panel" data-project="${p.id}" style="--pw:${p.w}px"><span class="shot"><video muted loop playsinline preload="none" width="1200" height="750" poster="./loop/${p.id}.webp" src="./loop/${p.id}.mp4" role="img"></video></span><span class="fact"><strong>${p.fig}</strong><span class="note"></span></span><footer><span class="name3">${cat(p.desk)}<h3></h3></span><span class="mk"></span></footer></button>`).join(''));
$('#rows').innerHTML = MORE.map((p) => `<li>${p.flat ? '<div class="row">' : `<button class="row" data-project="${p.id}">`}<b></b><span><span class="tx"></span><span class="tags">${cat(p.desk)}<small></small></span></span>${p.flat ? '</div>' : '<i class="orb" data-i="right"></i></button>'}</li>`).join('');
$('#principles').innerHTML = PRINCIPLES.map(() => '<details name="p"><summary></summary><p></p></details>').join('');
icons($('#rows'));
const lab = $('#labels'), tags = LABELS.map((l) => { const d = document.createElement('div'); d.className = `${l.left ? 'l' : ''} ${l.plain ? 'pl' : ''}`; d.append(document.createElement('b'), document.createElement('span')); lab.append(d); return d; });
let playing = !still;
const words = () => {
  const d = lang.dict;
  $$('.panel').forEach((el, i) => { const p = FEATURED[i], [note, mark, see] = d.featured?.[p.id] || [p.note, p.mark, p.see]; $('.note', el).textContent = note; $('.mk', el).textContent = mark; $('video', el).setAttribute('aria-label', see); $('h3', el).textContent = project(p.id).title; });
  $$('#rows .row').forEach((el, i) => { const p = MORE[i], [title, text, mark] = p.flat ? d.more?.flat || [p.title, p.text, p.mark] : [project(p.id).title, ...(d.more?.[p.id] || [p.text, p.mark])]; $('b', el).textContent = title; $('.tx', el).textContent = text; $('.tags small:last-child', el).textContent = mark; });
  $$('#principles details').forEach((el, i) => { const [a, b] = (d.principles || PRINCIPLES)[i]; el.firstChild.textContent = a; el.lastChild.textContent = b; });
  tags.forEach((el, i) => { const [a, b] = d.labels?.[i] || [LABELS[i].a, LABELS[i].b]; el.firstChild.textContent = a; el.lastChild.textContent = b; });
  $('#loops').textContent = t(playing ? 'loops.on' : 'loops.off'); $('#langcode').textContent = lang.code;
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang.id));
};
onLang(words);

// ---------- smooth scroll and in-page links
let lenis = null;
if (!still) {
  lenis = new Lenis({ lerp: 0.095 }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((s) => lenis.raf(s * 1000)); gsap.ticker.lagSmoothing(0);
}
const go = (id, now = false) => {
  const el = id === 'top' ? null : document.getElementById(id); if (id !== 'top' && !el) return;
  // pinned scenes finish their transition a little after their top edge arrives
  const y = el ? el.getBoundingClientRect().top + scrollY + (el.matches('.scene, .lab, .floor') ? innerHeight * 0.12 : 0) : 0;
  if (lenis) lenis.scrollTo(y, { immediate: now, force: true, duration: 1.6 }); else scrollTo(0, y);
  if (el) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
};
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (menu.on) menu.set(false); go(a.getAttribute('href').slice(1)); });

// ---------- phone menu
const menu = { on: false, el: $('#menu'), btn: $('#burger'), set(on) {
  if (on === menu.on) return; menu.on = on; root.classList.toggle('menu-on', on); menu.el.inert = !on; menu.btn.setAttribute('aria-expanded', on);
  for (const s of ['main', '#contact']) $(s).inert = on; if (on) lenis?.stop(); else lenis?.start(); if (on) $('a', menu.el).focus({ preventScroll: true });
} };
menu.btn.addEventListener('click', () => menu.set(!menu.on));
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (menu.on) { menu.set(false); menu.btn.focus(); } if (!$('#langs').hidden) { tongue(false); $('#lang').focus(); } });
matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) menu.set(false); });

// ---------- languages
const pick = (l) => `<button data-lang="${l.id}" lang="${l.html}">`;
$('#langs').innerHTML = LANGS.map((l) => `<li>${pick(l)}<b>${l.code}</b><span>${l.name}</span></button></li>`).join('');
$('.langs.row').innerHTML = LANGS.map((l) => `${pick(l).replace('>', ` aria-label="${l.name}">`)}${l.code}</button>`).join('');
const tongue = (on) => { $('#langs').hidden = !on; $('#lang').setAttribute('aria-expanded', on); };
$('#lang').addEventListener('click', () => tongue($('#langs').hidden));
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]'); if (!e.target.closest('.tongue') || b) tongue(false);
  if (b) setLang(b.dataset.lang).then(() => ScrollTrigger.refresh());
});

// ---------- dialogs. Projects morph from their panel with the View Transitions API.
const morph = (from, to, fn) => {
  if (still || !document.startViewTransition || !from) return fn();
  from.style.viewTransitionName = 'case';
  const vt = document.startViewTransition(() => { from.style.viewTransitionName = ''; fn(); to.style.viewTransitionName = 'case'; });
  vt.finished.finally(() => { to.style.viewTransitionName = ''; });
};
let opener = null;
const open = (d) => { if (menu.on) menu.set(false); d.showModal(); d.scrollTop = 0; lenis?.stop(); };
$$('dialog:not(.gate)').forEach((d) => {
  d.setAttribute('data-lenis-prevent', '');
  d.addEventListener('close', () => { $('video', d)?.pause(); lenis?.start(); opener?.focus({ preventScroll: true }); opener = null; });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
});
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'), p = e.target.closest('[data-project]');
  if (o) { opener = menu.on ? menu.btn : o; const d = $('#' + o.dataset.open), v = $('video', d); if (v && !v.src) v.src = filmSrc(); open(d); v?.play().catch(() => {}); }
  if (p) {
    opener = p; const d = project(p.dataset.project);
    $('#pj').innerHTML = `<h2 id="pj-h">${clean(d.title)}</h2><p class="meta">${clean(d.meta.replace(/\s*[|·]\s*/g, ', ').replace(/\s*—\s*/g, ', '))}</p><div class="body"><div><p class="lead">${clean(d.lead)}</p>${d.sections.map((s) => `<h3>${clean(s.h)}</h3>${s.li.length ? `<ul>${s.li.map((x) => `<li>${clean(x)}</li>`).join('')}</ul>` : ''}${s.p.map((x) => `<p>${clean(x)}</p>`).join('')}`).join('')}</div><div>${d.images.map((m) => `<figure><img src="./img/${m.src}.webp" width="${m.w}" height="${m.h}" loading="lazy" alt="${clean(m.alt)}"><figcaption>${clean(m.cap)}</figcaption></figure>`).join('')}</div></div>`;
    morph(p, $('#project'), () => open($('#project')));
  }
});

// ---------- the opening film: on every load, with its music whenever the browser allows it. It ends on the same 3D nameplate the page opens with
const filmSrc = () => (innerWidth / innerHeight < 0.8 ? './film-tall.mp4' : './film.mp4');
let gated = root.classList.contains('gated');
const entered = new Promise((done) => {
  if (!gated) return done(null);
  const gate = $('#gate'), v = $('video', gate), ring = $('#g-ring'), hint = $('#g-hint'); let left = false;
  const fit = () => { const a = innerWidth / innerHeight; v.style.objectFit = (a > 1.6 && a < 2.1) || (a > 0.45 && a < 0.62) ? 'cover' : 'contain'; };
  const wake = ['pointerup', 'touchend', 'keydown'], sound = () => { if (left) return; v.muted = false; v.volume = 1; hint.hidden = true; if (v.paused) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); wake.forEach((n) => gate.removeEventListener(n, sound)); };
  const leave = (whole) => {
    if (left) return; left = true; gated = false; root.classList.remove('gated'); lenis?.start(); done(whole);
    gsap.to(v, { volume: 0, duration: 0.4 });
    gsap.to(gate, { opacity: 0, duration: whole ? 0.9 : 0.5, ease: 'power1.inOut', onComplete: () => { gate.close(); v.pause(); } });
  };
  gate.showModal(); gate.focus(); lenis?.stop(); fit(); addEventListener('resize', fit); v.src = filmSrc();
  // browsers refuse sound on a page nobody has touched yet: then the film starts silent and the first tap, click or key turns the music on
  v.play().catch(() => { v.muted = true; hint.hidden = false; wake.forEach((n) => gate.addEventListener(n, sound)); setTimeout(() => { hint.classList.add('gone'); }, 6000); return v.play(); }).catch(() => {});
  $('#g-skip').addEventListener('click', () => leave(false)); gate.addEventListener('cancel', (e) => { e.preventDefault(); leave(false); });
  v.addEventListener('ended', () => leave(true)); v.addEventListener('error', () => leave(false));
  v.addEventListener('timeupdate', () => { ring.style.strokeDashoffset = 1 - v.currentTime / (v.duration || 20); });
  setTimeout(() => { if (!v.currentTime) leave(false); }, 9000); // a line too slow for film still gets the page
});

// ---------- project videos play only while they are on screen, and one button stops them all
{
  const all = $$('.panel video'), seen = new Map();
  const sync = () => all.forEach((v) => { if (playing && seen.get(v)) v.play().catch(() => {}); else v.pause(); });
  const io = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting)); sync(); }, { threshold: 0.25 }); all.forEach((v) => io.observe(v));
  $('#loops').addEventListener('click', () => { playing = !playing; words(); sync(); });
}

// ---------- scroll drives one number (f) plus the progress inside each scene
const scenes = $$('[data-s]'), trans = Array(9).fill(0), hold = Array(9).fill(0), fl = { in: 0, hold: 0, q: 0, qh: 0 };
const follow = (trigger, start, end, set) => ScrollTrigger.create({ trigger, start, end, onUpdate: (s) => set(s.progress), onRefresh: (s) => set(s.progress) });
const inn = (wide) => () => (phone.matches ? 'top 70%' : wide), out = () => (phone.matches ? 'bottom 70%' : 'bottom bottom');
scenes.forEach((el) => { const i = +el.dataset.s; if (i) follow(el, inn('top bottom'), 'top top', (p) => { trans[i] = p; }); follow(el, 'top top', out, (p) => { hold[i] = p; }); });
// the quantum walk and the trading floor: enter = the pieces change shape, hold = camera drift
const floor = createFloor($('#market'), still, +query.get('seed') || Math.floor(Math.random() * 1e9));
follow('#quantum', inn('top 85%'), 'top top', (p) => { fl.q = p; }); follow('#quantum', 'top top', out, (p) => { fl.qh = p; });
follow('#market', inn('top 75%'), 'top top', (p) => { fl.in = p; }); follow('#market', 'top top', out, (p) => { fl.hold = p; });
const replay = createReplay($('#strategy'), still); follow('#strategy', 'top top', 'bottom bottom', (p) => replay.scrub(p));
let covered = false, ending = false, scrolled = 0, past = false, shut = false; const busy = [false, false, false, false];
// the desk overview is opaque: the portrait does not come back after it, and the 3D rests while it fills the screen
// the hero's 3D name and portrait are fixed layers: on wide screens they leave with the page text as the next section comes up
follow('#desks', 'top bottom', 'top top', (p) => { const y = !phone.matches && p < 1 ? `0 ${(-p * innerHeight).toFixed(1)}px` : ''; $('#world').style.translate = y; $('#me').style.translate = y; });
follow('#desks', 'top top', 'max', (p) => { past = p > 0; }); follow('#desks', 'top top', 'bottom bottom', (p) => { shut = p > 0 && p < 1; });
ScrollTrigger.create({ trigger: '#pitch', start: 'top 70%', end: 'bottom 30%', onToggle: (s) => { busy[3] = s.isActive; } });
// the header says which desk you are on
[['#cases', '#risk'], ['#risk', '#pitch'], ['#pitch', '#people'], ['#people', '#work'], ['#work', '#hire']].forEach(([from, to]) => {
  const here = $$(`.links-d a[href="${from}"], .menu a[href="${from}"]`);
  ScrollTrigger.create({ trigger: from, start: 'top 55%', endTrigger: to, end: 'top 55%', onToggle: (s) => here.forEach((a) => { if (s.isActive) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }) });
});
ScrollTrigger.create({ trigger: '#work', start: 'top 60%', endTrigger: '.more', end: 'top 60%', onToggle: (s) => { busy[0] = s.isActive && !phone.matches; } });
ScrollTrigger.create({ trigger: '#strategy', start: 'top 70%', end: 'bottom 70%', onToggle: (s) => { busy[1] = s.isActive; } });
follow('#contact', 'top top', 'max', (p) => { covered = p > 0; }); // progress, not isActive: a jump to the very end never counts as active
follow('#hire', 'top 60%', 'max', (p) => { ending = p > 0; });
const time = $('#time'), bar = $('#daybar');
const tick = (s) => { if (!$('#langs').hidden) tongue(false); scrolled = s.scroll(); const m = 540 + Math.round(s.progress * 345); if (m !== tick.m) { tick.m = m; time.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; } bar.style.transform = `scaleX(${s.progress})`; };
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: tick, onRefresh: tick });

// ---------- headlines rise word by word, once. Chinese and Japanese are cut with Intl.Segmenter
const cut = (s) => {
  if (!['zh', 'ja'].includes(lang.id) || !Intl.Segmenter) return [s.split(' '), ' '];
  const parts = []; for (const { segment: x } of new Intl.Segmenter(lang.html, { granularity: 'word' }).segment(s)) { if (parts.length && (/^[\s\p{P}]+$/u.test(x) || /^[぀-ゟ]{1,3}$/.test(x))) parts[parts.length - 1] += x; else parts.push(x); } return [parts, ''];
};
if (!still) {
  const heads = $$('.desks h2, .pitch h2, .scene:not(.hero) h2, .lab h2, .floor .say h2, .intro h2, .more h3, .replay h2, .open h2, .contact h2').map((h) => ({ h, done: false }));
  const split = (o) => { if (o.done) return; const s = o.h.textContent, [w, gap] = cut(s); o.h.setAttribute('aria-label', s); o.h.innerHTML = w.map((x) => `<span class="w" aria-hidden="true"><span>${clean(x)}</span></span>`).join(gap); gsap.set($$('.w > span', o.h), { yPercent: 115 }); };
  heads.forEach((o) => {
    const sc = o.h.closest('.scene, .lab, .floor'), late = () => (sc ? (phone.matches ? 'top 22%' : 'top 45%') : 'top 85%');
    ScrollTrigger.create({ trigger: sc || o.h, start: late, onEnter: () => { if (o.done) return; o.done = true; gsap.to($$('.w > span', o.h), { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.05 }); } });
    if (sc?.matches('.scene, .lab')) gsap.from($$('.copy p, .copy dl > div, .copy small, .copy .acts', sc), { y: 28, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: sc, start: () => (phone.matches ? 'top 20%' : 'top 30%') } });
  });
  onLang(() => heads.forEach((o) => { if (o.done) o.h.setAttribute('aria-label', o.h.textContent); else split(o); }));
  gsap.matchMedia().add('(min-width: 768px) and (min-aspect-ratio: 19/20)', () => {
    const tr = $('.track'), dist = () => tr.scrollWidth - innerWidth;
    const pan = gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.reel', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true, refreshPriority: 1 } });
    // keyboard users: bring a focused panel into view
    const onFocus = (e) => { const st = pan.scrollTrigger, x = e.target.offsetLeft - 80; if (e.target.matches(':focus-visible')) lenis.scrollTo(st.start + Math.min(x, dist()), { immediate: true }); };
    $$('.panel').forEach((p) => { p.addEventListener('focus', onFocus); });
    return () => $$('.panel').forEach((p) => p.removeEventListener('focus', onFocus));
  });
  // results count up to their value the first time they are seen
  const io = new IntersectionObserver((es) => es.forEach(({ isIntersecting, target: el }) => {
    if (!isIntersecting) return; io.unobserve(el);
    const txt = el.textContent, m = txt.match(/\d[\d,]*\.?\d*/); if (!m) return;
    const end = +m[0].replace(/,/g, ''), dec = (m[0].split('.')[1] || '').length, o = { v: 0 }; el.style.minWidth = `${Math.ceil(el.offsetWidth)}px`;
    gsap.to(o, { v: end, duration: 1.3, ease: 'expo.out', onUpdate: () => { el.textContent = txt.replace(m[0], o.v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })); }, onComplete: () => { el.textContent = txt; } });
  }), { threshold: 0.6 });
  $$('.scene .copy dd:not([data-t]), .panel strong, .pitch dd:not([data-t]), .proof b:not([data-t])').forEach((el) => io.observe(el));
}
createForm($('#chat'));

// ---------- the pitch: slides move sideways by swipe, arrow buttons or arrow keys; the podium rises when it is first seen
{
  const box = $('#slides'), n = 17;
  box.innerHTML = Array.from({ length: n }, (_, i) => `<img src="./img/deck/${String(i + 1).padStart(2, '0')}.webp" width="1600" height="900" loading="lazy" decoding="async">`).join('');
  const at = () => Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
  const say = () => { $('#slide-n').textContent = `${at() + 1} / ${n}`; };
  box.addEventListener('scroll', say, { passive: true });
  $$('[data-turn]').forEach((b) => b.addEventListener('click', () => { box.scrollTo({ left: ((at() + +b.dataset.turn + n) % n) * box.clientWidth, behavior: still ? 'auto' : 'smooth' }); }));
  onLang(() => $$('img', box).forEach((im, i) => { im.alt = t('pi.slide', { n: i + 1 }); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.5 });
  io.observe($('.podium'));
}

// ---------- experience: one dot for each person, and each step plays once as it arrives
{
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.2 });
  $$('.steps li').forEach((li) => { const box = $('.heads', li); box.innerHTML = Array.from({ length: +box.dataset.n }, (_, i) => `<i style="--i:${i}"></i>`).join(''); io.observe(li); });
}

// ---------- the bar that offers contact
const dock = { el: $('#dock'), on: false, off: false, show(on) { if (on === dock.on) return; dock.on = on; dock.el.classList.toggle('on', on); dock.el.inert = !on; } };
try { dock.off = sessionStorage.getItem('dock') === 'off'; } catch { /* private mode */ }
$('#dockx').addEventListener('click', () => { dock.off = true; try { sessionStorage.setItem('dock', 'off'); } catch { /* private mode */ } dock.show(false); });

// ---------- theme
let vw = innerWidth, vh = innerHeight; addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; }); // asking the window for its size during a frame forces a full layout, so it is asked only when it changes
let theme = root.dataset.theme, hex, world, frame = () => {};
const paint = (name) => { theme = name; root.dataset.theme = name; hex = GROUNDS[name].map((h) => gsap.utils.splitColor(h)); $('meta[name=theme-color]').content = GROUNDS[name][0]; prev = ''; world?.setTheme(name); replay.theme(); };
let prev = ''; paint(theme);
$('#theme').addEventListener('click', (e) => {
  const next = theme === 'dark' ? 'light' : 'dark', b = e.currentTarget.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  try { localStorage.setItem('theme', next); } catch { /* private mode */ }
  if (still || !document.startViewTransition) { paint(next); return; }
  root.classList.add('theming');
  const vt = document.startViewTransition(() => { paint(next); frame(gsap.ticker.time, true); });
  vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  vt.finished.finally(() => root.classList.remove('theming'));
});

// ---------- render loop
const nums = $$('.numerals b').map((el) => ({ el, n: +el.dataset.n })), me = $('#me');
const pins = [...scenes.filter((s) => s.matches('.scene')).map((s) => ({ el: $('.pin', s), s: +s.dataset.s })), { el: $('#quantum .pin'), q: 1 }, { el: $('#market .pin'), m: 1 }];
const intro = { v: still ? 1 : 0, side: 1, me: still ? 1 : 0 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
document.addEventListener('focusin', (e) => { const p = e.target.closest?.('.pin'); if (phone.matches && p?.classList.contains('off') && e.target.matches(':focus-visible')) { const s = p.parentElement; lenis ? lenis.scrollTo(s.offsetTop + innerHeight * 0.1, { immediate: true }) : scrollTo(0, s.offsetTop); } });

(async () => {
  const fonts = applyLang();
  try { world = await createWorld($('#world'), { dpr: Math.min(devicePixelRatio, innerWidth < 768 ? 1.5 : 1.75), photo, site: true }); world.setTheme(theme); }
  catch (err) { console.warn('WebGL unavailable, showing the text version.', err); root.classList.add('nogl'); }
  // phones change their height while the address bar moves; the canvas ignores that, so nothing jumps
  // the name is drawn in 3D and the words below it are page text, so the name is placed from the measured top of those words; the portrait fills what is left above
  let nameEnd = 0; const place = () => {
    if (!phone.matches) { nameEnd = 0; return false; }
    const w = innerWidth, from = $('.bar').offsetHeight + 10, full = w * 1.4, end = Math.min($('.hero .copy').offsetTop - 16, from + full * 0.62 + w * 0.156); if (Math.abs(end - nameEnd) < 2) return false;
    nameEnd = end; me.style.setProperty('--ph', `${Math.round(Math.min(full, Math.max(150, (end - w * 0.156 - from) / 0.62)))}px`); return true;
  };
  const wide = () => { tags.map((d) => d.offsetWidth).forEach((v, i) => { tags[i].wide = v; }); if (place()) world?.resize(sw, $('#world').clientHeight || sh, nameEnd); };
  let sw = 0, sh = 0; const size = () => { wide(); if (innerWidth === sw && Math.abs(innerHeight - sh) < 130 && phone.matches) return; sw = innerWidth; sh = innerHeight; world?.resize(sw, $('#world').clientHeight || sh, nameEnd); };
  size(); addEventListener('resize', size);
  await Promise.all([document.fonts.ready, Promise.race([fonts, new Promise((r) => { setTimeout(r, 2500); })])]); ScrollTrigger.refresh();
  wide(); onLang(() => requestAnimationFrame(wide)); await world?.preload();
  let warm = 0, slow = 0, low = false; const live5 = [$('#market'), $('#quantum'), $('[data-s="5"]')];
  entered.then((whole) => {
    if (location.hash.length > 1) go(decodeURIComponent(location.hash.slice(1)), true);
    if (still) return;
    const fast = query.has('fast'), late = whole ? 0.5 : fast ? 0 : 1.1;
    if (whole) { intro.v = 1; intro.side = 0; gsap.to(intro, { side: 1, duration: 1.7, ease: 'expo.inOut', delay: 0.25 }); }
    else gsap.to(intro, { v: 1, duration: fast ? 0.01 : 2.4, ease: 'power2.inOut', delay: fast ? 0 : 0.2 });
    gsap.to(intro, { me: 1, duration: fast ? 0.01 : 1.6, ease: 'expo.out', delay: late });
    if (!fast && scrollY < 80) gsap.from('.hero .big, .hero .big ~ *, .bar', { opacity: 0, y: 24, duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: late + 0.5, clearProps: 'all' });
  });
  const toned = $$('.ground, .numerals, #labels, .bar, .pin'); let before = 0, wasLive = -1, dark = false;
  frame = (s, force) => {
    const dt = s - before; before = s;
    if (!still && !gated && !document.hidden && dt < 0.25) { slow = slow * 0.95 + dt * 0.05; if (slow > 0.023 && !low) { low = true; slow = 0; if (world?.ease()) setTimeout(() => { low = false; }, 1200); } }
    if (!force && (document.hidden || (gated && warm++ > 2))) return; // behind the film the world draws a few frames to warm up, then rests
    let f = trans.reduce((a, b) => a + b, 0); if (still) f = Math.round(f);
    const st = f > 0.001 ? f : intro.v - 1, g = Math.max(0, f), a = Math.min(7, Math.floor(g)), k = g - a, small = phone.matches;
    const c = `rgb(${hex[a].map((v, i) => Math.round(v + (hex[a + 1][i] - v) * Math.round(clamp(k * 1.6 - 0.3) * 14) / 14)).join()})`; if (c !== prev) { prev = c; toned.forEach((el) => el.style.setProperty('--tone', c)); }
    const live = still ? Math.round(fl.in) : fl.in, qk = still ? Math.round(fl.q) : fl.q, onFloor = (live > 0 || qk > 0) && f < 6;
    if (onFloor) floor.tick(dt); replay.tick();
    if (live + qk !== wasLive) { wasLive = live + qk; live5.forEach((el) => { el.style.setProperty('--live', live); el.style.setProperty('--q', qk); }); }
    // the portrait steps back as the camera leaves for orbit
    const mo = past ? 0 : clamp(1 - f * 2.4) * intro.me, key = `${mo.toFixed(3)}${f.toFixed(3)}`; if (me.dataset.k !== key) { me.dataset.k = key; me.style.opacity = clamp(mo * 1.6); me.style.visibility = mo > 0 ? 'visible' : 'hidden'; me.style.setProperty('--up', `${(1 - intro.me) * 16 + f * 14}vh`); me.style.setProperty('--grow', 0.6 + 0.4 * intro.me + f * 0.5); }
    // phones: every scene is a full-screen stage that fades in place
    pins.forEach((p) => {
      const o = !small ? 1 : p.q ? clamp(qk * 3 - 2) * clamp(1 - live * 3) * clamp(1 - (f - 5) * 3.6) : p.m ? clamp(live * 3 - 2) * clamp(1 - (f - 5) * 3.6) : past && p.s === 0 ? 0 : clamp(1.3 - Math.abs(f - p.s) * 3.8) * (p.s === 5 ? clamp(1 - qk * 3) : p.s === 6 ? clamp(1 - (f - 6) * 6) : 1);
      if (p.o !== o) { p.o = o; p.el.style.opacity = small ? o : ''; p.el.classList.toggle('off', o < 0.5); }
    });
    dock.show(!dock.off && !gated && !menu.on && !ending && scrolled > vh * 0.7 && !(f > 4.45 && f < 5.7) && !busy.includes(true)); // never over the backtest, the trading floor, the project reel or the strategy
    nums.forEach(({ el, n }) => {
      const o = (n === 5 ? 1 - Math.min(1, qk * 2) : 1) * clamp(1 - Math.abs(f - n) * 1.9); if (el.o !== o) { el.o = o; el.style.opacity = o; el.style.visibility = o ? 'visible' : 'hidden'; }
      if (o) { const w = small ? 76 : 62 + 4 * Math.round((still ? 30 : (f < n ? o * 14 : 14 + hold[n] * 34)) / 4); if (el.w !== w) { el.w = w; el.style.setProperty('--w', `${w}%`); } } // each new width lays out huge type again, so it moves in steps
    });
    if (!world) return;
    const asleep = (f > 6.995 && f < 7.005) || covered || shut; if (asleep !== dark) { dark = asleep; $('#world').style.visibility = lab.style.visibility = asleep ? 'hidden' : 'visible'; }
    if (asleep) return;
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    world.render({ f: st, side: intro.side, hold: still ? hold.map((h, i) => (i === 8 ? 1 : 0.8)) : hold, t: s, px: still ? 0 : ptr.x + Math.sin(s * 0.31) * 0.22, py: still ? 0 : ptr.y + Math.sin(s * 0.23) * 0.16, idle: !still, market: onFloor ? floor.market : null, live: onFloor ? live : 0, quantum: onFloor ? floor.quantum : null, q: onFloor ? qk : 0, qHold: still ? 0.8 : fl.qh, liveHold: still ? 0.6 : fl.hold });
    if (onFloor) { const m = floor.market; floor.tag(world.project(BOT_W / 2 + 0.12, marketY(m.view, m.last, m.alpha), 0.42), live > 0.9 && f < 5.15); }
    LABELS.forEach((l, i) => {
      const h = still ? 0.8 : l.q ? fl.qh : hold[l.s], o = clamp(1 - Math.abs(f - l.s) * 6) * (l.q ? clamp(qk * 5 - 4) * (1 - Math.min(1, live * 5)) : l.s === 5 ? 1 - Math.min(1, qk * 4) : 1) * (l.from ? clamp((h - l.from) * 8) : 1) * (l.to ? clamp((l.to - h) * 8) : 1);
      const d = tags[i]; if (d.o !== o) { d.o = o; d.style.opacity = o; } if (!o) return;
      let [x, y] = world.project(...(world.compact && l.c || l.p)); const wd = d.wide ||= d.offsetWidth; x = l.left ? Math.max(wd + 10, x) : Math.min(vw - wd - 10, x); y = Math.max(118, y); d.style.transform = l.left ? `translate(${x}px, ${y}px) translate(-100%, -100%)` : `translate(${x}px, ${y}px) translateY(-100%)`;
    });
  };
  gsap.ticker.add((s) => frame(s));
  root.dataset.ready = '1';
})();
