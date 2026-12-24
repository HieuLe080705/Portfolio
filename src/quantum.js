// A real quantum walk, calculated exactly: 6 qubits hold 64 positions and 1 qubit is the coin (128 amplitudes).
// Each step rotates the coin and shifts the walker, so the paths interfere. Measuring picks one position with
// probability |amplitude|^2. The market's own momentum sets the tilt of the coin.
export const STATES = 64, STEPS = 27, CYCLE = { evolve: 3.1, wait: 0.35, fall: 0.3, show: 1.35 };
const LEN = CYCLE.evolve + CYCLE.wait + CYCLE.fall + CYCLE.show;

export function walk(tilt = 0, steps = STEPS) {
  let ur = new Float64Array(64), ui = new Float64Array(64), dr = new Float64Array(64), di = new Float64Array(64);
  // tilt -1..1 leans the starting coin from down to up; 0 is an even superposition
  const a = Math.PI / 4 * (1 + Math.max(-1, Math.min(1, tilt)) * 0.75); ur[32] = Math.sin(a); di[32] = Math.cos(a);
  const c = Math.cos(Math.PI / 3.6), s = Math.sin(Math.PI / 3.6), out = [];
  const snap = () => { const p = new Float32Array(64), ph = new Float32Array(64); for (let i = 0; i < 64; i++) { p[i] = ur[i] ** 2 + ui[i] ** 2 + dr[i] ** 2 + di[i] ** 2; ph[i] = Math.atan2(ui[i] + di[i], ur[i] + dr[i]); } out.push({ p, ph }); };
  snap();
  for (let k = 0; k < steps; k++) {
    const nur = new Float64Array(64), nui = new Float64Array(64), ndr = new Float64Array(64), ndi = new Float64Array(64);
    for (let i = 0; i < 64; i++) {
      const up = (i + 1) & 63, dn = (i + 63) & 63; // the coin rotation, then the shift
      nur[up] += c * ur[i] + s * dr[i]; nui[up] += c * ui[i] + s * di[i]; ndr[dn] += s * ur[i] - c * dr[i]; ndi[dn] += s * ui[i] - c * di[i];
    }
    ur = nur; ui = nui; dr = ndr; di = ndi; snap();
  }
  return out;
}

export function createQuantum(seed = 7) {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const q = { p: new Float32Array(64), ph: new Float32Array(64), pick: 32, move: 0, collapse: 0, flash: 0, shots: 0, clock: 0, phase: 'evolve' };
  let run = walk(0), fired = false;
  // dt in seconds. tilt is read once, when a new walk begins. Returns the measured move (ticks) on the frame it happens.
  q.rush = false; q.measure = () => { if (q.clock < CYCLE.evolve) q.rush = true; };
  q.tick = (dt, tilt = 0) => {
    q.clock += dt * (q.rush ? 7 : 1); let hit = null;
    if (q.clock >= LEN) { q.clock %= LEN; run = walk(tilt); fired = false; }
    const c = q.clock, a = Math.min(1, c / CYCLE.evolve) * STEPS, i = Math.min(STEPS - 1, Math.floor(a)), k = a - i, A = run[i], B = run[i + 1];
    // a walk alternates between odd and even positions, so neighbours are averaged for display only
    for (let j = 0; j < 64; j++) { const f = (r) => r.p[j] * 0.5 + (r.p[(j + 1) & 63] + r.p[(j + 63) & 63]) * 0.25; q.p[j] = f(A) * (1 - k) + f(B) * k; q.ph[j] = B.ph[j]; }
    q.up = 0; for (let j = 33; j < 64; j++) q.up += run[STEPS].p[j];
    const m = CYCLE.evolve + CYCLE.wait;
    if (c >= m && !fired) { fired = true; q.rush = false; let r = rnd(), j = 0; const p = run[STEPS].p; while (j < 63 && (r -= p[j]) > 0) j++; q.pick = j; q.move = j - 32; q.shots++; hit = q.move; }
    q.collapse = c < m ? 0 : c < m + CYCLE.fall ? (c - m) / CYCLE.fall : 1 - Math.max(0, (c - m - CYCLE.fall - CYCLE.show * 0.75) / (CYCLE.show * 0.25));
    q.flash = c < m ? 0 : Math.exp(-(c - m) * 4); q.phase = c < CYCLE.evolve ? 'evolve' : c < m ? 'wait' : 'measured';
    return hit;
  };
  q.tick(0); return q;
}
