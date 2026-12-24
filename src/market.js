// A small simulated exchange. Prices are not scripted: makers post and cancel limit orders,
// takers send market orders, and the last trade is the price. Seeded, so the film renders the same way twice.
// All prices are integers in ticks. 1 tick = 0.1 point.
export const BARS = 64, STEPS = 36, RATE = 30, REACH = 70, SNAP = 90;
const FEE = 0.5; // ticks per contract per side
const HIST = 320;

export function createMarket(seed = 7, warm = 280) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd());
  const bids = new Map(), asks = new Map();
  const book = { bid: 0, ask: 0 };
  let v = 10000, mu = 0, heat = 1, n = 0, last = 10000, vol = 0, bar = null;
  const bars = [], tape = [], fills = [];
  const bot = acct(), you = acct(), qt = acct();
  const rules = { trend: 0, breakout: 0, volume: false, volatility: false, hi: 0, lo: 0 };
  const view = { lo: 9900, span: 200, plo: 9900, pspan: 200 };

  function acct() { return { pos: 0, cash: 0, entry: 0, trades: 0 }; }
  const equity = (a) => a.cash + a.pos * last;
  const best = () => {
    let b = -Infinity, a = Infinity;
    for (const p of bids.keys()) if (p > b) b = p;
    for (const p of asks.keys()) if (p < a) a = p;
    book.bid = b; book.ask = a;
  };
  const print = (price, qty, side, who) => {
    last = price; vol += qty;
    if (bar) { bar.h = Math.max(bar.h, price); bar.l = Math.min(bar.l, price); bar.c = price; bar.v += qty; }
    tape.unshift({ id: ++print.id, price, qty, side, who }); if (tape.length > 12) tape.pop();
  };
  print.id = 0;
  // side +1 buys from the asks, -1 sells to the bids, best price first
  function take(side, qty, limit = side * Infinity, who = '') {
    const opp = side > 0 ? asks : bids; let left = qty, paid = 0;
    while (left > 0) {
      const p = side > 0 ? book.ask : book.bid;
      if (!Number.isFinite(p) || side * (p - limit) > 0) break;
      const have = opp.get(p), q = Math.min(have, left);
      if (q === have) { opp.delete(p); best(); } else opp.set(p, have - q);
      left -= q; paid += q * p; print(p, q, side, who);
    }
    return { filled: qty - left, paid };
  }
  function post(side, price, qty) {
    const own = side > 0 ? bids : asks;
    const left = qty - take(side, qty, price).filled;
    if (left > 0) { own.set(price, (own.get(price) || 0) + left); if (side > 0) book.bid = Math.max(book.bid, price); else book.ask = Math.min(book.ask, price); }
  }
  function order(a, side, qty, who) {
    const { filled, paid } = take(side, qty, undefined, who); if (!filled) return null;
    const was = a.pos; a.cash -= side * paid + FEE * filled; a.pos += side * filled; a.trades++;
    const price = paid / filled;
    if (a.pos === 0) a.entry = 0; else if (Math.sign(a.pos) !== Math.sign(was)) a.entry = price; else if (Math.abs(a.pos) > Math.abs(was)) a.entry = (a.entry * Math.abs(was) + price * filled) / Math.abs(a.pos);
    fills.push({ n: bars.length ? bars[bars.length - 1].n + 1 : 0, price, side, who }); if (fills.length > 60) fills.shift();
    return { price, filled };
  }

  const snap = () => { const c = Math.round(v), q = new Uint16Array(SNAP * 2 + 1); for (const [p, x] of bids) { const i = p - c + SNAP; if (i >= 0 && i < q.length) q[i] = x; } for (const [p, x] of asks) { const i = p - c + SNAP; if (i >= 0 && i < q.length) q[i] = x; } return { base: c - SNAP, q }; };
  const mean = (k, f, end = bars.length) => { let t = 0; for (let i = end - k; i < end; i++) t += f(bars[i], i); return t / k; };

  let e50 = null, e200 = null;
  function think() {
    // the rules of strategy.py in github.com/HieuLe080705/quantvn-vn-markets
    const c = bars[bars.length - 1]; e50 = e50 === null ? c.c : e50 + (c.c - e50) * (2 / 51); e200 = e200 === null ? c.c : e200 + (c.c - e200) * (2 / 201);
    if (bars.length < 201) return;
    const prev = bars.slice(-21, -1); rules.hi = Math.max(...prev.map((b) => b.h)); rules.lo = Math.min(...prev.map((b) => b.l));
    const atr = mean(14, (b, i) => Math.max(b.h, bars[i - 1].c) - Math.min(b.l, bars[i - 1].c));
    rules.trend = Math.sign(e50 - e200); rules.breakout = c.c > rules.hi ? 1 : c.c < rules.lo ? -1 : 0;
    rules.volume = c.v > mean(20, (b) => b.v); rules.volatility = atr / c.c < 0.03;
    if (bot.pos) {
      const exit = bars.slice(-11, -1), lo10 = Math.min(...exit.map((b) => b.l)), hi10 = Math.max(...exit.map((b) => b.h));
      if (bot.pos > 0 ? c.c < lo10 || c.c < e50 : c.c > hi10 || c.c > e50) order(bot, -Math.sign(bot.pos), Math.abs(bot.pos), 'bot');
    } else if (rules.breakout && rules.breakout === rules.trend && (c.c - e50) * rules.trend > 0 && rules.volume && rules.volatility) order(bot, rules.breakout, 1, 'bot');
  }

  function step() {
    // the value traders disagree about: it trends, reverses and sometimes jumps
    if (rnd() < 0.0011) mu = (rnd() - 0.5) * 0.3;
    heat += (1 - heat) * 0.006; if (rnd() < 0.0005) heat = 2.4;
    v += mu + (10000 - v) * 0.00004 + gauss() * 0.75 * heat;
    const c = Math.round(v);
    for (const m of [bids, asks]) for (const p of m.keys()) if (Math.abs(p - c) > REACH + 12) m.delete(p);
    best();
    for (let k = -REACH; k <= REACH; k++) {
      if (!k || rnd() > 0.22) continue;
      const p = c + k, side = k < 0 ? 1 : -1, own = side > 0 ? bids : asks, d = Math.abs(k);
      const wall = p % 50 === 0 ? 5 : p % 25 === 0 ? 2.6 : 1, slow = 0.55 + 0.9 * Math.abs(Math.sin(p * 12.9898 + Math.floor(n / 900) * 4.1));
      const gap = Math.round((3 + Math.min(d, 26) * 0.75) * wall * slow * (0.6 + rnd() * 0.8) / Math.sqrt(heat)) - (own.get(p) || 0);
      if (gap > 0) post(side, p, gap);
      else if (gap < 0 && own.has(p)) { const q = own.get(p) + Math.round(gap * 0.5); if (q > 0) own.set(p, q); else { own.delete(p); best(); } }
    }
    if (rnd() < 0.55 * Math.min(2, heat)) {
      const mid = (book.bid + book.ask) / 2, lean = Math.max(-0.35, Math.min(0.35, (v - mid) * 0.08 + mu * 0.9));
      take(rnd() < 0.5 + lean ? 1 : -1, 1 + Math.floor(rnd() * rnd() * 14));
    }
    if (!bar) bar = { n: bars.length ? bars[bars.length - 1].n + 1 : 0, o: last, h: last, l: last, c: last, v: 0 };
    if (++n % STEPS === 0) { bar.snap = snap(); bars.push(bar); if (bars.length > HIST) bars.shift(); bar = null; think(); bar = { n: bars[bars.length - 1].n + 1, o: last, h: last, l: last, c: last, v: 0 }; }
    // price window for the wall, eased so it follows the market like a camera operator
    let lo = last, hi = last; for (let i = Math.max(0, bars.length - BARS + 1); i < bars.length; i++) { lo = Math.min(lo, bars[i].l); hi = Math.max(hi, bars[i].h); }
    const span = Math.max(120, (hi - lo) * 1.35), tlo = (lo + hi) / 2 - span / 2;
    view.plo = view.lo; view.pspan = view.span; view.lo += (tlo - view.lo) * 0.05; view.span += (span - view.span) * 0.05;
  }
  while (bars.length < warm) step();
  bot.cash = -bot.pos * last; bot.trades = 0; you.cash = 0; // the visitor's session starts level

  let acc = 0;
  return {
    book, bids, asks, bars, tape, fills, bot, you, qt, rules, view, equity,
    get last() { return last; }, get bar() { return bar; }, get heat() { return heat; },
    get frac() { return ((n % STEPS) + Math.min(1, acc)) / STEPS; }, get alpha() { return Math.min(1, acc); },
    snap, step,
    advance(dt) { acc += Math.min(dt, 0.12) * RATE; while (acc >= 1) { step(); acc--; } },
    trade: (side) => (Math.abs(you.pos + side) > 5 ? null : order(you, side, 1, 'you')),
    // the quantum trader holds one contract in the direction it last measured
    quantum: (dir) => { const d = Math.sign(dir) - qt.pos; return d ? order(qt, Math.sign(d), Math.abs(d), 'qt') : null; },
    // recent momentum, -1..1, measured against the usual bar range
    get lean() { const b = bars.slice(-9), r = mean(60, (x) => x.h - x.l) || 1; return Math.tanh((last - b[0].c) / (r * 3)); },
    close: () => (you.pos ? order(you, -Math.sign(you.pos), Math.abs(you.pos), 'you') : null),
    shock() { const d = rnd() < 0.5 ? -1 : 1; v += d * (30 + rnd() * 20); heat = 3.2; mu = d * 0.12; return d; },
  };
}
