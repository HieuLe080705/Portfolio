// The experience section: one room seen from the back. It holds Hieu alone, then a team of 20, then 300 guests, one figure per person.
// Positions are in metres (x across, y up, z towards the stage). The camera is described by where Hieu stands on the screen, so he never leaves the shot.
import { lang, onLang } from './i18n/index.js';

const clamp = (x) => Math.min(1, Math.max(0, x)), ramp = (p, a, b) => clamp((p - a) / (b - a)), ease = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
const GUESTS = 300, TEAM = 20, MONTHS = 16, GAP = 0.86;
// when each role is on stage, as a share of the scroll, and the months it covers
const ACTS = [{ in: 0.13, out: 0.36, m: [0, 4] }, { in: 0.41, out: 0.62, m: [4, 12] }, { in: 0.67, out: 2, m: [12, 16] }];
const rnd = ((a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(7);

const PAINT = {
  dark: { shirts: ['#2b6a5d', '#3b8070', '#1f564b', '#5b9685'], hair: '#061d19', skin: '#a8b9a4', seat: '#174a41', seatTop: '#22594f', team: ['#c9a239', '#f5c842'], legs: '#1a4d44', shoe: '#0a2621', hi: 'rgb(255 244 205 / .34)' },
  light: { shirts: ['#6d9c8c', '#8db5a5', '#527f72', '#a6c5b7'], hair: '#12382f', skin: '#dcc29b', seat: '#c3d5c6', seatTop: '#d6e3d6', team: ['#e6b93f', '#f5c842'], legs: '#2c5a4f', shoe: '#0d2b26', hi: 'rgb(255 255 255 / .4)' },
};

// a person from behind, feet at 0, one unit is one metre
function person(g, c, shirt) {
  const both = (f) => { f(-1); f(1); };
  g.fillStyle = c.shoe; both((d) => { g.beginPath(); g.ellipse(d * 0.092, -0.045, 0.056, 0.046, 0, 0, 7); g.fill(); });
  g.fillStyle = c.legs; both((d) => { g.beginPath(); g.moveTo(d * 0.172, -0.97); g.bezierCurveTo(d * 0.185, -0.7, d * 0.15, -0.4, d * 0.142, -0.06); g.lineTo(d * 0.048, -0.06); g.bezierCurveTo(d * 0.04, -0.4, d * 0.02, -0.7, d * -0.004, -0.84); g.lineTo(d * -0.004, -0.97); g.fill(); });
  g.strokeStyle = c.skin; g.lineCap = 'round'; g.lineWidth = 0.062; both((d) => { g.beginPath(); g.moveTo(d * 0.222, -1.16); g.quadraticCurveTo(d * 0.252, -0.98, d * 0.226, -0.8); g.stroke(); });
  g.fillStyle = c.skin; g.fillRect(-0.043, -1.54, 0.086, 0.12); both((d) => { g.beginPath(); g.ellipse(d * 0.083, -1.585, 0.014, 0.026, 0, 0, 7); g.fill(); });
  g.fillStyle = shirt; g.beginPath(); g.moveTo(-0.052, -1.475);
  g.bezierCurveTo(-0.09, -1.44, -0.17, -1.44, -0.212, -1.395); g.bezierCurveTo(-0.256, -1.35, -0.262, -1.23, -0.264, -1.11); g.quadraticCurveTo(-0.222, -1.085, -0.183, -1.11); g.quadraticCurveTo(-0.172, -1, -0.182, -0.89);
  g.quadraticCurveTo(0, -0.86, 0.182, -0.89); g.quadraticCurveTo(0.172, -1, 0.183, -1.11); g.quadraticCurveTo(0.222, -1.085, 0.264, -1.11); g.bezierCurveTo(0.262, -1.23, 0.256, -1.35, 0.212, -1.395); g.bezierCurveTo(0.17, -1.44, 0.09, -1.44, 0.052, -1.475); g.quadraticCurveTo(0, -1.45, -0.052, -1.475); g.fill();
}
function head(g, c, hair) {
  g.fillStyle = c.hair; g.beginPath();
  if (hair === 1) { g.moveTo(0, -1.725); g.bezierCurveTo(0.1, -1.725, 0.108, -1.62, 0.108, -1.55); g.bezierCurveTo(0.112, -1.45, 0.128, -1.36, 0.1, -1.29); g.quadraticCurveTo(0, -1.25, -0.1, -1.29); g.bezierCurveTo(-0.128, -1.36, -0.112, -1.45, -0.108, -1.55); g.bezierCurveTo(-0.108, -1.62, -0.1, -1.725, 0, -1.725); }
  else { g.moveTo(0, -1.725); g.bezierCurveTo(0.082, -1.725, 0.1, -1.66, 0.09, -1.59); g.bezierCurveTo(0.083, -1.54, 0.066, -1.505, 0.044, -1.495); g.quadraticCurveTo(0, -1.482, -0.044, -1.495); g.bezierCurveTo(-0.066, -1.505, -0.083, -1.54, -0.09, -1.59); g.bezierCurveTo(-0.1, -1.66, -0.082, -1.725, 0, -1.725); if (hair === 2) { g.moveTo(0.05, -1.745); g.arc(0, -1.745, 0.05, 0, 7); } }
  g.fill(); g.strokeStyle = c.hi; g.globalAlpha = 0.45; g.lineWidth = 0.012; g.lineCap = 'round'; g.beginPath(); g.arc(0, -1.625, 0.074, -2.35, -0.8); g.stroke(); g.globalAlpha = 1;
}
const back = (g, c) => { const k = g.createLinearGradient(0, -0.9, 0, -0.2); k.addColorStop(0, c.seatTop); k.addColorStop(0.35, c.seat); g.fillStyle = k; g.beginPath(); g.roundRect(-0.27, -0.88, 0.54, 0.74, [0.17, 0.17, 0.06, 0.06]); g.fill(); };

export function createRoom(el, still) {
  const $ = (s) => el.querySelector(s), hall = $('.hall'), cv = $('canvas'), g = cv.getContext('2d'), open = $('.open'), screen = $('.screen');
  const acts = [...el.querySelectorAll('.acts-3 > li')].map((li, i) => ({ ...ACTS[i], li, n: li.querySelector('b'), fig: li.querySelector('figure'), crop: li.querySelector('.crop'), o: -1 }));
  let W = 0, H = 0, small = false, at = still ? 1 : 0, dirty = true, seen = false, idle = 0, c, ink = {}, bank = new Map(), folk = [], seats = [], fit, shots, stageX = 0, lamps, months = [];

  // rows of seats either side of a centre aisle; every guest has a seat, every team member a place in the group and a post in the full room
  function plan() {
    const cols = small ? 14 : 26, rows = Math.ceil(GUESTS / cols), dz = small ? 1.02 : 1.2, depth = (rows - 1) * dz, half = (cols / 2) * GAP + 0.75, hz = depth * 0.42; seats = [];
    for (let r = 0, n = 0; r < rows; r++) { const m = Math.min(cols, GUESTS - n); for (let i = 0; i < m; i++, n++) { const side = i < m / 2 ? -1 : 1, k = i < m / 2 ? m / 2 - 1 - i : i - m / 2, x = side * (0.75 + GAP * (k + 0.5)); seats.push({ x, z: depth - r * dz + x * x * (small ? 0.012 : 0.009), r }); } }
    if (!folk.length) {
      for (let i = 0; i < GUESTS; i++) folk.push({ guest: true, a: rnd(), b: rnd(), shirt: Math.floor(rnd() * 4), hair: Math.floor(rnd() * 3), tall: 0.95 + rnd() * 0.1 });
      for (let i = 0; i < TEAM; i++) folk.push({ a: rnd(), b: rnd(), hair: i ? Math.floor(rnd() * 3) : 0, tall: i ? 0.95 + rnd() * 0.08 : 1, me: !i });
    }
    folk.forEach((f, i) => {
      if (f.guest) { const s = seats[i]; Object.assign(f, { x: s.x, z: s.z, from: [Math.sign(s.x) * (half + 3 + f.a * 5), s.z - 1 + f.b * 2], t: clamp(0.72 * (s.r / rows) + 0.28 * f.a) }); return; }
      const k = i - GUESTS; if (!k) { Object.assign(f, { group: [0, hz], post: [0, hz] }); return; }
      // three loose rows around Hieu: 6, 7 with him in the middle, 7
      const line = k <= 6 ? 0 : k <= 12 ? 1 : 2, j = line === 0 ? k - 3.5 : line === 1 ? (k - 7 < 3 ? k - 10 : k - 9) : k - 16, wide = small ? 0.72 : 0.98;
      f.group = [j * wide + (f.a - 0.5) * 0.22, hz + (1 - line) * (small ? 1.5 : 1.25) + (f.b - 0.5) * 0.35]; f.from = [Math.sign(j || 1) * (small ? 5 : 9) + j, f.group[1] + (f.a - 0.5) * 2];
      const s = k % 3, q = Math.floor(k / 3); // aisles left, right and centre
      f.post = s === 2 ? [q % 2 ? 0.18 : -0.18, depth * (0.08 + q * 0.16) + (Math.abs(depth * (0.08 + q * 0.16) - hz) < 0.8 ? 1 : 0)] : [(s ? 1 : -1) * (half - 0.05), depth * (0.06 + q * 0.155)];
    });
    fit = { depth, half, hz, rows };
  }

  // each shot: pixels per metre at Hieu, where the top of his head is, and how high the camera sits
  function frame() {
    const end = Math.max(...acts.map((a) => { const n = a.li.querySelector('.part'); return n.offsetTop + n.offsetHeight; })); // phones: the crowd starts under the longest text
    const box = screen.getBoundingClientRect(), base = hall.getBoundingClientRect(); stageX = box.left - base.left + box.width / 2;
    const lamps0 = box.bottom - base.top + 94, d0 = small ? 15 : 16, f = (W * (small ? 0.98 : 0.9) * d0) / (2 * fit.half), s0 = f / d0, sF = f / (d0 + fit.depth), yN = H * (small ? 0.985 : 0.995), yF = small ? Math.max(H * 0.72, end + 56) : Math.max(H * 0.7, lamps0), up = (yN - yF) / (s0 - sF) + 0.95, sH = f / (d0 + fit.hz), hor = yN - (up - 0.95) * s0;
    const cam = (stageX - W / 2) / (s0 - f / (d0 + fit.depth + 3)), ax = W / 2 + cam * s0;
    fit.f = f; lamps = small ? { y: end + 36, gap: Math.min(24, (W - 70) / 16) } : { y: box.bottom - base.top + 70, gap: box.width / 17 }; const low = (n) => n.offsetTop + n.offsetHeight, from0 = low(open) + 34, r0 = H - from0, r1 = H - end; shots = small
      ? [{ s: Math.min(H * 0.22, r0 * 0.46), x: W * 0.5, y: from0 + r0 * 0.13, up: 2.9 }, { s: r1 * 0.39, x: W * 0.5, y: end + Math.max(52, r1 * 0.28), up: 3.1 }, { s: Math.min(r1 * 0.34, W * 0.18), x: W * 0.5, y: end + Math.max(58, r1 * 0.4), up: 3.6 }]
      : [{ s: H * 0.29, x: W * 0.72, y: H * 0.42, up: 2.7 }, { s: H * 0.158, x: W * 0.6, y: H * 0.69, up: 2.9 }, { s: Math.min(H * 0.15, W * 0.094), x: W * 0.6, y: H * 0.735, up: 3.2 }];
    shots.push({ s: sH, x: ax - cam * sH, y: hor + (up - 1.72) * sH, up });
  }

  const sprite = (kind, ppm, i, hair) => {
    const size = [24, 48, 96, 192, 384, 768, 1536].find((b) => b >= ppm) || 1536, key = `${kind}${size}${i}${hair}`; let s = bank.get(key); if (s) return s;
    s = document.createElement('canvas'); s.width = Math.ceil(0.7 * size); s.height = Math.ceil(1.86 * size); const k = s.getContext('2d'); k.setTransform(size, 0, 0, size, s.width / 2, 1.84 * size);
    if (kind !== 'seat') { const down = kind === 'sit' ? 0.42 : 0; k.translate(0, down); person(k, c, kind === 'sit' || kind === 'walk' ? c.shirts[i] : c.team[i]); k.translate(0, -down); const l = k.createLinearGradient(0, kind === 'sit' ? -1.35 : -1.75, 0, kind === 'sit' ? -0.9 : -1.15); l.addColorStop(0, c.hi); l.addColorStop(1, 'rgb(255 255 255 / 0)'); k.globalCompositeOperation = 'source-atop'; k.fillStyle = l; k.fillRect(-1, -2, 2, 2); k.globalCompositeOperation = 'source-over'; k.translate(0, down); head(k, c, hair); k.translate(0, -down); }
    if (kind === 'seat' || kind === 'sit') { if (kind === 'sit') { k.globalCompositeOperation = 'destination-out'; k.fillRect(-1, -0.6, 2, 1); k.globalCompositeOperation = 'source-over'; } back(k, c); }
    bank.set(key, s); return s;
  };

  function draw(now, ahead) {
    if (!W || !shots) return; if (ahead === undefined) dirty = false;
    const p = ahead ?? at, team = ramp(p, 0.36, 0.52), move = ease(ramp(p, 0.62, 0.76)), fill = ramp(p, 0.68, 0.93), rows = ramp(p, 0.62, 0.74);
    const legs = [ramp(p, 0.05, 0.17), ramp(p, 0.33, 0.47), ramp(p, 0.6, 0.76)], i = legs[2] > 0 ? 2 : legs[1] > 0 ? 1 : 0, k = ease(legs[i]), A = shots[i], B = shots[i + 1];
    const s = Math.exp(mix(Math.log(A.s), Math.log(B.s), k)), up = Math.exp(mix(Math.log(A.up), Math.log(B.up), k)), hx = mix(A.x, B.x, k), top = mix(A.y, B.y, k);
    const f = fit.f, D = f / s, sL = f / (D + fit.depth + 3 - fit.hz), cam = (stageX - hx) / (s - sL), ax = hx + cam * s, hor = top - (up - 1.72) * s, P = (x, y, z) => { const q = f / Math.max(0.2, D + z - fit.hz); return [ax + (x - cam) * q, hor + (up - y) * q, q]; };
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.clearRect(0, 0, W, H); g.textBaseline = 'alphabetic';

    // footlights along the edge of the stage: one lamp for each of the 16 months
    const act = p < 0.38 ? 0 : p < 0.645 ? 1 : 2, m = still ? MONTHS : mix(ACTS[act].m[0], ACTS[act].m[1], act === 0 ? ramp(p, 0.08, 0.38) : act === 1 ? ramp(p, 0.38, 0.645) : ramp(p, 0.645, 0.92)), seenLamps = still ? 1 : ramp(p, 0.09, 0.13);
    const shine = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shine.addColorStop(0, ink.glow); shine.addColorStop(1, ink.none); g.save(); g.translate(stageX, lamps.y); g.scale(lamps.gap * 11, lamps.gap * 1.7); g.globalAlpha = seenLamps * (0.2 + 0.8 * (m / MONTHS)); g.fillStyle = shine; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
    for (let j = 0; j < MONTHS; j++) {
      const u = j - (MONTHS - 1) / 2, x = stageX + u * lamps.gap, y = lamps.y + u * u * 0.09, on = clamp(m - j), r = small ? 2.6 : 3.6;
      g.globalAlpha = seenLamps; g.fillStyle = ink.off; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (on) { g.globalAlpha = on * seenLamps; g.fillStyle = ink.gold; g.beginPath(); g.arc(x, y, r * (1 + 0.5 * on * (1 - clamp(m - j - 1))), 0, 7); g.fill(); }
      if (j === Math.min(MONTHS - 1, Math.floor(m)) && p > 0.1) { g.globalAlpha = ramp(p, 0.1, 0.14); g.fillStyle = ink.fg; g.font = `600 ${small ? 12 : 14}px ${ink.text}`; g.textAlign = 'center'; g.fillText(months[j], x, y - (small ? 11 : 15)); }
    }
    g.globalAlpha = 1;

    // everyone, from the stage backwards
    let guests = 0, crew = 1; const list = [];
    folk.forEach((o, j) => {
      if (o.guest) {
        const r = seats[j].r / fit.rows, show = clamp(rows * 1.6 - r * 0.6), w = clamp((fill - o.t * 0.8) / 0.2); if (w >= 0.96) guests++; if (!show && !w) return;
        if (w >= 1) list.push([o.z, o.x, 'sit', o.shirt, o.hair, 1, 0, o]); else { if (show) list.push([o.z, o.x, 'seat', 0, 0, show, (1 - ease(show)) * -0.5, o]); if (w > 0) { const e = ease(w); list.push([mix(o.from[1], o.z, e) + 0.05, mix(o.from[0], o.x, e), 'walk', o.shirt, o.hair, clamp(w * 5), Math.abs(Math.sin(w * 26)) * 0.03 - ease(ramp(w, 0.85, 1)) * 0.42, o]); } }
        return;
      }
      if (o.me) { list.push([mix(o.group[1], o.post[1], move), o.group[0], 'team', 1, 0, 1, 0, o]); return; }
      const w = clamp((team - o.a * 0.6) / 0.4); if (!w) return; if (w > 0.7) crew++; const e = ease(w), x = mix(mix(o.from[0], o.group[0], e), o.post[0], move), z = mix(mix(o.from[1], o.group[1], e), o.post[1], move), go = (w < 1 ? w * 20 : 0) + (move > 0 && move < 1 ? move * 26 : 0);
      list.push([z, x, 'team', 0, o.hair, clamp(w * 4), Math.abs(Math.sin(go)) * 0.03, o]);
    });
    { const [x, y, q] = P(0, 0, fit.hz), one = 1 - ramp(p, 0.36, 0.5); if (one) { g.save(); g.translate(x, y); g.scale(q * 1.7, q * 1.7 * clamp(up / D)); g.globalAlpha = one; g.fillStyle = shine; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); g.globalAlpha = 1; } } // he starts alone in one pool of light
    list.sort((a, b) => b[0] - a[0]);
    for (const [z, x, kind, shirt, hair, o, y, who] of list) {
      const sway = still || kind === 'seat' ? 0 : Math.sin(now * (0.7 + who.b * 0.5) + who.a * 40) * 0.008, [sx, sy, q] = P(x + sway, 0, z), hgt = q * (kind === 'seat' ? 1 : who.tall); if (sx < -q || sx > W + q || q > 4000) continue;
      if (kind === 'team') { g.globalAlpha = 0.3 * o; g.fillStyle = ink.shade; g.beginPath(); g.ellipse(sx, sy, q * 0.3, q * 0.3 * clamp((up / D) * 0.45), 0, 0, 7); g.fill(); }
      const b = sprite(kind, hgt * (cv.width / W), shirt, hair), bh = hgt * 1.86, bw = hgt * 0.7; g.globalAlpha = o; g.drawImage(b, sx - bw / 2, sy - y * q - hgt * 1.84, bw, bh);
    }
    g.globalAlpha = 1;
    if (!still && ahead === undefined) page(p, crew, guests);
  }

  // words and pictures: one role at a time. A new photo opens like an iris over the last one, and each is larger than the one before.
  function page(p, crew, guests) {
    const o0 = 1 - ramp(p, 0.06, 0.115); if (open.o !== o0) { open.o = o0; open.style.opacity = o0; open.style.visibility = o0 ? 'visible' : 'hidden'; open.style.transform = `translateY(${(o0 - 1) * 60}px)`; }
    acts.forEach((a, i) => {
      const on = ramp(p, a.in, a.in + 0.045), off = ramp(p, a.out, a.out + 0.04), o = on * (1 - off), iris = ease(ramp(p, a.in - 0.02, a.in + 0.07)), gone = i < 2 && p > acts[i + 1].in + 0.072;
      if (a.o !== o) { a.o = o; a.li.style.setProperty('--o', o); a.li.style.setProperty('--y', `${(1 - ease(on)) * 46 - ease(off) * 46}px`); a.li.classList.toggle('on', o > 0); }
      const key = gone ? -1 : iris; if (a.key !== key) { a.key = key; a.fig.style.visibility = key > 0 ? 'visible' : 'hidden'; if (key > 0) { a.crop.style.clipPath = `circle(${(iris * 72).toFixed(2)}% at 50% 50%)`; a.crop.style.setProperty('--z', 1.22 - 0.22 * iris); } }
    });
    const put = (n, v) => { if (n.textContent !== v) n.textContent = v; }; put(acts[1].n, String(crew)); put(acts[2].n, String(guests));
  }

  // rehearsal: while the section is still off screen, spare moments draw the whole scroll once, so every figure is ready before the visitor arrives
  const spare = window.requestIdleCallback || ((f) => setTimeout(f, 60)); let take = 0;
  const rehearse = () => { if (still) return; const mine = ++take; let i = 0; const next = () => { if (mine !== take || seen || i > 50) return; draw(0, i++ / 50); spare(next); }; spare(next); };
  const words = () => { const f = new Intl.DateTimeFormat(lang.html, { month: 'short', year: 'numeric', timeZone: 'UTC' }); if (W) requestAnimationFrame(() => { frame(); dirty = true; }); months = Array.from({ length: MONTHS }, (_, i) => f.format(Date.UTC(2023, 9 + i, 15))); ink.text = getComputedStyle(el).fontFamily; dirty = true; };
  function theme() { const s = getComputedStyle(el), v = (n) => s.getPropertyValue(n).trim(), light = document.documentElement.dataset.theme === 'light'; c = PAINT[light ? 'light' : 'dark']; ink = { ...ink, fg: v('--fg'), gold: v('--mark'), off: light ? '#b3c8b8' : '#2c5f54', glow: light ? 'rgb(245 200 66 / .5)' : 'rgb(245 200 66 / .3)', none: 'rgb(245 200 66 / 0)', shade: light ? '#0d2b26' : '#03110f' }; bank.clear(); dirty = true; rehearse(); }
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, b.width < 768 ? 1.75 : 2); if (!b.width) return; W = b.width; H = b.height; small = W < 768 || W / H < 0.95; cv.width = Math.round(W * d); cv.height = Math.round(H * d); bank.clear(); plan(); frame(); dirty = true; rehearse(); };
  theme(); onLang(words); words(); new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; dirty = true; }).observe(hall);
  document.fonts.ready.then(() => { if (W) { frame(); dirty = true; } });
  const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); el.querySelectorAll('.crop img').forEach((im) => { im.loading = 'eager'; im.decode().catch(() => {}); }); }, { rootMargin: '250% 0px' }); near.observe(hall); // the photos are decoded before their turn
  if (still) hall.classList.add('flat');
  return { theme, scrub(v) { if (!still && v !== at) { at = v; dirty = true; } }, tick(now) { if (seen && (dirty || (!still && ++idle % 3 === 0))) draw(now); } };
}
