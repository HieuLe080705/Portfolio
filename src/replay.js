// The strategy section: scrolling is the clock. Every bar that closes is checked by the real rules, and the lines that hold light up.
import { genPosition, series } from './strategy.js';
import { t, onLang } from './i18n/index.js';

const LONG = ['close > High{w}', 'close > EMA50', 'EMA50 > EMA200', 'volume > VolumeMA20', 'ATR_Pct < 0.03'];
const SHORT = ['close < Low{w}', 'close < EMA50', 'EMA50 < EMA200', 'volume > VolumeMA20', 'ATR_Pct < 0.03'];
const EXIT = [['close < ExitLow10', 'close < EMA50'], ['close > ExitHigh10', 'close > EMA50']];
const FROM = 110;

export function createReplay(el, still) {
  const $ = (s) => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), code = $('.code'), win = $('#st-win');
  let seed = 11, bars, r, at = still ? 1 : 0, shown = -1, W = 0, H = 0, ink = {}, dirty = true, seen = false;
  const groups = ['long', 'short', 'exit'].map((k) => { const d = document.createElement('div'); d.dataset.g = k; d.innerHTML = `<b></b><ul>${'<li></li>'.repeat(k === 'exit' ? 2 : 5)}</ul>`; code.append(d); return { d, title: d.firstChild, li: [...d.querySelectorAll('li')] }; });
  const set = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  const signed = (v) => `${v > 0.05 ? '+' : v < -0.05 ? '-' : ''}${Math.abs(v).toFixed(1)}`;
  const run = () => { r = genPosition(bars, +win.value); shown = -1; dirty = true; };
  const fresh = () => { bars = series(seed); run(); };
  const words = () => { set($('#st-win-v'), t('st.bars', { n: win.value })); shown = -1; dirty = true; };

  function panel(i) {
    if (i === shown) return; shown = i;
    const p = r.pos[i - 1] || 0, up = r.e50[i] > r.e200[i], on = p ? 2 : up ? 0 : 1;
    groups.forEach(({ d, title, li }, k) => {
      d.classList.toggle('on', k === on); set(title, k === 0 ? 'long_entry' : k === 1 ? 'short_entry' : p < 0 ? 'short_exit' : 'long_exit');
      const text = k === 0 ? LONG : k === 1 ? SHORT : EXIT[p < 0 ? 1 : 0], ok = [r.long, r.short, r.exit][k][i];
      li.forEach((x, j) => { set(x, text[j].replace('{w}', win.value)); x.classList.toggle('ok', !!ok[j]); });
    });
    const now = r.pos[i]; set($('#st-pos'), t(now > 0 ? 'st.long' : now < 0 ? 'st.short' : 'fl.flat')); set($('#st-pnl'), signed(r.pnl[i])); set($('#st-tr'), String(r.trades.filter((x) => x.open && x.i <= i).length));
  }

  function draw() {
    if (!W || !bars) return; dirty = false;
    const head = FROM + at * (bars.length - 1 - FROM), i = Math.floor(head), k = head - i, small = W < 760, N = small ? 46 : 104, x0 = small ? W * 0.8 : Math.min(W * 0.69, W - 430), bw = (x0 * 0.98) / N; // the code column needs the right edge
    panel(i);
    const X = (j) => x0 - (head - j) * bw, a = Math.max(0, Math.ceil(head - x0 / bw) - 1);
    // the price window glides between the ranges of neighbouring bars
    const range = (e) => { let lo = Infinity, hi = -Infinity; for (let j = Math.max(0, e - N); j <= e; j++) { lo = Math.min(lo, bars[j].l, r.lo[j] || Infinity); hi = Math.max(hi, bars[j].h, r.hi[j] || -Infinity); } return [lo, hi]; };
    const A = range(i), B = range(Math.min(bars.length - 1, i + 1)), lo = A[0] + (B[0] - A[0]) * k, hi = A[1] + (B[1] - A[1]) * k, top = H * 0.06, bot = H * 0.74, Y = (p) => bot - ((p - lo) / (hi - lo)) * (bot - top);
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const line = (arr, col, w, dash = []) => { g.beginPath(); let on = false; for (let j = a; j <= i; j++) { if (Number.isNaN(arr[j])) continue; const y = Y(arr[j]); if (on) g.lineTo(X(j), y); else { g.moveTo(X(j), y); on = true; } } g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
    // the breakout channel, and a gold wash while a trade is open
    g.beginPath(); let first = true; for (let j = a; j <= i; j++) if (!Number.isNaN(r.hi[j])) { if (first) g.moveTo(X(j), Y(r.hi[j])); else g.lineTo(X(j), Y(r.hi[j])); first = false; } for (let j = i; j >= a; j--) if (!Number.isNaN(r.lo[j])) g.lineTo(X(j), Y(r.lo[j])); g.closePath(); g.fillStyle = ink.wash; g.fill();
    line(r.hi, ink.gold, 1.5); line(r.lo, ink.gold, 1.5); line(r.e200, ink.teal, 2, [2, 7]); line(r.e50, ink.fg, 2);
    for (let j = a; j <= i; j++) {
      const b = bars[j], x = X(j), up = b.c >= b.o, w = Math.max(2.5, bw * 0.56), y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c)), held = r.pos[j - 1] || r.pos[j];
      g.globalAlpha = Math.min(1, Math.max(0, x / (W * 0.16))); g.strokeStyle = g.fillStyle = held ? ink.gold : up ? ink.fg : ink.teal;
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, Y(b.h)); g.lineTo(x, Y(b.l)); g.stroke();
      g.beginPath(); g.roundRect(x - w / 2, y1, w, Math.max(w, y2 - y1), w / 2); g.fill();
    }
    g.globalAlpha = 1;
    // points after fees, on the same clock
    let m = 5; for (let j = 0; j <= i; j++) m = Math.max(m, Math.abs(r.pnl[j])); const z = H * 0.88, E = (v) => z - (v / m) * H * 0.075;
    g.beginPath(); for (let j = a; j <= i; j++) g[j === a ? 'moveTo' : 'lineTo'](X(j), E(r.pnl[j])); g.strokeStyle = ink.gold; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(0, z); g.lineTo(X(i), z); g.strokeStyle = ink.rule; g.lineWidth = 1; g.stroke();
    for (const q of r.trades) {
      if (q.i < a || q.i > i) continue; const x = X(q.i), y = Y(q.price), age = head - q.i, R = small ? 7 : 9;
      if (!still && age < 3) { g.beginPath(); g.arc(x, y, R + age * 14, 0, 7); g.strokeStyle = ink.gold; g.globalAlpha = 1 - age / 3; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
      g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = q.open ? ink.gold : ink.bg; g.fill(); g.strokeStyle = q.open ? ink.bg : ink.gold; g.lineWidth = 2.5; g.stroke();
      if (q.open) { const d = q.side * R * 0.42; g.beginPath(); g.moveTo(x - R * 0.42, y + d * 0.6); g.lineTo(x, y - d * 0.6); g.lineTo(x + R * 0.42, y + d * 0.6); g.strokeStyle = ink.dark; g.lineWidth = 2; g.stroke(); }
    }
    const last = bars[i].c, txt = last.toFixed(1); g.font = '600 13px "Be Vietnam Pro", sans-serif'; const tw = g.measureText(txt).width + 20, tx = Math.min(X(i) + 12, W - tw - 4);
    g.fillStyle = ink.fg; g.beginPath(); g.roundRect(tx, Y(last) - 13, tw, 26, 13); g.fill(); g.fillStyle = ink.bg; g.textBaseline = 'middle'; g.fillText(txt, tx + 10, Y(last) + 1);
  }

  function theme() { const c = getComputedStyle(el), v = (n) => c.getPropertyValue(n).trim(); ink = { fg: v('--fg'), bg: v('--page'), gold: v('--mark'), teal: v('--teal-t'), rule: v('--rule'), wash: v('--wash'), dark: '#0d2b26' }; dirty = true; }
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); if (!b.width) return; W = b.width; H = b.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); dirty = true; };
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; dirty = true; }).observe(el);
  win.addEventListener('input', () => { run(); words(); }); $('#st-new').addEventListener('click', () => { seed = Math.floor(Math.random() * 1e9); fresh(); });
  onLang(words); theme(); fresh(); words();
  return { theme, scrub(v) { const n = still ? 1 : v; if (n !== at) { at = n; dirty = true; } }, tick() { if (seen && dirty) draw(); } };
}
