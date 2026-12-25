// The trading floor panel: order ladder, tape, bot rules and the visitor's own account.
import { createMarket } from './market.js';
import { createQuantum } from './quantum.js';
import { t, onLang } from './i18n/index.js';
const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), px = (v) => fmt.format(v / 10);
const signed = (v) => (v > 0 ? '+' : v < 0 ? '-' : '') + px(Math.abs(v));
const side = (n) => (n ? t(n > 0 ? 'fl.long' : 'fl.short', { n: Math.abs(n) }) : t('fl.flat'));
const LEVELS = 7;

export function createFloor(el, still, seed) {
  const $ = (s) => el.querySelector(s), m = createMarket(seed), qm = createQuantum(seed + 1), lab = document.querySelector('#quantum');
  const qup = lab.querySelector('#qup'), qmove = lab.querySelector('#qmove'); lab.querySelector('#measure').addEventListener('click', () => { if (!running) { running = true; label(); } qm.measure(); });
  const set = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  const row = () => { const li = document.createElement('li'); li.append(...['i', 'span', 'span'].map((x) => document.createElement(x))); return li; };
  const fill = (ol, n) => { const r = Array.from({ length: n }, row); ol.append(...r); return r; };
  const asks = fill($('#asks'), LEVELS), bids = fill($('#bids'), LEVELS), tape = fill($('#tape'), 5);
  const rules = [...el.querySelectorAll('#rules li')], told = $('#told'), tag = $('#lasttag'), play = $('#play');
  const col = $('.book'); let lx = 0, winW = innerWidth, tagWide = 70; const measure = () => { winW = innerWidth; tagWide = tag.offsetWidth + 6; lx = col.offsetWidth ? col.getBoundingClientRect().left : 0; }; measure(); addEventListener('resize', measure); document.fonts.ready.then(measure);
  let running = !still, since = 1, seen = 0, hitWas = null, note = null;

  // each row covers five ticks, so the ladder spans the prices traders are working
  const STEP = 5;
  function ladder(rows, orders, dir, best) {
    const start = dir > 0 ? Math.ceil(best / STEP) * STEP : Math.floor(best / STEP) * STEP;
    const data = rows.map((_, i) => { const p = start + dir * i * STEP; let q = 0; for (let k = 0; k < STEP; k++) q += orders.get(p - dir * k) || 0; return [p, q]; });
    data.forEach(([p, q], i) => { const li = rows[dir > 0 ? rows.length - 1 - i : i]; li.children[0].style.transform = `scaleX(${Math.min(1, q / 260)})`; set(li.children[1], px(p)); set(li.children[2], String(q)); });
  }
  function draw() {
    ladder(asks, m.asks, 1, m.book.ask); ladder(bids, m.bids, -1, m.book.bid);
    set($('#spread'), t('fl.spread', { n: px(m.book.ask - m.book.bid) })); set($('#bidpx'), px(m.book.bid)); set($('#askpx'), px(m.book.ask));
    tape.forEach((li, i) => { const d = m.tape[i]; if (!d) return; li.className = `${d.side > 0 ? 'up' : 'dn'} ${d.who}`; set(li.children[1], px(d.price)); set(li.children[2], `${d.who ? `${t(`fl.${d.who}`)} ` : ''}${t(d.side > 0 ? 'fl.buy' : 'fl.sell')} ${d.qty}`); });
    const r = m.rules, says = [[r.trend > 0 ? 'up' : 'down', !!r.trend], [r.breakout > 0 ? 'above' : r.breakout < 0 ? 'below' : 'inside', !!r.breakout], [r.volume ? 'high' : 'low', r.volume], [r.volatility ? 'in' : 'out', r.volatility]];
    says.forEach(([word, on], i) => { set(rules[i].lastChild, t(`fl.${word}`)); rules[i].classList.toggle('on', on); });
    set($('#botpos'), side(m.bot.pos)); set($('#botpnl'), signed(m.equity(m.bot))); set($('#qpnl'), signed(m.equity(m.qt))); set(qup, `${Math.round(qm.up * 100)}%`); set($('#youpnl'), signed(m.equity(m.you))); set(tag, px(m.last));
    const f = m.fills[m.fills.length - 1], id = f ? f.n + f.who + f.side : '';
    if (f && f.who === 'bot' && id !== seen && !still) $('.bot').animate([{ transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
    seen = id;
  }
  const speak = () => set(told, note ? note() : ''), say = (fn) => { note = fn; speak(); };
  const deal = (r, key, none) => { say(r ? () => t(key, { q: r.filled, p: px(r.price), s: side(m.you.pos) }) : () => t(none)); draw(); };
  const label = () => { set(play, t(running ? 'fl.pause' : 'fl.play')); };
  const moved = () => { if (hitWas !== null) set(qmove, hitWas ? `${hitWas > 0 ? '+' : '-'}${t(Math.abs(hitWas) > 1 ? 'fl.ticks' : 'fl.tick', { n: Math.abs(hitWas) })}` : t('fl.nomove')); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.trade) deal(m.trade(+b.dataset.trade), +b.dataset.trade > 0 ? 'fl.bought' : 'fl.sold', 'fl.limit');
    else if ('closePos' in b.dataset) deal(m.close(), 'fl.closed', 'fl.none');
    else if ('shock' in b.dataset) { const up = m.shock() > 0; say(() => t(up ? 'fl.good' : 'fl.bad')); if (!running) { running = true; label(); } }
    else if (b === play) { running = !running; label(); }
  });
  onLang(() => { label(); moved(); speak(); draw(); measure(); }); label(); draw();
  return {
    market: m, quantum: qm,
    tick(dt) { if (!running) return; m.advance(dt); const hit = qm.tick(Math.min(dt, 0.12), m.lean); if (hit !== null) { m.quantum(hit); hitWas = hit; moved(); } since += dt; if (since > 0.12) { since = 0; draw(); } },
    tag([x, y], on) { tag.style.opacity = on ? 1 : 0; tag.style.transform = `translate(${Math.min(x, (lx || winW) - tagWide - 8)}px, ${y}px) translateY(-50%)`; },
  };
}
