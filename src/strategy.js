// A line-by-line port of gen_position() from strategy.py in github.com/HieuLe080705/quantvn-vn-markets,
// plus a seeded price series to run it on. Real VN30 data needs a private API key, so these prices are simulated.
export const FEE = 0.027; // points per contract per side: transaction_fee in quantvn/vn/metrics/backtest.py

const maxOf = (a, i, n, f) => { let m = -Infinity; for (let k = i - n; k < i; k++) m = Math.max(m, f(a[k])); return m; };
const ema = (x, span) => { const k = 2 / (span + 1), o = [x[0]]; for (let i = 1; i < x.length; i++) o.push(x[i] * k + o[i - 1] * (1 - k)); return o; };
const rolling = (x, n) => { const o = Array(x.length).fill(NaN); let t = 0; for (let i = 0; i < x.length; i++) { t += x[i]; if (i >= n) t -= x[i - n]; if (i >= n - 1) o[i] = t / n; } return o; };

// bars: [{ o, h, l, c, v }]. `win` is the breakout window (20 in the file). Comparisons with NaN are false, as in pandas.
export function genPosition(bars, win = 20) {
  const n = bars.length, c = bars.map((b) => b.c), e50 = ema(c, 50), e200 = ema(c, 200), volMA = rolling(bars.map((b) => b.v), 20);
  const tr = bars.map((b, i) => (i ? Math.max(b.h - b.l, Math.abs(b.h - c[i - 1]), Math.abs(b.l - c[i - 1])) : b.h - b.l)), atr = rolling(tr, 14);
  const hi = Array(n).fill(NaN), lo = Array(n).fill(NaN), xhi = Array(n).fill(NaN), xlo = Array(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    if (i >= win) { hi[i] = maxOf(bars, i, win, (b) => b.h); lo[i] = -maxOf(bars, i, win, (b) => -b.l); }
    if (i >= 10) { xhi[i] = maxOf(bars, i, 10, (b) => b.h); xlo[i] = -maxOf(bars, i, 10, (b) => -b.l); }
  }
  const long = [], short = [], exit = [], pos = Array(n).fill(0), pnl = Array(n).fill(0), trades = []; let p = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const vol = bars[i].v > volMA[i], calm = atr[i] / c[i] < 0.03, was = p;
    long.push([c[i] > hi[i], c[i] > e50[i], e50[i] > e200[i], vol, calm]);
    short.push([c[i] < lo[i], c[i] < e50[i], e50[i] < e200[i], vol, calm]);
    exit.push(p < 0 ? [c[i] > xhi[i], c[i] > e50[i]] : [c[i] < xlo[i], c[i] < e50[i]]);
    if (p === 0) { if (long[i].every(Boolean)) p = 1; else if (short[i].every(Boolean)) p = -1; }
    else if (exit[i].some(Boolean)) p = 0;
    pos[i] = p;
    // the position decided on this close earns the move to the next close
    if (i) sum += (c[i] - c[i - 1]) * pos[i - 1];
    if (p !== was) { sum -= Math.abs(p - was) * FEE; trades.push({ i, side: p || -was, open: p !== 0, price: c[i] }); }
    pnl[i] = sum;
  }
  return { e50, e200, hi, lo, long, short, exit, pos, pnl, trades };
}

// drifting regimes, clustered volatility and volume that rises with the size of the move
export function series(seed, n = 640) {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()), out = []; let p = 1300, mu = 0.3, heat = 1;
  for (let i = 0; i < n; i++) {
    if (rnd() < 0.014) mu = (rnd() - 0.5) * 2.2; heat += (1 - heat) * 0.08; if (rnd() < 0.02) heat = 2;
    const o = p, move = mu + gauss() * 3.1 * heat; p = Math.max(300, p + move); const w = () => Math.abs(gauss()) * 1.7 * heat;
    out.push({ o, c: p, h: Math.max(o, p) + w(), l: Math.min(o, p) - w(), v: Math.round(1000 * (0.55 + rnd() * 0.7 + Math.abs(move) * 0.13)) });
  }
  return out;
}
