// The 3D world: 2,696 pieces, one per Long Châu pharmacy, that rebuild into every scene.
// Pure function of state, so the website (scroll) and the Remotion film (frames) share it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import stores from './data/stores.json';
import charts from './data/charts.json';
import portrait from './data/portrait.json';
import { BARS, SNAP } from './market.js';
import { createGeo, LIGHT, HN, CITY, MID, mapAt, dayable, setDay } from './geo.js';
import { createSatellite, createCryostat } from './models.js';

const N = stores.lc.length;
const PALE = new THREE.Color('#e9f0e3'), GOLD = new THREE.Color('#f5c842'), MOSS = new THREE.Color('#6fa08c'), DEEP = new THREE.Color('#2c6a5a');
const FOV = 32, TAN = Math.tan((FOV * Math.PI) / 360);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const rand = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export const GROUND = ['#0b2a26', '#103c34', '#0c312c', '#14493c', '#0f3a37', '#0b3036', '#1a4a3b', '#e4ebe1', '#0a2421'];
// the website's two themes: dark stays dark all the way, light is the same day in pale mint
export const GROUNDS = { dark: GROUND.map((c, i) => (i === 7 ? '#0c2f2a' : c)), light: ['#e6efe3', '#dbe9dd', '#e2ece0', '#d6e6d6', '#e0eae2', '#dce8e6', '#e4ecd9', '#eaf1e7', '#dfeadf'] };
const TONES = { dark: ['#e9f0e3', '#f5c842', '#6fa08c', '#2c6a5a', '#173f3c', '#4f9682', '#5aa28f'], light: ['#1b5043', '#e6a812', '#5c9482', '#a4c2b3', '#bed0c5', '#3f8a76', '#86b0a0'] };

// ---------- formations: each returns { p, s, c } typed arrays
const blank = () => ({ p: new Float32Array(N * 3), s: new Float32Array(N * 3), c: new Float32Array(N * 3) });
const put = (f, i, x, y, z, sx, sy, sz, col) => {
  f.p.set([x, y, z], i * 3); f.s.set([sx, sy, sz], i * 3); f.c.set([col.r, col.g, col.b], i * 3);
};

function scatter() {
  const f = blank();
  for (let i = 0; i < N; i++) {
    const cx = (i % 52) - 25.5, cz = Math.floor(i / 52) - 25.5;
    put(f, i, cx * 0.42, 0.03, cz * 0.34 - 1, 0.1, 0.05, 0.1, DEEP);
  }
  return f;
}

function nameplate(compact) {
  const rows = compact ? ['HIEU', 'LE'] : ['HIEU  LE'];
  const cv = document.createElement('canvas'), W = 2600, H = compact ? 1000 : 400;
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.font = '900 380px "Archivo Variable", Archivo, Arial, sans-serif'; g.textBaseline = 'alphabetic';
  // letters are placed one by one: tight kerning would fuse the L and E once they are built from tiles
  rows.forEach((r, k) => { let x = 20; for (const ch of r) { g.fillText(ch, x, 330 + k * 340); x += ch === ' ' ? 62 : g.measureText(ch).width + 20; } });
  const px = g.getImageData(0, 0, W, H).data;
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cells = (step) => {
    const out = [];
    for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) if (px[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 128) out.push([x, y]);
    return out;
  };
  let lo = 2, hi = 40;
  for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; cells(m).length >= N ? (lo = m) : (hi = m); }
  const list = cells(lo), f = blank(), width = compact ? 5.2 : 10.4, u = width / (x1 - x0), t = lo * u;
  // the few cells beyond 2,696 are dropped evenly so no letter loses an edge
  const extra = list.length - N, drop = new Set();
  for (let k = 0; k < extra; k++) drop.add(Math.floor(((k + 0.5) / extra) * list.length));
  list.filter((_, i) => !drop.has(i)).slice(0, N).forEach(([x, y], i) => {
    const d = 0.34 + rand(i) * 0.5;
    put(f, i, (x - (x0 + x1) / 2) * u, (y1 - y) * u, d / 2 - 0.3, t * 0.9, t * 0.9, d, PALE);
  });
  f.height = (y1 - y0) * u;
  return f;
}

const geo = (lon, lat, k, c) => [(lon - c.lon) * Math.cos((16 * Math.PI) / 180) * k, -(lat - c.lat) * k];

