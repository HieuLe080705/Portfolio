// The strategy section: scrolling is the clock. Every bar that closes is checked by the real rules, and the ones that hold light up.
import { genPosition, series } from './strategy.js';
import { t, onLang } from './i18n/index.js';

const LONG = ['close > High{w}', 'close > EMA50', 'EMA50 > EMA200', 'volume > VolumeMA20', 'ATR_Pct < 0.03'];
const SHORT = ['close < Low{w}', 'close < EMA50', 'EMA50 < EMA200', 'volume > VolumeMA20', 'ATR_Pct < 0.03'];
const EXIT = [['close < ExitLow10', 'close < EMA50'], ['close > ExitHigh10', 'close > EMA50']];
const FROM = 110;
const clear = (c) => (c[0] === '#' ? `${c.slice(0, 7)}00` : c.replace(/\/[^)]*\)/, '/ 0)')); // the same colour, fully transparent
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function createReplay(el, still) {
  const $ = (s) => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), code = $('.code'), win = $('#st-win');
  let seed = 11, bars, r, at = still ? 1 : 0, shown = -1, W = 0, H = 0, ink = {}, dirty = true, seen = false, edge = 0;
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

  // Seen from the side it is a chart. As the scroll moves on, the camera swings behind the price and the 20-bar channel
  // becomes a tunnel. The ring around the newest bar has one arc per rule, and an arc lights up while its rule holds.
  function draw() {
    if (!W || !bars) return; dirty = false;
    const head = FROM + at * (bars.length - 1 - FROM), i = Math.floor(head), k = head - i, small = edge < W * 0.3, N = small ? 46 : 104, x0 = small ? W * 0.8 : Math.min(W * 0.69, W - 430); // the code column needs the right edge
    panel(i);
    const o = still ? 1 : ease(at / 0.16) * (1 - ease((at - 0.9) / 0.1)), yaw = o * (0.74 + 0.2 * Math.sin(at * 9)), sin = Math.sin(yaw), cos = Math.cos(yaw), far = W * (small ? 1.5 : 0.95), D = (small ? 66 : Math.min(165, W * 0.115)) * o, tilt = 0.17 * o;
    const bw = ((x0 * 0.98) / N) * (1 + 0.6 * o), ax = x0 + ((small ? W * 0.68 : Math.min(W * 0.6, W - 500)) - x0) * o, a = Math.max(1, Math.ceil(head - N * (1 + 0.35 * o)));
    // the price window glides between the ranges of neighbouring bars
    const span = (e, n) => { let lo = Infinity, hi = -Infinity; for (let j = Math.max(0, e - n); j <= e; j++) { lo = Math.min(lo, bars[j].l, r.lo[j] || Infinity); hi = Math.max(hi, bars[j].h, r.hi[j] || -Infinity); } return [lo, hi]; };
    const range = (e) => { const u = span(e, N), v = span(e, small ? 26 : 34); return [u[0] + (v[0] - u[0]) * o * 0.8, u[1] + (v[1] - u[1]) * o * 0.8]; }; // inside the tunnel the nearest bars set the scale
    const A = range(i), B = range(Math.min(bars.length - 1, i + 1)), lo = A[0] + (B[0] - A[0]) * k, hi = A[1] + (B[1] - A[1]) * k, top = H * (0.07 + 0.13 * o), bot = H * (0.74 - 0.05 * o), mid = (top + bot) / 2, Y = (p) => bot - ((p - lo) / (hi - lo)) * (bot - top);
    // bar, screen height, side offset -> [x, y, scale]
    const P = (j, y, z = 0) => { const dx = (j - head) * bw, d = -dx * sin + z * cos, s = far / (far + d); return [ax + (dx * cos + z * sin) * s, mid + (y - mid - d * tilt) * s, s]; };
    const fade = (j) => clamp((j - a) / 26) * (1 - (1 - o) * (1 - clamp((ax + (j - head) * bw) / (W * 0.16))));
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const run2 = (arr, z, back) => { for (let n = 0; n <= i - a; n++) { const j = back ? i - n : a + n; if (Number.isNaN(arr[j])) continue; const q = P(j, Y(arr[j]), z); g.lineTo(q[0], q[1]); } };
    const tint = (col) => { const e = P(a, mid), n = P(i, mid), t = g.createLinearGradient(e[0], 0, Math.max(e[0] + 1, n[0]), 0); t.addColorStop(0, clear(col)); t.addColorStop(0.3, col); return t; };
    const line = (arr, col, w, dash = [], z = 0) => { g.beginPath(); run2(arr, z); g.strokeStyle = tint(col); g.lineWidth = w; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
    // the channel: a wash between its walls when flat, a ceiling and a floor when open
    const sheet = (u, zu, v, zv, al) => { g.beginPath(); run2(u, zu); run2(v, zv, true); g.closePath(); g.globalAlpha = al; g.fillStyle = tint(ink.wash); g.fill(); g.globalAlpha = 1; };
    if (o < 1) sheet(r.hi, 0, r.lo, 0, 1 - o); if (o > 0) { sheet(r.lo, -D, r.lo, D, 1); sheet(r.hi, -D, r.hi, D, 0.8); }
    const loop = (j, from, to, grow = 1, n = 10) => { const y1 = Y(r.hi[j]), y2 = Y(r.lo[j]), c = (y1 + y2) / 2, h = Math.max(6, (y2 - y1) / 2) * grow; g.beginPath(); for (let m = 0; m <= n; m++) { const t = from + ((to - from) * m) / n, x = Math.cos(t), y = Math.sin(t), q = P(j, c + h * Math.sign(y) * Math.sqrt(Math.abs(y)), D * grow * Math.sign(x) * Math.sqrt(Math.abs(x))); g.lineTo(q[0], q[1]); } };
    const hoops = (from, to, al) => { if (o < 0.02) return; g.strokeStyle = ink.gold; for (let j = a + ((3 - (a % 3)) % 3); j < i; j += 3) { g.globalAlpha = al * o * fade(j) * (0.35 + 0.65 * clamp(1 - (head - j) / N)); g.lineWidth = 1.1 * P(j, mid)[2]; loop(j, from, to); g.stroke(); } g.globalAlpha = 1; };
    hoops(-Math.PI / 2, Math.PI / 2, 0.5); // far side first, so the price really passes through
    if (o > 0) for (const z of [D, -D]) { g.globalAlpha = o; line(r.hi, ink.gold, 1.2, [], z); line(r.lo, ink.gold, 1.2, [], z); g.globalAlpha = 1; }
    if (o < 1) { g.globalAlpha = 1 - o; line(r.hi, ink.gold, 1.5); line(r.lo, ink.gold, 1.5); g.globalAlpha = 1; }
    line(r.e200, ink.teal, 2, [2, 7]); line(r.e50, ink.fg, 2);
    for (let j = a; j <= i; j++) {
      const b = bars[j], up = b.c >= b.o, q1 = P(j, Y(Math.max(b.o, b.c))), y2 = P(j, Y(Math.min(b.o, b.c)))[1], w = Math.max(2.2, (bw * (1 - 0.3 * o)) * 0.56 * q1[2]), held = r.pos[j - 1] || r.pos[j];
      g.globalAlpha = fade(j); g.strokeStyle = g.fillStyle = held ? ink.gold : up ? ink.fg : ink.teal;
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(q1[0], P(j, Y(b.h))[1]); g.lineTo(q1[0], P(j, Y(b.l))[1]); g.stroke();
      g.beginPath(); g.roundRect(q1[0] - w / 2, q1[1], w, Math.max(w, y2 - q1[1]), w / 2); g.fill();
    }
    g.globalAlpha = 1; hoops(Math.PI / 2, Math.PI * 1.5, 0.28);
    // the ring of rules around the newest bar
    const was = r.pos[i - 1] || 0, rules = was ? r.exit[i] : r.e50[i] > r.e200[i] ? r.long[i] : r.short[i];
    if (o > 0.02) {
      const step = (Math.PI * 2) / rules.length, gap = 0.13;
      rules.forEach((ok, n) => { loop(i, -Math.PI / 2 + n * step + gap, -Math.PI / 2 + (n + 1) * step - gap, 1.16, 16); g.globalAlpha = o * (ok ? 1 : 0.42); g.strokeStyle = ok ? ink.gold : ink.soft; g.lineWidth = ok ? (small ? 4 : 6) : 2; g.stroke(); }); g.globalAlpha = 1;
    }
    // points after fees, on the same clock
    const X = (j) => x0 - (head - j) * ((x0 * 0.98) / N), f = Math.max(1, Math.ceil(head - N)); let m = 5; for (let j = 0; j <= i; j++) m = Math.max(m, Math.abs(r.pnl[j])); const z = H * 0.9, E = (v) => z - (v / m) * H * 0.075;
    g.beginPath(); for (let j = f; j <= i; j++) g.lineTo(X(j), E(r.pnl[j])); g.strokeStyle = ink.gold; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(0, z); g.lineTo(X(i), z); g.strokeStyle = ink.rule; g.lineWidth = 1; g.stroke();
    for (const q of r.trades) {
      if (q.i < a || q.i > i) continue; const [x, y, s] = P(q.i, Y(q.price)), age = head - q.i, R = (small ? 7 : 9) * (o ? Math.max(0.6, s) : 1), al = fade(q.i);
      if (!still && age < 5) { g.globalAlpha = (1 - age / 5) * al; g.strokeStyle = ink.gold; g.lineWidth = 2.5; if (o > 0.5 && q.open) { loop(q.i, 0, Math.PI * 2, 1.16 + age * 0.22, 40); g.stroke(); } g.beginPath(); g.arc(x, y, R + age * 12, 0, 7); g.stroke(); }
      g.globalAlpha = al; g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = q.open ? ink.gold : ink.bg; g.fill(); g.strokeStyle = q.open ? ink.bg : ink.gold; g.lineWidth = 2.5; g.stroke();
      if (q.open) { const d = q.side * R * 0.42; g.beginPath(); g.moveTo(x - R * 0.42, y + d * 0.6); g.lineTo(x, y - d * 0.6); g.lineTo(x + R * 0.42, y + d * 0.6); g.strokeStyle = ink.dark; g.lineWidth = 2; g.stroke(); }
      g.globalAlpha = 1;
    }
    const last = bars[i].c, txt = last.toFixed(1), [lx, ly] = P(i, Y(last)); g.font = '600 13px "Be Vietnam Pro", sans-serif'; const tw = g.measureText(txt).width + 20, tx = Math.min(lx + 12 + D * 0.95, (small ? W - 4 : edge - 14) - tw);
    g.fillStyle = ink.fg; g.beginPath(); g.roundRect(tx, ly - 13, tw, 26, 13); g.fill(); g.fillStyle = ink.bg; g.textBaseline = 'middle'; g.fillText(txt, tx + 10, ly + 1);
  }

  function theme() { const c = getComputedStyle(el), v = (n) => c.getPropertyValue(n).trim(); ink = { fg: v('--fg'), soft: v('--soft'), bg: v('--page'), gold: v('--mark'), teal: v('--teal-t'), rule: v('--rule'), wash: v('--wash'), dark: '#0d2b26' }; dirty = true; }
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); if (!b.width) return; W = b.width; H = b.height; edge = $('.code').offsetLeft; cv.width = Math.round(W * d); cv.height = Math.round(H * d); dirty = true; };
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; dirty = true; }).observe(el);
  win.addEventListener('input', () => { run(); words(); }); $('#st-new').addEventListener('click', () => { seed = Math.floor(Math.random() * 1e9); fresh(); });
  onLang(words); theme(); fresh(); words();
  return { theme, scrub(v) { const n = still ? 1 : v; if (n !== at) { at = n; dirty = true; } }, tick() { if (seen && dirty) draw(); } };
}
