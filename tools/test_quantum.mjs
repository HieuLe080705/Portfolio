// checks the simulated quantum walk: probabilities always add to 1, no tilt is close to symmetric, measuring follows the probabilities
import { walk, createQuantum, STEPS } from '../src/quantum.js';
let worst = 0; for (const t of [-1, -.4, 0, .4, 1]) for (const s of walk(t)) worst = Math.max(worst, Math.abs(s.p.reduce((a, b) => a + b) - 1));
const mean = (t) => walk(t)[STEPS].p.reduce((a, p, i) => a + p * (i - 32), 0);
console.log('norm error', worst.toExponential(1), 'mean move by tilt', [-1, -.5, 0, .5, 1].map((t) => mean(t).toFixed(2)).join(' '));
const q = createQuantum(3), got = []; while (got.length < 4000) { const m = q.tick(0.05, 0.5); if (m !== null) got.push(m); }
got.shift(); const p = walk(0.5)[STEPS].p, big = p.reduce((a, v, i) => a + (i > 32 ? v : 0), 0); console.log('chance of up', big.toFixed(3), 'measured', (got.filter((x) => x > 0).length / got.length).toFixed(3));