// on the map and in the city the pieces shrink to dots: the light itself is drawn in geo.js
function map() {
  const f = blank();
  stores.lc.forEach(([lon, lat], i) => { const [x, z] = geo(lon, lat, 0.82, MID); put(f, i, x, 0.02, z, 0.022, 0.022, 0.022, MOSS); });
  return f;
}
function city() {
  const f = blank();
  stores.lc.forEach(([lon, lat, alone], i) => {
    let [x, z] = geo(lon, lat, CITY, HN); const d = Math.hypot(x, z), out = d > 14, s = out ? 0 : 0.085;
    if (d > 26) { x *= 40 / d; z *= 40 / d; }
    put(f, i, x, 0.045, z, s, s, s, alone ? GOLD : PALE);
  });
  return f;
}
// a disc of 2,696 seeds, equal area each: the gold core is exactly the share of stores that stand alone
const DISC = { y: 2.42, r: 2.3 };
function disc() {
  const f = blank(), total = stores.lc.filter((r) => r[2]).length; let a = 0, b = total;
  stores.lc.forEach((r, i) => {
    const n = r[2] ? a++ : b++, q = Math.sqrt((n + 0.5) / N), th = n * 2.399963, gold = !!r[2], s = gold ? 0.082 : 0.062;
    put(f, i, Math.cos(th) * q * DISC.r * (gold ? 1 : 1.05), DISC.y + Math.sin(th) * q * DISC.r * (gold ? 1 : 1.05), gold ? 0.5 * (1 - Math.pow(q / 0.76, 2)) : -0.12 - (q - 0.76) * 0.9, s, s, s, gold ? GOLD : MOSS);
  });
  return f;
}
export const HIST_W = 0.5;
function hist() {
  const f = blank(), h = charts.hist, sum = h.reduce((a, b) => a + b), g = 0.12;
  let i = 0, acc = 0;
  h.forEach((n, b) => {
    acc += n; const end = b === h.length - 1 ? N : Math.round((acc / sum) * N);
    for (let k = 0; i < end; i++, k++) {
      const layer = Math.floor(k / 12), q = k % 12;
      put(f, i, (b - 10) * HIST_W + ((q % 4) - 1.5) * g, (layer + 0.5) * g, (Math.floor(q / 4) - 1) * g, 0.118, 0.118, 0.118, b < 3 ? GOLD : PALE);
    }
  });
  return f;
}
export const BOT_W = 12.4;
const botY = (v) => 0.05 + (v / 170) * 4.1;
function bot() {
  const f = blank(), tone = new THREE.Color(), n = 337, w = BOT_W / n, e = charts.equity;
  for (let i = 0; i < N; i++) {
    const x = i % n, r = Math.floor(i / n), v = Math.max(0, e[Math.round((x / (n - 1)) * (e.length - 1))]), h = botY(v);
    put(f, i, (x + 0.5) * w - BOT_W / 2, h, (r - 3.5) * 0.17, 0.05, 0.05, 0.05, tone.copy(r === 7 ? MOSS : DEEP).lerp(PALE, (r === 7 ? 0.95 : 0.5) * Math.pow(x / n, 1.3)).multiplyScalar(0.9 + rand(x, 9) * 0.16));
  }
  return f;
}
const GW = 12, GU = GW / 214, goldY = (v) => (v / 4200) * 4;
function goldF() {
  const f = blank(), tone = new THREE.Color(), g = charts.gold;
  let i = 0;
  for (let m = 0; m < 189; m++) for (let r = 0; r < 12; r++, i++) {
    const h = goldY(g[Math.round((m / 188) * (g.length - 1))]);
    put(f, i, m * GU - GW / 2, h, (r - 5.5) * 0.13, 0.066, 0.066, 0.066, tone.copy(r === 11 ? PALE : MOSS).multiplyScalar(r === 11 ? 0.62 + 0.36 * (m / 188) + rand(m, 9) * 0.05 : 0.9));
  }
  // endpoints are the reported forecasts; the path between them is drawn straight
  for (const [end, side] of [[4043.75, 1], [4125.95, -1]]) for (let m = 0; m < 24; m++) for (let r = 0; r < 8; r++, i++) {
    const t = m / 23, h = goldY(mix(3691.52, end, t));
    put(f, i, (189 + m) * GU - GW / 2, h, side * (0.4 + t * 0.75) + (r - 3.5) * 0.1, 0.066, 0.066, 0.066, side > 0 ? GOLD : PALE);
  }
  for (; i < N; i++) put(f, i, GW / 2, 0, 0, 0, 0, 0, GOLD);
  return f;
}
function burst() {
  const f = blank();
  for (let i = 0; i < N; i++) {
    const a = rand(i) * 6.283, r = 5 + rand(i, 2) * 9;
    put(f, i, Math.cos(a) * r, 2 + (rand(i, 3) - 0.3) * 9, Math.sin(a) * r * 0.6 + 3, 0, 0, 0, PALE);
  }
  return f;
}
// ---------- the live market: 64 bars x 40 price rows of resting orders, with a candle in front of each bar
const ROWS = 40, CW = BOT_W / BARS, CH = 0.108, COAL = new THREE.Color('#173f3c'), BOOK = new THREE.Color('#4f9682'), FALL = new THREE.Color('#5aa28f'), tone2 = new THREE.Color();
export const marketY = (view, price, k = 1) => { const lo = mix(view.plo, view.lo, k), sp = mix(view.pspan, view.span, k); return ((price - lo) / sp) * ROWS * CH; };
function liveWall(f, m) {
  const { view, bars } = m, k = m.alpha, lo = mix(view.plo, view.lo, k), sp = mix(view.pspan, view.span, k), rowT = sp / ROWS, fr = m.frac;
  const now = { ...m.bar, snap: m.snap() }, from = bars.length - (BARS - 1);
  for (let i = 0; i < N; i++) {
    // same left-to-right order as the backtest ridge, so columns turn into columns
    const q = (i % 337) * 8 + Math.floor(i / 337), c = Math.floor(q / 42), r = q % 42;
    if (c >= BARS) { put(f, i, BOT_W / 2, 0, 0, 0, 0, 0, GOLD); continue; }
    const b = c === BARS - 1 ? now : bars[from + c], edge = c === 0 ? 1 - fr : c === BARS - 1 ? Math.min(1, fr * 5) : 1, x = (c + 1 - fr) * CW - BOT_W / 2;
    if (r < ROWS) {
      const a = Math.round(lo + r * rowT) - b.snap.base, z = Math.round(lo + (r + 1) * rowT) - b.snap.base; let sum = 0;
      for (let t = Math.max(0, a); t < Math.min(SNAP * 2 + 1, z); t++) sum += b.snap.q[t];
      const h = clamp(sum / (rowT * 46)), d = CH * (sum ? 0.2 + 0.66 * Math.pow(h, 0.8) : 0.16) * edge;
      put(f, i, x, (r + 0.5) * CH, h * 0.75 - 0.7, d, d, d, sum ? tone2.copy(COAL).lerp(BOOK, 0.1 + 0.9 * h) : COAL);
    } else {
      const up = b.c >= b.o, wick = r === 41, hi = wick ? b.h : Math.max(b.o, b.c), low = wick ? b.l : Math.min(b.o, b.c);
      const y0 = ((low - lo) / sp) * ROWS * CH, h = Math.max(0.03, ((hi - low) / sp) * ROWS * CH), w = (wick ? 0.03 : CW * 0.66) * edge;
      put(f, i, x, y0 + h / 2, 0.42, w, h, wick ? 0.03 : 0.15, up ? PALE : FALL);
    }
  }
}
// ---------- the quantum field: 64 spokes, one per position of the walker. Height is probability. The same 64 columns become the 64 bars of the market.
const QC = { x: 0, z: 0 };
function quantumField(f, qs, t) {
  const cl = qs.collapse, e = cl * cl * (3 - 2 * cl);
  for (let i = 0; i < N; i++) {
    const n = (i % 337) * 8 + Math.floor(i / 337), c = Math.floor(n / 42), r = n % 42; if (c >= 64) { put(f, i, 0, 0, 0, 0, 0, 0, GOLD); continue; }
    const p = qs.p[c], me = c === qs.pick, a = ((c - 32) / 64) * 6.2832 + Math.PI / 2, u = r / 41, rad = 0.85 + u * 2.6;
    const env = Math.exp(-Math.pow((u - 0.42) * 2.5, 2)), wave = 0.5 + 0.5 * Math.cos(u * 21 - t * 2.6 + qs.ph[c]);
    const h0 = Math.pow(p, 0.6) * 3.6 * env * (0.72 + 0.28 * wave), h1 = me ? 2.1 * env : 0, h = mix(h0, h1, e), k = clamp(h * 0.95), s = 0.034 + 0.03 * clamp(h * 1.6);
    tone2.copy(DEEP).lerp(PALE, k); if (e > 0) tone2.lerp(me ? GOLD : DEEP, e);
    put(f, i, QC.x + Math.cos(a) * rad, 0.05 + h, QC.z + Math.sin(a) * rad, s, s, s, tone2);
  }
}
export const FACE = { u: 0.1, z: 0.62 };
// on the website the portrait stands in an arch: the pieces outside it join the gold ones on the floor
const inArch = (i, w) => { const x = i % w - (w - 1) / 2, y = Math.floor(i / w) - (w - 1) / 2; return y >= 0 || Math.hypot(x, y) <= w / 2; };
function face(arch) {
  const f = blank(), { w, h, rgb } = portrait, u = FACE.u, c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    if (i >= w * h || (arch && !inArch(i, w))) { put(f, i, -3.4 + rand(i) * 6.8, 0.05, 1 + rand(i, 1) * 1.6, 0.09, 0.09, 0.09, GOLD); continue; }
    const [r, g, b] = rgb[i], lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255, d = 0.08 + lum * 0.42;
    c.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    put(f, i, ((i % w) - (w - 1) / 2) * u, (h - 0.5 - Math.floor(i / w)) * u, d / 2, u * 0.93, u * 0.93, d, c);
  }
  return f;
}

