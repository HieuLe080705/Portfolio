// Project visuals, drawn on a 2D canvas. Used by the looping card videos and, faster, by the opening film.
// Every figure on screen comes from the project write-ups. Paths marked "simulated" are generated here.
import charts from '../src/data/charts.json';
import { createMarket } from '../src/market.js';
export const C = { ink: '#07211d', pale: '#eef4e9', soft: '#9fbcae', moss: '#5f9c87', deep: '#1c4a40', gold: '#f5c842' };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
export const out = (t) => 1 - Math.pow(1 - cl(t), 4), io = (t) => { t = cl(t); return t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2; };
const rand = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const font = (px, w = 700, st = 100) => `${w} ${px}px "Archivo Variable"`;
const text = (g, s, x, y, px, col = C.pale, al = 'left', w = 700) => { g.font = font(px, w); g.fillStyle = col; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
const body = (g, s, x, y, px, col = C.soft, al = 'left') => { g.font = `500 ${px}px "Be Vietnam Pro"`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
const dot = (g, x, y, r, col, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r * 4); q.addColorStop(0, col); q.addColorStop(0.2, col + '66'); q.addColorStop(1, col + '00'); g.globalAlpha = a * 0.7; g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 4, 0, TAU); g.fill(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
const ground = (g, w, h, a = '#114037', b = C.ink) => { const q = g.createRadialGradient(w * 0.62, h * 0.35, 0, w * 0.6, h * 0.4, w * 0.8); q.addColorStop(0, a); q.addColorStop(1, b); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, w, h); };
const line = (g, pts, col, lw, a = 1) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.globalAlpha = 1; };
const num = (v, d = 2) => v.toFixed(d);

