// The trading floor panel: order ladder, tape, bot rules and the visitor's own account.
import { createMarket } from './market.js';
import { createQuantum } from './quantum.js';
const px = (t) => (t / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signed = (t) => (t > 0 ? '+' : t < 0 ? '-' : '') + px(Math.abs(t));
const side = (n) => (n > 0 ? `long ${n}` : n < 0 ? `short ${-n}` : 'flat');
const LEVELS = 7;

export function createFloor(el, still, seed) {
  const $ = (s) => el.querySelector(s), m = createMarket(seed), qm = createQuantum(seed + 1), lab = document.querySelector('#quantum');
  const qup = lab.querySelector('#qup'), qmove = lab.querySelector('#qmove'); lab.querySelector('#measure').addEventListener('click', () => { if (!running) { running = true; label(); } qm.measure(); });
  const set = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  const row = () => { const li = document.createElement('li'); li.innerHTML = '<i></i><span></span><span></span>'; return li; };
  const fill = (ol, n) => { const r = Array.from({ length: n }, row); ol.append(...r); return r; };
  const asks = fill($('#asks'), LEVELS), bids = fill($('#bids'), LEVELS), tape = fill($('#tape'), 5);
  const rules = [...el.querySelectorAll('#rules li')], told = $('#told'), tag = $('#lasttag'), play = $('#play');
  const col = $('.book'); let lx = 0; const measure = () => { lx = col.offsetWidth ? col.getBoundingClientRect().left : 0; }; measure(); addEventListener('resize', measure); document.fonts.ready.then(measure);
  const ladderX = () => lx;
  let running = !still, since = 1, seen = 0;

  // each row covers five ticks, so the ladder spans the prices traders are working
  const STEP = 5;
  function ladder(rows, orders, dir, best) {
    const start = dir > 0 ? Math.ceil(best / STEP) * STEP : Math.floor(best / STEP) * STEP;
    const data = rows.map((_, i) => { const p = start + dir * i * STEP; let q = 0; for (let k = 0; k < STEP; k++) q += orders.get(p - dir * k) || 0; return [p, q]; });
    data.forEach(([p, q], i) => { const li = rows[dir > 0 ? rows.length - 1 - i : i]; li.children[0].style.transform = `scaleX(${Math.min(1, q / 260)})`; set(li.children[1], px(p)); set(li.children[2], String(q)); });
  }
  function draw() {
    ladder(asks, m.asks, 1, m.book.ask); ladder(bids, m.bids, -1, m.book.bid);
    set($('#spread'), `Spread ${px(m.book.ask - m.book.bid)}`); set($('#bidpx'), px(m.book.bid)); set($('#askpx'), px(m.book.ask));
    tape.forEach((li, i) => { const t = m.tape[i]; if (!t) return; li.className = `${t.side > 0 ? 'up' : 'dn'} ${t.who}`; set(li.children[1], px(t.price)); set(li.children[2], `${t.who ? ({ bot: 'bot ', qt: 'qubit ', you: 'you ' })[t.who] : ''}${t.side > 0 ? 'buy' : 'sell'} ${t.qty}`); });
    const r = m.rules, says = [[r.trend > 0 ? 'up' : 'down', !!r.trend], [r.breakout > 0 ? 'above' : r.breakout < 0 ? 'below' : 'inside', !!r.breakout], [r.volume ? 'high' : 'low', r.volume], [r.volatility ? 'in range' : 'out of range', r.volatility]];
    says.forEach(([word, on], i) => { set(rules[i].lastChild, word); rules[i].classList.toggle('on', on); });
    set($('#botpos'), side(m.bot.pos)); set($('#botpnl'), signed(m.equity(m.bot))); set($('#qpnl'), signed(m.equity(m.qt))); set(qup, `${Math.round(qm.up * 100)}%`); set($('#youpnl'), signed(m.equity(m.you))); set(tag, px(m.last));
    const f = m.fills[m.fills.length - 1], id = f ? f.n + f.who + f.side : '';
    if (f && f.who === 'bot' && id !== seen && !still) $('.bot').animate([{ backgroundColor: 'rgb(245 200 66 / .5)' }, { backgroundColor: 'transparent' }], 1100);
    seen = id;
  }
  const say = (r, verb) => { set(told, r ? `${verb} ${r.filled} at ${px(r.price)}. You are ${side(m.you.pos)}.` : verb === 'Closed' ? 'You have no open position.' : 'The limit is 5 contracts.'); draw(); };
  const label = () => { set(play, running ? 'Pause' : 'Play'); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.trade) say(m.trade(+b.dataset.trade), +b.dataset.trade > 0 ? 'Bought' : 'Sold');
    else if ('closePos' in b.dataset) say(m.close(), 'Closed');
    else if ('shock' in b.dataset) { set(told, m.shock() > 0 ? 'Good news hit the market.' : 'Bad news hit the market.'); if (!running) { running = true; label(); } }
    else if (b === play) { running = !running; label(); }
  });
  play.removeAttribute('aria-pressed'); label(); draw();
  return {
    market: m, quantum: qm,
    tick(dt) { if (!running) return; m.advance(dt); const hit = qm.tick(Math.min(dt, 0.12), m.lean); if (hit !== null) { m.quantum(hit); set(qmove, hit ? `${hit > 0 ? '+' : '-'}${Math.abs(hit)} tick${Math.abs(hit) > 1 ? 's' : ''}` : 'no move'); } since += dt; if (since > 0.12) { since = 0; draw(); } },
    tag([x, y], on) { tag.style.opacity = on ? 1 : 0; tag.style.transform = `translate(${Math.min(x, (ladderX() || innerWidth) - tag.offsetWidth - 8)}px, ${y}px) translateY(-50%)`; },
  };
}