// ---------- camera: [position, target, screen shift x/y, width that must stay in frame]
// h is hold progress (0..1) inside a scene.
const CAMS = (compact) => [
  () => [[0, 6.5, 12], [0, 0.6, 0], [0, 0.02], 7],
  (h) => compact ? [[-1.6 + h, 2.6, 13], [0, 1.9, 0], [0, 0.17], 5.7] : [[-3.4 + h * 2.2, 1.5 + h * 1.2, 12.2 - h], [0, 1.0, 0], [0, 0.13], 11.6],
  (h) => { const k = smooth(clamp(h * 1.15)); return compact ? [[mix(-2.4, 1.4, k), mix(7.2, 9.4, k), mix(4.5, 12, k)], [mix(-0.4, 0.5, k), 0, mix(-2.6, 0.2, k)], [0, 0.15], 7.4] : [[mix(-5.2, 2.6, k), mix(4.6, 9.6, k), mix(4.2, 12.6, k)], [mix(0.2, 2.15, k), 0, mix(-3.2, 0.5, k)], [-0.12, 0.0], mix(9, 18.2, k)]; },
  (h) => [[mix(0.4, 4.4, h), mix(8.2, 2.5, h), mix(5.6, 6.6, h)], [0, 0, 0], [compact ? 0 : 0.14, compact ? 0.16 : 0.0], 4.4],
  (h) => compact ? [[mix(-3, 2, h), 2.6, 13], [0, DISC.y, 0], [0, 0.14], 5.4] : [[mix(-7.5, 3, smooth(h)), mix(1.4, 3.4, h), mix(8.4, 10.5, h)], [0, DISC.y, 0], [-0.17, 0.0], 9.4],
  (h) => [[mix(-6.5, -1.2, h), mix(4.6, 3.0, h), mix(9.5, 12.4, h)], [mix(-0.8, 0, h), mix(3.1, 2.4, h), 0], [compact ? 0 : 0.12, compact ? 0.13 : 0.0], compact ? 11 : 15.4],
  (h) => [[mix(-7.6, 4.2, h), mix(1.5, 2.9, h), mix(6.2, 11.5, h)], [mix(-3.6, 1.2, h), mix(0.9, 2.5, h), 0], [0, compact ? 0.12 : 0.115], compact ? 9 : mix(8, 18, h)],
  (h) => [[mix(-1, 9.6, h), mix(4.4, 4.2, h), mix(12.5, 8.6, h)], [mix(0, 3.2, h), 1.9, 0], [compact ? 0 : -0.15, compact ? 0.12 : -0.13], compact ? 9.5 : 14.5],
  () => [[0, 2.5, 14], [0, 2, 0], [0, 0], 8],
  (h) => [[mix(-6, -0.4, smooth(clamp(h * 1.5))), 3.3, mix(9.5, 13.2, smooth(clamp(h * 1.5)))], [0, 3.05, 0], [compact ? 0 : -0.2, compact ? 0.17 : -0.03], compact ? 6.8 : 14.6],
];
// on the website the nameplate stands beside the portrait (desktop) or in front of it (phones)
const HERO_CAM = (compact) => (h) => (compact ? [[-1.4 + h, 2.3, 13], [0, 1, 0], [0, -0.052], 11.5] : [[-2.2 + h * 1.6, 2.2 + h, 13], [0, 1, 0], [-0.215, 0.135], 21.5]);
const LIVE_CAM = (compact) => (h) => compact ? [[3.3 + mix(-1, 0.6, h), 3, 13], [3.3, 2.1, 0], [0, 0.262], 6.5] : [[mix(-4.2, 3.4, h), mix(3.4, 2.6, h), 13], [0, 2.15, 0], [0.122, -0.012], 18.6];
const Q_CAM = (compact, site) => (h) => { const a = mix(-0.95, 0.75, h), d = mix(compact ? 11 : 7.2, compact ? 14.5 : 13.6, smooth(clamp(h * 1.5))); return [[Math.sin(a) * d, mix(0.75, 4.6, smooth(h)), Math.cos(a) * d], [0, mix(1.7, 2.75, smooth(clamp(h * 1.5))), 0], [compact ? 0 : -0.15, compact ? (site ? 0.215 : 0.15) : -0.02], compact ? (site ? 7.6 : 6.4) : 9.5]; };
const FILM_CAM = (h) => [[mix(-7, 3.2, h), mix(1.6, 3, h), mix(9.5, 12.5, h)], [mix(1.4, 0, h), 2.15, 0], [0, 0.085], mix(11, 14.6, h)];