// 1. price today against the value we worked out
function valuation(g, w, h, t, e, o) {
  const x0 = w * 0.08, x1 = w * 0.92, Y = (v) => mix(h * 0.86, h * 0.2, (v - 135) / 75), k = io(e / 1.7) * (1 - o), n = 90;
  g.lineWidth = 1; for (let v = 140; v <= 200; v += 10) { g.globalAlpha = 0.18 * (1 - o); g.fillStyle = C.soft; g.fillRect(x0, Y(v), x1 - x0, 1.5); } g.globalAlpha = 1;
  const P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, s = u * u * (3 - 2 * u); return [mix(x0, x1 - w * 0.06, u), Y(150 + 50 * s)]; }), m = Math.max(1, Math.floor(k * n)), S = P.slice(0, m + 1), L = S[S.length - 1];
  const q = g.createLinearGradient(0, Y(200), 0, Y(150)); q.addColorStop(0, C.gold + '88'); q.addColorStop(1, C.gold + '05'); g.fillStyle = q; g.beginPath(); g.moveTo(x0, Y(150)); S.forEach((p) => g.lineTo(...p)); g.lineTo(L[0], Y(150)); g.fill();
  for (let i = 0; i < 46; i++) { const u = (rand(i) + t * (0.1 + rand(i, 2) * 0.12)) % 1; if (u * n > m) continue; const p = P[Math.floor(u * n)]; dot(g, p[0], mix(Y(150), p[1], rand(i, 4)), 2.2, C.gold, 0.7 * (1 - o)); }
  line(g, [[x0, Y(150)], [x1, Y(150)]], C.pale, 3, 0.75 * (1 - o)); line(g, S, C.gold, 9); dot(g, ...L, 13 + 3 * Math.sin(t * 5), C.gold, k > 0.02 ? 1 : 0);
  const a = cl(e * 2 - 0.2) * (1 - o); g.globalAlpha = a; text(g, 'VND150,000', x0, Y(150) + h * 0.075, h * 0.052); g.globalAlpha = cl(e * 2 - 2.6) * (1 - o); text(g, 'VND200,000', x1 - w * 0.06, Y(200) - h * 0.06, h * 0.07, C.gold, 'right'); g.globalAlpha = 1;
}
// 2. return against cost of capital, on one dial
function dial(g, w, h, t, e, o) {
  const cx = w / 2, cy = h * 0.66, R = Math.min(w * 0.36, h * 0.56), A = (v) => Math.PI + (v / 30) * Math.PI, k = io((e - 0.25) / 1.7) * (1 - o), v = mix(7.13, 25.06, k), a = cl(e * 3) * (1 - o);
  for (let i = 0; i <= 60; i++) { const q = A(i / 2), big = i % 10 === 0, on = i / 2 >= 7.13 && i / 2 <= v; g.strokeStyle = on ? C.gold : C.moss; g.globalAlpha = (on ? 1 : 0.5) * a; g.lineWidth = big ? 5 : 3; g.beginPath(); const r0 = R * (big ? 0.86 : 0.9); g.moveTo(cx + Math.cos(q) * r0, cy + Math.sin(q) * r0); g.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); g.stroke(); }
  g.globalAlpha = a; g.lineCap = 'butt'; g.strokeStyle = C.deep; g.lineWidth = R * 0.2; g.beginPath(); g.arc(cx, cy, R * 0.7, A(0), A(7.13)); g.stroke();
  const q = g.createLinearGradient(cx - R, 0, cx + R, 0); q.addColorStop(0.2, C.gold + '55'); q.addColorStop(1, C.gold); g.strokeStyle = q; g.beginPath(); g.arc(cx, cy, R * 0.7, A(7.13), A(Math.max(7.14, v))); g.stroke();
  for (let i = 0; i < 40; i++) { const u = (rand(i) + t * 0.2 * (0.6 + rand(i, 1))) % 1, ang = A(mix(7.13, v, u)), r = R * (0.62 + rand(i, 2) * 0.16); dot(g, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2.4, C.pale, 0.6 * a * Math.sin(u * Math.PI)); }
  const n = A(v); line(g, [[cx + Math.cos(n) * R * 0.12, cy + Math.sin(n) * R * 0.12], [cx + Math.cos(n) * R * 0.97, cy + Math.sin(n) * R * 0.97]], C.pale, 6, a); dot(g, cx, cy, 11, C.pale, a);
  g.globalAlpha = a; const c0 = A(7.13); body(g, 'Cost of capital', cx + Math.cos(c0) * R * 1.08, cy + Math.sin(c0) * R * 1.08 - h * 0.052, h * 0.036, C.soft, 'right'); text(g, '7.13%', cx + Math.cos(c0) * R * 1.08, cy + Math.sin(c0) * R * 1.08, h * 0.052, C.pale, 'right'); text(g, `${num(v)}%`, cx, cy + h * 0.17, h * 0.125, C.gold, 'center', 800); body(g, 'Internal rate of return', cx, cy + h * 0.235, h * 0.036, C.soft, 'center'); g.globalAlpha = 1;
}
// 3. three bond portfolios paying the same bill. The third needs about AUD2m less
function bonds(g, w, h, t, e, o) {
  const N = 22, bw = w * 0.17, base = h * 0.8, dh = h * 0.026;
  // one disc is AUD2m, so a full stack would be about 120 discs. Only the top is drawn, and the lower discs fade out
  [0, 1, 2].forEach((c) => {
    const x = w * (0.2 + c * 0.3), top = c === 2 ? N - 1 : N; for (let i = 0; i < N; i++) {
      const k = out((e - c * 0.18 - i * 0.045) / 0.6), z = cl(o * 1.8 - (N - i) * 0.03), y = base - i * dh - (1 - k) * h * 0.7 - z * h * 0.5, miss = i >= top, lit = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.45 + c); g.globalAlpha = k * (1 - z) * cl(0.06 + i * 0.13);
      if (miss) { g.setLineDash([9, 8]); g.strokeStyle = C.gold; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, bw / 2, dh * 0.95, 0, 0, TAU); g.stroke(); g.setLineDash([]); continue; }
      g.fillStyle = c === 2 ? C.gold : C.moss; g.beginPath(); g.ellipse(x, y + dh * 0.62, bw / 2, dh * 0.95, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(7,33,29,.45)'; g.fill(); g.fillStyle = c === 2 ? '#ffd968' : '#8fc3b0'; g.globalAlpha *= 0.72 + 0.28 * lit; g.beginPath(); g.ellipse(x, y, bw / 2, dh * 0.95, 0, 0, TAU); g.fill();
    }
    g.globalAlpha = cl(e - 0.4) * (1 - o); body(g, ['Low coupon', 'High coupon', 'High yield'][c], x, base + h * 0.115, h * 0.04, C.soft, 'center');
  });
  g.globalAlpha = cl(e * 1.4 - 1.9) * (1 - o); text(g, 'AUD2m less', w * 0.8, base - N * dh - h * 0.06, h * 0.06, C.gold, 'center'); g.globalAlpha = cl(e - 1.2) * (1 - o) * 0.9; body(g, 'One disc is about AUD2m. Top of each stack.', w * 0.5, base + h * 0.175, h * 0.03, C.soft, 'center'); g.globalAlpha = 1;
}
// 4. two markets, two results, each beside its benchmark
function race(g, w, h, t, e, o) {
  const zero = h * 0.47, s = h * 0.075, D = [[2.34, 0.41, 'Rising market'], [-3.28, -4.62, 'Falling market']];
  g.globalAlpha = 0.6 * (1 - o); g.fillStyle = C.soft; g.fillRect(w * 0.07, zero - 1, w * 0.86, 2.5);
  D.forEach(([a, b, name], j) => [a, b].forEach((v, i) => {
    const k = out((e - 0.15 - j * 0.45 - i * 0.12) / 1.1) * (1 - io(o * 1.3)), x = w * (0.12 + j * 0.43 + i * 0.17), bw = w * 0.14, y = zero - v * s * k, q = g.createLinearGradient(0, zero, 0, y); const col = i ? C.moss : C.gold; q.addColorStop(0, col + '44'); q.addColorStop(1, col); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(x, Math.min(zero, y), bw, Math.abs(y - zero));
    g.save(); g.beginPath(); g.rect(x, Math.min(zero, y), bw, Math.abs(y - zero)); g.clip(); const p = (t * 0.45 + i * 0.3) % 1.4 - 0.2, yy = mix(zero, y, p); g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.fillRect(x, yy - 5, bw, 10); g.restore();
    g.globalAlpha = cl(k * 2 - 0.6); text(g, `${v > 0 ? '+' : '-'}${num(Math.abs(v) * k)}%`, x + bw / 2, v > 0 ? y - h * 0.03 : y + h * 0.07, h * 0.056, i ? C.pale : C.gold, 'center');
    g.globalAlpha = cl(e * 2 - 1) * (1 - o); body(g, i ? 'Benchmark' : 'Portfolio', x + bw / 2, v > 0 ? zero + h * 0.06 : zero - h * 0.035, h * 0.034, C.soft, 'center');
  })); g.globalAlpha = 1;
}
// 5. simulated one-day losses, scaled so that the worst 1% begins at 4.21%
const WALK = Array.from({ length: 220 }, (_, i) => { const S = 48, r = [0]; for (let j = 1; j <= S; j++) r.push(r[j - 1] + (rand(i, j) + rand(i, j + 60) + rand(i, j + 120) - 1.5) / Math.sqrt(S / 4)); return r; });
const LIM = (() => { const e = WALK.map((r) => r[48]).sort((a, b) => a - b); return e[2]; })();
function risk(g, w, h, t, e, o) {
  const x0 = w * 0.06, x1 = w * 0.72, cy = h * 0.42, s = (h * 0.36) / Math.abs(LIM), k = io((e - 0.1) / 1.9), y99 = cy - LIM * s;
  WALK.forEach((r, i) => { const bad = r[48] <= LIM, n = cl(k * 1.35 - rand(i, 9) * 0.35) * 48, m = Math.floor(n); if (m < 1) return; const P = []; for (let j = 0; j <= m; j++) P.push([mix(x0, x1, j / 48), cy - r[j] * s]); line(g, P, bad ? C.gold : '#9fd3c0', bad ? 4 : 1.6, (bad ? 1 : 0.22) * (1 - o)); if (n < 48) dot(g, ...P[m], bad ? 5 : 2, bad ? C.gold : C.pale, 0.8 * (1 - o)); });
  const B = 26, H = Array(B).fill(0); WALK.forEach((r) => { H[Math.round(cl((r[48] / Math.abs(LIM) + 1.3) / 2.6) * (B - 1))]++; }); const mx = Math.max(...H), a = cl(e - 1.4) * (1 - o);
  H.forEach((n, i) => { const v = (i / (B - 1)) * 2.6 - 1.3, y = cy - v * Math.abs(LIM) * s, l = (n / mx) * w * 0.2 * out((e - 1.4) / 1) * (1 - o); g.globalAlpha = 0.95; g.fillStyle = v <= -0.98 ? C.gold : C.moss; g.fillRect(x1 + w * 0.02, y - h * 0.0125, l, h * 0.02); });
  g.setLineDash([14, 10]); line(g, [[x0, y99], [w * 0.95, y99]], C.gold, 3, a); g.setLineDash([]); g.globalAlpha = a; text(g, '-4.21%', x0, y99 + h * 0.085, h * 0.07, C.gold); body(g, 'one-day loss, 99% confidence', x0, y99 + h * 0.14, h * 0.036); g.globalAlpha = 1;
}
// 6. fifteen years of gold wound into a spiral, one turn per year
function gold(g, w, h, t, e, o) {
  const cx = w * 0.42, cy = h * 0.52, R = h * 0.43, G = charts.gold, M = 189, V = (m) => G[Math.round((m / (M - 1)) * (G.length - 1))], rot = t * 0.05, P = (m, v) => { const a = (m / 12) * TAU - Math.PI / 2 + rot, r = R * (0.16 + 0.84 * (v / 4200)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }, k = io(e / 2.6) * M * (1 - io(o)), f = io((e - 2.3) / 1.2) * 24 * (1 - o);
  for (let i = 1; i <= 4; i++) { g.globalAlpha = 0.22; g.strokeStyle = C.soft; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R * (0.16 + 0.84 * (i * 1000 / 4200)), 0, TAU); g.stroke(); }
  for (let m = 1; m < k; m++) { const u = m / M, a = V(m - 1), b = V(m); line(g, [0, 0.25, 0.5, 0.75, 1].map((q) => P(m - 1 + q, mix(a, b, q))), u > 0.9 ? C.gold : '#8fc3b0', mix(2.5, 8, u * u), mix(0.45, 1, u)); }
  if (k > 1 && k < M - 1) dot(g, ...P(Math.floor(k), V(Math.floor(k))), 9, C.pale);
  for (const [end, col] of [[4125.95, C.pale], [4043.75, C.gold]]) { const Q = []; for (let m = 0; m <= f; m += 0.1) Q.push(P(M - 1 + m, mix(3691.52, end, m / 24))); if (Q.length > 1) { line(g, Q, col, col === C.pale ? 3 : 8); dot(g, ...Q[Q.length - 1], 9 + 2 * Math.sin(t * 5), col); } }
  const a = cl(e - 2.6) * (1 - o) * (w / h > 1.4 ? 1 : 0); g.globalAlpha = a; text(g, 'USD 4,044', w * 0.95, h * 0.45, h * 0.075, C.gold, 'right'); body(g, 'September 2027', w * 0.95, h * 0.51, h * 0.038, C.soft, 'right'); g.globalAlpha = cl(e) * (1 - o); body(g, 'One turn, one year', w * 0.95, h * 0.92, h * 0.036, C.soft, 'right'); g.globalAlpha = 1;
}
// 7. the bot's channel on a simulated market
let MK = null; const marketAt = (n) => { if (!MK || MK.n > n) MK = { m: createMarket(25), n: 0 }; while (MK.n < n) { MK.m.step(); MK.n++; } return MK.m; };
function bot(g, w, h, t, e, o) {
  const m = marketAt(1500 + Math.floor(t * 100)), n = 54, bars = m.bars.slice(-n), i0 = m.bars.length - n; let hi = -1e9, lo = 1e9; bars.forEach((b) => { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); }); const pad = (hi - lo) * 0.18; hi += pad; lo -= pad;
  const X = (i) => w * 0.05 + (i + 0.5) * (w * 0.9 / n), Y = (p) => mix(h * 0.9, h * 0.1, (p - lo) / (hi - lo)), U = [], D = [], k = io(e / 1.4) * n * (1 - o);
  bars.forEach((b, i) => { const s = m.bars.slice(Math.max(0, i0 + i - 20), i0 + i); U.push([X(i), Y(Math.max(...s.map((q) => q.h)))]); D.push([X(i), Y(Math.min(...s.map((q) => q.l)))]); });
  const c = Math.floor(k); if (c > 1) { g.globalAlpha = 0.16; g.fillStyle = C.gold; g.beginPath(); U.slice(0, c).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); D.slice(0, c).reverse().forEach((p) => g.lineTo(...p)); g.fill(); line(g, U.slice(0, c), C.gold, 3, 0.9); line(g, D.slice(0, c), C.gold, 3, 0.9); }
  bars.forEach((b, i) => { if (i > k) return; const up = b.c >= b.o, z = out(k - i); g.globalAlpha = z; g.fillStyle = up ? C.pale : C.moss; const x = X(i), bw = w * 0.9 / n * 0.62; g.fillRect(x - 1.2, Y(b.h), 2.4, Y(b.l) - Y(b.h)); g.fillRect(x - bw / 2, Math.min(Y(b.o), Y(b.c)), bw, Math.max(3, Math.abs(Y(b.o) - Y(b.c)))); }); g.globalAlpha = 1;
  const n0 = bars[0].n; m.fills.forEach((f) => { const i = f.n - n0; if (f.who !== 'bot' || i < 0 || i >= k) return; g.save(); g.translate(X(i), Y(f.price)); g.rotate(Math.PI / 4); g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 3; g.fillRect(-11, -11, 22, 22); g.strokeRect(-11, -11, 22, 22); g.restore(); });
  g.globalAlpha = cl(e) * (1 - o); body(g, 'Simulated market', w * 0.95, h * 0.075, h * 0.034, C.soft, 'right'); g.globalAlpha = 1;
}
export const LOOPS = { 'fpt-company-valuation': valuation, 'olam-agri-acquisition': dial, 'government-bond-trading': bonds, 'equity-portfolio-management': race, 'us-equity-risk-management': risk, 'xau-usd-forecasting': gold, quantvn: bot };
export const LOOP = 7; // seconds
export function draw(g, id, w, h, t, { bg = true, enter = t, leave = cl((t - (LOOP - 0.7)) / 0.7) } = {}) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h); if (bg) ground(g, w, h);
  const vh = Math.min(h, w / 1.32); g.setTransform(1, 0, 0, 1, 0, (h - vh) / 2); LOOPS[id](g, w, vh, t, enter, io(leave)); g.setTransform(1, 0, 0, 1, 0, 0); } // tall panels keep the chart's own shape