export async function createWorld(canvas, { dpr = 1, preserve = false, photo, site = false } = {}) {
  await document.fonts.load('900 100px "Archivo Variable"').catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr); if (site) renderer.debug.checkShaderErrors = false; // asking the driver for shader logs freezes the page while it scrolls
  renderer.shadowMap.autoUpdate = !site; // the page redraws shadows only when something that casts one has moved
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 90);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; scene.environmentIntensity = 0.38;
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(site && innerWidth < 768 ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
  scene.add(sun, sun.target);

  const mat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.02 });
  const box = new THREE.BoxGeometry(1, 1, 1), uRound = { value: 0 }, uLive = { value: 0 };
  // one geometry for both tiles and beads: the shader rounds a cube into a sphere
  const rounded = (sh) => { sh.uniforms.uRound = uRound; sh.uniforms.uLive = uLive; sh.vertexShader = 'uniform float uRound, uLive;\n' + sh.vertexShader.replace('void main() {', 'void main() { int iq = (gl_InstanceID % 337) * 8 + gl_InstanceID / 337; float bead = mix(uRound, iq % 42 < 40 ? 1. : 0., uLive);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(normal, normalize(position), bead));').replace('#include <begin_vertex>', 'vec3 transformed = mix(position, normalize(position) * 0.5, bead);'); };
  mat.onBeforeCompile = rounded;
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), mat, N);
  tiles.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); tiles.customDepthMaterial.onBeforeCompile = rounded;
  tiles.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  tiles.castShadow = tiles.receiveShadow = true; tiles.frustumCulled = false;
  tiles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.42, color: '#02110f' });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(tiles, floor);

  const earth = await createGeo(renderer.capabilities.getMaxAnisotropy()), sat = createSatellite(scene.environment), cryo = createCryostat(scene.environment);
  scene.add(earth.group, sat.group, sat.beam, cryo.group);
  for (const o of [sat.beam, cryo.group]) o.traverse((n) => { if (n.material?.isShaderMaterial && !n.material.uniforms.uDay) dayable(n.material); });

  // curtains of light under the backtest and the gold price, and the simulated paths above the histogram
  const curtain = (pts, z, top) => {
    const n = pts.length, pos = new Float32Array(n * 6), v = new Float32Array(n * 4), ix = [];
    pts.forEach(([x, y], i) => { pos.set([x, 0, z, x, y, z], i * 6); v.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i) { const a = i * 2 - 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aV', new THREE.BufferAttribute(v, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uR: { value: 1 }, uC: { value: new THREE.Color(top) } }, vertexShader: 'attribute vec2 aV; varying vec2 v; varying float y; void main(){ v = aV; y = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uA,uT,uR; uniform vec3 uC; varying vec2 v; varying float y; void main(){ float s = exp(-pow((v.x-fract(uT*.13)*1.3+.15)*16.,2.)); float g = pow(v.y,2.4)*.5+.05, l = 1.-smoothstep(0.,.05,abs(fract(y*1.6)-.5)-.44); gl_FragColor = vec4(uC*(1.+s*.8), (g+s*.2*v.y+.05*(1.-l))*uA*step(v.x,uR));\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); return m;
  };
  const e0 = charts.equity, g0 = charts.gold;
  const cBot = curtain(e0.map((v, i) => [(i / (e0.length - 1) - 0.5) * BOT_W, botY(Math.max(0, v))]), 0.62, '#6fc0a6');
  const cGold = [curtain(Array.from({ length: 189 }, (_, m) => [m * GU - GW / 2, goldY(g0[Math.round((m / 188) * (g0.length - 1))])]), 0.74, '#7dbfa4')];
  const pathMat = (o) => dayable(new THREE.ShaderMaterial(o));
  const path = (() => { // each path is a random walk that ends in a real bar of the histogram
    const h = charts.hist, sum = h.reduce((a, b) => a + b), P = [], V = [], C = [], K = 260, S = 44; let acc = 0, b = 0;
    for (let k = 0; k < K; k++) {
      const goal = ((k + 0.5) / K) * sum; while (acc + h[b] < goal) acc += h[b++]; const end = (b - 10) * HIST_W + (rand(k, 3) - 0.5) * 0.3, top = (Math.ceil((h[b] / sum) * N / 12) * 0.12); let x = 0; const w = [0];
      for (let j = 1; j <= S; j++) { x += rand(k * 71 + j, 5) - 0.5; w.push(x); }
      const at2 = (j) => { const u = j / S; return [(w[j] - u * x) * 0.3 + end * Math.pow(u, 0.72), mix(6.6, top + 0.05, u), (rand(k, 8) - 0.5) * 0.9 * u]; };
      for (let j = 0; j < S; j++) { P.push(...at2(j), ...at2(j + 1)); V.push(j / S, rand(k, 9), (j + 1) / S, rand(k, 9)); const c = b < 3 ? 1 : 0; C.push(c, c); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(V), 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 1));
    const m = new THREE.LineSegments(g, pathMat({ transparent: true, depthWrite: false, ...LIGHT, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uK: { value: 0 } }, vertexShader: 'attribute vec2 aV; attribute float aC; varying vec2 v; varying float c; void main(){ v = aV; c = aC; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uA,uT,uK; varying vec2 v; varying float c; void main(){ float g = uK*1.5-v.y*.5; if (v.x > g) discard; float p = fract(v.x-uT*.35+v.y*9.); float head = pow(1.-p,18.)+exp(-(g-v.x)*26.)*step(uK,.98); vec3 k = mix(vec3(.62,.86,.76),vec3(1.,.72,.12),c); gl_FragColor = vec4(k*(mix(.13,.4,c)+head*.8)*uA*mix(.35,1.,v.x),1.);\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return m;
  })();

  // gold marks over the live market: the 20-bar channel the bot watches, and the trades it makes
  const marks = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false }), BARS * 2 + 124);
  marks.frustumCulled = false; marks.visible = false; scene.add(marks);

  // the real photograph, laid exactly over the mosaic
  let photoMat = null;
  if (photo) {
    const tex = await new THREE.TextureLoader().loadAsync(photo).catch(() => null);
    if (tex) {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      photoMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false });
      const pw = portrait.w * FACE.u, ph = portrait.h * FACE.u, shape = new THREE.Shape().moveTo(-pw / 2, -ph / 2).lineTo(pw / 2, -ph / 2).lineTo(pw / 2, ph / 2 - pw / 2).absarc(0, ph / 2 - pw / 2, pw / 2, 0, Math.PI).lineTo(-pw / 2, -ph / 2);
      const plane = site ? new THREE.ShapeGeometry(shape, 48) : new THREE.PlaneGeometry(pw, ph), uv = plane.attributes.uv, at0 = plane.attributes.position; if (site) for (let i = 0; i < uv.count; i++) uv.setXY(i, at0.getX(i) / pw + 0.5, at0.getY(i) / ph + 0.5);
      const m = new THREE.Mesh(plane, photoMat);
      m.position.set(0, ph / 2, FACE.z); scene.add(m); photoMat.userData.mesh = m;
    }
  }

  const LIVE = blank(), MIXED = blank(), QF = blank(), BASE = blank();
  let compact = null, F = [], cams = [], liveCam = null, qCam = null, heroCam = null, bright = false, W = 1, H = 1, tick = 0, sunAt = -9, ratio = dpr;
  const ROUND = [0, 0, 1, 1, 1, 1, 1, 1, 0, 0];
  const seed = new Float32Array(N * 3).map((_, i) => rand(i, 7));
  // nameEnd: on phones, the height in pixels where the 3D name must end, just above the text that follows it
  function resize(w, h, nameEnd) {
    W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h;
    const c = w / h < 0.95;
    if (c !== compact) {
      compact = c; cams = CAMS(c); liveCam = LIVE_CAM(c); qCam = Q_CAM(c, site); heroCam = HERO_CAM(c); build();
    }
    if (c && nameEnd) heroCam = (x) => { const k = HERO_CAM(true)(x); k[2] = [0, 0.5 + (0.1 * w - nameEnd) / h]; return k; };
    last = '';
  }
  function build() { F = [scatter(), nameplate(compact && !site), map(), city(), disc(), hist(), bot(), goldF(), burst(), face(site)]; }
  function setTheme(name) {
    [PALE, GOLD, MOSS, DEEP, COAL, BOOK, FALL].forEach((c, i) => c.set(TONES[name][i])); bright = name === 'light'; setDay(bright);
    marks.material.color.set(bright ? '#b97f00' : '#f5c842'); cBot.material.uniforms.uC.value.set(bright ? '#2f8a72' : '#6fc0a6'); cGold[0].material.uniforms.uC.value.set(bright ? '#2f8a72' : '#7dbfa4');
    floorMat.color.set(bright ?'#3f6a5b' : '#02110f'); if (compact !== null) build(); last = '';
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), tgt = new THREE.Vector3();
  const warm = new THREE.Color('#ffd9a0'), noon = new THREE.Color('#fffdf4');
  let last = '';

  // f: formation progress, -1 (scattered) .. 8 (portrait). hold: progress inside each scene.
  let wallAt = false;
  function render({ f, hold = [], t = 0, px = 0, py = 0, idle = true, market = null, live = 0, liveHold = 0, quantum = null, q: qk = 0, qHold = 0, film = false, cam = null, side = 0 }) {
    // where the pointer touches the plane the letters stand on
    let mx = px * 5.6, my = 1.2 - py * 2.2; if (site && f < 0.6) { pv.set(px, -py, 0.5).unproject(camera).sub(camera.position); const k = -camera.position.z / pv.z; mx = camera.position.x + pv.x * k; my = camera.position.y + pv.y * k; }
    const g = clamp(f + 1, 0, F.length - 1), a = Math.min(F.length - 2, Math.floor(g)), b = a + 1, k = g - a;
    // while the market is on, the backtest ridge (formation 6) is replaced by live tiles
    const near = a === 6 || b === 6, trading = market && live > 0 && near, qOn = quantum && qk > 0 && near, over = trading || qOn;
    tick++; const rest = site && compact && tick % 2; // phones move the walls every second frame; the camera still moves on every frame
    if (over && !(rest && wallAt)) {
      let from = F[6];
      const blend2 = (X, Y, Z, k, lift) => { for (let i = 0; i < N; i++) {
        const j = i * 3, u = smooth(clamp(k * 1.6 - (clamp((X.p[j] + 6.5) / 13) * 0.7 + seed[j] * 0.3) * 0.6)), arc = Math.sin(Math.PI * u);
        for (let n = 0; n < 3; n++) { Z.p[j + n] = mix(X.p[j + n], Y.p[j + n], u); Z.s[j + n] = mix(X.s[j + n], Y.s[j + n], u); Z.c[j + n] = mix(X.c[j + n], Y.c[j + n], u); }
        Z.p[j + 1] += arc * seed[j + 1] * lift; Z.p[j + 2] += arc * seed[j + 2] * 2.6; } };
      if (qOn && !(trading && live >= 1)) { quantumField(QF, quantum, t); if (qk < 1) { blend2(F[6], QF, BASE, qk, 3.4); from = BASE; } else from = QF; }
      if (trading) { liveWall(LIVE, market); if (live < 1) blend2(from, LIVE, MIXED, live, 1.8); else { MIXED.p.set(LIVE.p); MIXED.s.set(LIVE.s); MIXED.c.set(LIVE.c); } } else { MIXED.p.set(from.p); MIXED.s.set(from.s); MIXED.c.set(from.c); }
    }
    wallAt = over; const A = over && a === 6 ? MIXED : F[a], B = over && b === 6 ? MIXED : F[b], ripple = idle && g > 0.6 && g < 1.5;
    // a slow band of light crosses settled scenes. It changes brightness only, never a bar's height.
    const sweep = idle && !over && g >= 3.6 && g < 7.4, sx = ((t * 0.16) % 1) * 22 - 11;
    const spin = clamp(1 - Math.abs(g - 4) * 1.6) * (film || idle ? 1 : 0), key = g.toFixed(5) + compact + (spin ? t : '');
    uRound.value = mix(ROUND[a], ROUND[b], smooth(clamp(k * 1.4 - 0.2))); uLive.value = trading ? clamp(live * 1.6 - 0.5) : 0;
    const moved = key !== last || (over && !rest);
    if (site && (moved || ripple || Math.abs(f - sunAt) > 0.004) && !(compact && tick % 2 && f !== Math.round(f))) { renderer.shadowMap.needsUpdate = true; sunAt = f; }
    if (moved || ((ripple || sweep) && !rest)) {
      last = key;
      const arr = tiles.instanceMatrix.array, col = tiles.instanceColor.array, spread = 0.62, zoom = a === 2;
      for (let i = 0; i < N; i++) {
        const j = i * 3, s0 = seed[j], s1 = seed[j + 1], s2 = seed[j + 2];
        const ord = zoom ? 0 : clamp((A.p[j] + 6.5) / 13) * 0.6 + s0 * 0.4;
        const u = k <= 0 ? 0 : smooth(clamp((k * (1 + spread) - ord * spread)));
        const arc = zoom || u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u), w = a === 8 || b === 8 ? 0.4 : 1;
        // the city dive is exponential, so it reads as a camera falling rather than a slide
        const uu = zoom ? (Math.pow(56, u) - 1) / 55 : u;
        v.set(
          mix(A.p[j], B.p[j], uu) + arc * (s1 - 0.5) * 2.4 * w,
          mix(A.p[j + 1], B.p[j + 1], uu) + arc * (0.5 + s0 * 2.6) * w,
          mix(A.p[j + 2], B.p[j + 2], uu) + arc * (s2 - 0.35) * 3 * w,
        );
        if (spin) { const an = t * 0.05 * spin, dx = v.x, dy = v.y - DISC.y, cs = Math.cos(an), sn = Math.sin(an); v.x = dx * cs - dy * sn; v.y = DISC.y + dx * sn + dy * cs; v.z += spin * Math.sin(Math.hypot(dx, dy) * 3.2 - t * 1.3) * 0.06; }
        sc.set(mix(A.s[j], B.s[j], u), mix(A.s[j + 1], B.s[j + 1], u), mix(A.s[j + 2], B.s[j + 2], u));
        if (arc > 0.001) { const pinch = 1 - arc * 0.35; sc.y = mix(sc.y, Math.min(sc.y, 0.16), arc); sc.multiplyScalar(pinch); }
        if (ripple) {
          const amt = 1 - Math.abs(g - 1) * 2;
          const d = Math.hypot(v.x - mx, v.y - my);
          v.z += amt * (Math.sin(v.x * 1.3 + t * 1.1) * 0.05 + Math.exp(-d * d * 1.6) * 0.75 + Math.pow(Math.max(0, Math.sin(t * 0.8 + s0 * 90)), 30) * 0.5);
        }
        if (arc > 0.001) { e.set(arc * (s1 - 0.5) * 5, arc * (s2 - 0.5) * 5, arc * (s0 - 0.5) * 3); q.setFromEuler(e); m4.compose(v, q, sc).toArray(arr, i * 16); }
        else { const o = i * 16; arr.fill(0, o, o + 16); arr[o] = sc.x; arr[o + 5] = sc.y; arr[o + 10] = sc.z; arr[o + 12] = v.x; arr[o + 13] = v.y; arr[o + 14] = v.z; arr[o + 15] = 1; } // most tiles stand straight, so they skip the rotation maths
        col[j] = mix(A.c[j], B.c[j], u); col[j + 1] = mix(A.c[j + 1], B.c[j + 1], u); col[j + 2] = mix(A.c[j + 2], B.c[j + 2], u);
        if (sweep) { const d = v.x + v.z * 0.35 + v.y * 0.25 - sx, lit = 1 + 0.42 * Math.exp(-d * d * 1.1); col[j] *= lit; col[j + 1] *= lit; col[j + 2] *= lit; }
      }
      tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
    }

    // the country, the dive and the city
    const dk = clamp(f - 1), dive = f <= 1 ? 0 : f >= 2 ? 1 : (Math.pow(56, smooth(clamp(dk * 1.62))) - 1) / 55;
    const fr = earth.update({ f, h1: hold[1] || (f > 1 ? 1 : 0), h2: hold[2] || (f > 2 ? 1 : 0), t, dive }), so = clamp((f - 0.55) / 0.4);
    sat.update({ x: fr.x + mix(-7, compact ? 0.4 : 1.5, smooth(so)), y: compact ? 2.7 : 2.3, z: fr.z + mix(3, 0.5, so), tx: fr.x, tz: fr.z, half: 1.25, on: fr.on, t, roll: mix(-0.5, 0, so), size: (compact ? 0.42 : 0.46) * (cam?.sat ?? 1) });
    const p4 = clamp(1 - Math.abs(f - 4) * 2.4), p5 = clamp(1 - Math.abs(f - 5) * 3) * (1 - clamp(qk * 3)) * (1 - clamp(live * 3)), p6 = clamp(1 - Math.abs(f - 6) * 3);
    path.visible = p4 > 0; path.material.uniforms.uA.value = p4; path.material.uniforms.uT.value = t; path.material.uniforms.uK.value = clamp((hold[4] || (f > 4 ? 1 : 0)) * 2.2 + 0.05);
    for (const [m, p, h] of [[cBot, p5, 1], ...cGold.map((m) => [m, p6, 1])]) { m.visible = p > 0; m.material.uniforms.uA.value = p; m.material.uniforms.uT.value = idle ? t : 3; m.material.uniforms.uR.value = h; }
    cryo.update({ k: qOn ? qk : 0, leave: trading ? clamp(live * 1.5) : 0, t, flash: quantum?.flash || 0 });
    if (photoMat) { const o = f > 7.98 ? smooth(clamp(((hold[8] || 0) - 0.5) / 0.3)) : 0; photoMat.opacity = o; photoMat.userData.mesh.visible = o > 0; }

    marks.visible = !!trading && live > 0.85;
    if (marks.visible) {
      const { bars, view, rules, fills, frac, alpha } = market, from = bars.length - (BARS - 1), grow = clamp((live - 0.85) / 0.15) * clamp(1 - Math.abs(f - 5) * 8), Y = (p) => marketY(view, p, alpha), top = ROWS * CH;
      let i = 0;
      for (let c = 1; c < BARS; c++) {
        let hi = -Infinity, lo = Infinity; for (let k = from + c - 20; k < from + c; k++) { hi = Math.max(hi, bars[k].h); lo = Math.min(lo, bars[k].l); }
        const x = (c + 1 - frac) * CW - BOT_W / 2;
        for (const p of [hi, lo]) { const y = Y(p), on = y > 0 && y < top ? grow : 0; m4.makeScale(CW * on, 0.018, 0.018).setPosition(x, y, 0.5); marks.setMatrixAt(i++, m4); }
      }
      const n0 = bars[from].n;
      for (const o of fills) { if (o.who !== 'bot') continue; const x = (o.n - n0 + 1 - frac) * CW - BOT_W / 2, y = Y(o.price), on = x > -BOT_W / 2 && y > 0 && y < top ? grow * 0.2 : 0; q.setFromEuler(e.set(0, 0, Math.PI / 4)); m4.compose(v.set(x, y, 0.72), q, sc.set(on, on, on)); marks.setMatrixAt(i++, m4); }
      // the last forecast of the quantum walk, attached to the live price: longer bar, more likely move
      if (quantum) { const x0 = BOT_W / 2 - CW * 0.1; for (let c = 0; c < 64; c++) { const y = Y(market.last + (c - 32) * 1.6), wd = quantum.collapse > 0.5 ? (c === quantum.pick ? 1.1 : 0) : Math.pow(quantum.p[c], 0.7) * 3.4, on = y > 0 && y < top ? grow * wd : 0; m4.makeScale(on, on ? 0.03 : 0, 0.02).setPosition(x0 - on / 2, y, 0.8); marks.setMatrixAt(i++, m4); } }
      marks.count = i; marks.instanceMatrix.needsUpdate = true;
    }

    // camera
    const ca = cams[a](a === 0 ? 0 : k > 0 && f >= 0 ? hold[a - 1] ?? 1 : hold[a - 1] || 0), cb = cams[b](hold[b - 1] || 0), ck = smooth(k);
    const lift = (c, i) => (film && (i === 2 || i === 5) ? [c[0], c[1], [c[2][0], c[2][1] + (i === 2 ? 0.1 : 0.13)], c[3]] : c); // room for film captions
    const fitted = ([p, tg, sh, need]) => {
      const dx = p[0] - tg[0], dy = p[1] - tg[1], dz = p[2] - tg[2], d = Math.hypot(dx, dy, dz);
      const m = Math.max(1, need / (2 * d * TAN * camera.aspect));
      return [tg[0] + dx * m, tg[1] + dy * m, tg[2] + dz * m, ...tg, ...sh];
    };
    // on very wide, short windows the wall steps back so it still fits between the text and the controls
    const short = (c) => (compact ? c : [c[0], c[1], c[2], c[3] * Math.max(1, camera.aspect / 1.8)]);
    const lc = trading ? fitted(short((film ? FILM_CAM : liveCam)(liveHold))) : null, qc = qOn ? fitted(qCam(qHold)) : null, lk = smooth(clamp(live)), qq = smooth(clamp(qk)), blend = (p) => p.map((x, i) => { const y = qc ? mix(x, qc[i], qq) : x; return lc ? mix(y, lc[i], lk) : y; });
    const hero = (n, c) => (n === 1 && side > 0 ? ((h) => fitted(c).map((x, i) => mix(x, h[i], side)))(fitted(short(heroCam(hold[0] || 0)))) : fitted(lift(c, n)));
    const P = over && a === 6 ? blend(fitted(ca)) : hero(a, ca), Q = over && b === 6 ? blend(fitted(cb)) : hero(b, cb), c = P.map((x, i) => mix(x, Q[i], ck));
    camera.position.set(c[0] + px * 0.5, Math.max(0.35, c[1] - py * 0.3), c[2]); tgt.set(c[3], c[4], c[5]);
    camera.fov = FOV; camera.setViewOffset(W, H, c[6] * W, c[7] * H, W, H);
    if (cam) { camera.position.set(...cam.p); tgt.set(...cam.t); camera.fov = cam.fov || FOV; camera.setViewOffset(W, H, (cam.s?.[0] || 0) * W, (cam.s?.[1] || 0) * H, W, H); } // the opening film flies its own camera
    camera.lookAt(tgt); if (cam?.roll) camera.rotateZ(cam.roll); camera.updateProjectionMatrix();

    // the trading day: sun rises on the left, peaks at midday, sets on the right
    const day = clamp((f + 0.6) / 9), el = mix(0.3, 1.0, Math.sin(day * Math.PI)), az = mix(-1.05, 1.0, day);
    sun.target.position.set(c[3], 0, 0);
    sun.position.set(c[3] + Math.sin(az) * Math.cos(el) * 26, Math.sin(el) * 26, Math.cos(az) * Math.cos(el) * 26);
    sun.color.copy(warm).lerp(noon, Math.sin(day * Math.PI)); sun.intensity = 2.55;
    floorMat.opacity = bright ? 0.3 : mix(0.5, 0.14, clamp(1 - Math.abs(f - 7)));
    renderer.render(scene, camera);
  }

  const pv = new THREE.Vector3();
  const project = (x, y, z) => { pv.set(x, y, z).project(camera); return [(pv.x * 0.5 + 0.5) * W, (-pv.y * 0.5 + 0.5) * H, pv.z < 1]; };
  // build every shader and upload every texture before the visitor scrolls to them
  async function preload() {
    const off = []; scene.traverse((o) => { if (!o.visible) { off.push(o); o.visible = true; } });
    try { await renderer.compileAsync(scene, camera); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); } catch { /* they are built on demand instead */ }
    off.forEach((o) => { o.visible = false; }); last = '';
  }
  // a slow machine gets fewer pixels instead of fewer frames
  function ease() { if (ratio <= 1) return false; ratio = Math.max(1, ratio - 0.25); renderer.setPixelRatio(ratio); last = ''; return true; }
  return { resize, render, project, setTheme, preload, ease, get compact() { return compact; }, dispose: () => renderer.dispose() };
}

const at = (lon, lat, h) => { const [x, z] = mapAt(lon, lat); return [x, h, z]; };
// on-canvas annotations: scene index, world position, text
export const LABELS = [
  { s: 1, p: at(105.83, 21.02, 1.55), a: 'Hanoi', b: '309 stores', from: 0.2, left: 1 },
  { s: 1, p: at(106.7, 10.78, 0.95), a: 'Ho Chi Minh City', b: '505 stores', left: 1, from: 0.58 },
  { s: 1, p: at(112.1, 16.5, 0.02), a: 'Hoàng Sa', b: 'Vietnam', from: 0.4, plain: 1 },
  { s: 1, p: at(114.3, 10.3, 0.02), a: 'Trường Sa', b: 'Vietnam', from: 0.6, plain: 1 },
  { q: 1, s: 5, p: [0.5, 1.02, 0.2], a: 'The chip', b: '7 simulated qubits' },
  { q: 1, s: 5, p: [0, 0.35, 3.7], a: '64 next moves', b: 'height = probability', from: 0.45, left: 1 },
  { s: 4, p: [-8.4 * HIST_W, 0.95, 0], a: '99% loss threshold', b: 'highlighted bin', left: 1, c: [-6.4 * HIST_W, 3, 0] },
  { s: 5, p: [-BOT_W / 2, 0.5, 0.6], a: 'Aug 2018', b: 'backtest starts', to: 0.45 },
  { s: 5, p: [BOT_W / 2, botY(163) + 0.15, 0.6], a: 'Jun 2026', b: 'after fees', from: 0.5 },
  { s: 6, p: [189 * GU - GW / 2, goldY(3691) + 0.25, 0], a: 'Oct 2025', b: 'USD 3,692', from: 0.15, to: 0.6, left: 1 },
  { s: 6, p: [GW / 2 - 0.1, goldY(4044), 0.95], a: 'Sep 2027', b: 'USD 4,044', from: 0.62, left: 1, c: [GW / 2 - 2.2, goldY(4044) - 1.7, 0.95] },
  { s: 6, p: [GW / 2 - 0.1, goldY(4126) + 0.1, -0.95], a: 'If the shift lasts', b: 'USD 4,126', from: 0.62, c: [GW / 2 - 2.4, goldY(4126) + 0.75, -0.95] },
];
