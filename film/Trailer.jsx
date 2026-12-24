import React, { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/be-vietnam-pro/500.css';
import { createWorld, GROUND } from '../src/world.js';
import { createMarket } from '../src/market.js';

// Edit the film here. t = seconds. f = which formation, h = progress inside that scene.
const KEYS = [
  { t: 0, f: -1, h: 0 }, { t: 2.2, f: 0, h: 0 }, { t: 4.2, f: 0, h: 0 }, { t: 6, f: 1, h: 0 }, { t: 8.6, f: 1, h: 1 }, { t: 10.2, f: 2, h: 0 }, { t: 12.8, f: 2, h: 1 },
  { t: 14.3, f: 3, h: 0 }, { t: 16.2, f: 3, h: 1 }, { t: 17.7, f: 4, h: 0.1 }, { t: 18.8, f: 4, h: 0.8 }, { t: 20.2, f: 5, h: 0.35 }, { t: 22.4, f: 5, h: 1 }, { t: 29, f: 5, h: 1 }, { t: 30.8, f: 8, h: 0.1 }, { t: 33, f: 8, h: 1 }, { t: 34.6, f: 8, h: 1 },
];
// the simulated market takes over from the backtest ridge. One market step per frame, so renders are repeatable.
const LIVE = { from: 22.6, on: 24.4, to: 29, seed: 25 };
const LINES = [
  { a: 1.9, b: 4.4, big: 'I turn data into investment cases.' },
  { a: 6, b: 8.8, big: '2,696 pharmacies. One tile for each.', sub: 'FPT Retail, CFA Institute Research Challenge. Buy, 22.3% upside.' },
  { a: 10.4, b: 12.9, big: 'Down to street level.', sub: 'Hanoi. Yellow circles: no rival within 1 km.' },
  { a: 14.4, b: 16.4, big: '56% of the network stands alone.', sub: '1,504 of 2,696 stores.' },
  { a: 17.6, b: 19, big: 'Know the bad day before it comes.' },
  { a: 20.2, b: 22.6, big: 'A trading idea, written as rules.', sub: '13.47% a year, 1.45 Sharpe. Out-of-sample, after fees. Ridge: full backtest.' },
  { a: 24.4, b: 28.9, big: 'The same rules, trading live.', sub: 'A simulated exchange on the site. Yellow marks the bot. Prices are not real.' },
  { a: 31.4, b: 35.1, big: 'Le Minh Hieu', sub: 'Equity research and investment banking. Graduating January 2027.', left: 1 },
];
const ease = Easing.bezier(0.45, 0, 0.2, 1), out = Easing.bezier(0.16, 1, 0.3, 1), clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function Trailer() {
  const frame = useCurrentFrame(), t = frame / 30, ref = useRef(null), [world, setWorld] = useState(null);
  const [handle] = useState(() => delayRender('building the 3D world'));
  useEffect(() => {
    let w; document.fonts.load('900 100px "Archivo Variable"').then(() => createWorld(ref.current, { preserve: true, photo: staticFile('img/portrait-crop.webp') }))
      .then((x) => { w = x; x.resize(1920, 1080); setWorld(x); continueRender(handle); });
    return () => w?.dispose();
  }, [handle]);

  let i = KEYS.findIndex((k) => k.t > t) - 1; if (i < 0) i = KEYS.length - 2;
  const A = KEYS[i], B = KEYS[i + 1], same = A.f === B.f, k = (t - A.t) / (B.t - A.t), hold = Array(9).fill(0);
  let f = same ? A.f : interpolate(k, [0, 1], [A.f, B.f], { ...clampX, easing: Easing.inOut(Easing.quad) });
  if (same && A.f >= 0) hold[A.f] = interpolate(k, [0, 1], [A.h, B.h], { ...clampX, easing: Easing.inOut(Easing.sin) });
  else { if (A.f >= 0) hold[A.f] = A.h; hold[B.f] = B.h; }
  // cut from the ridge straight to the portrait, skipping the web-only scenes
  if (A.f === 5 && B.f === 8) f = k < 0.42 ? 5 + interpolate(k, [0, 0.42], [0, 0.02], clampX) : interpolate(k, [0.42, 1], [7.05, 8], { ...clampX, easing: out });
  const dip = A.f === 5 && B.f === 8 ? interpolate(k, [0.22, 0.4, 0.46, 0.7], [0, 1, 1, 0], clampX) : 0;
  const sim = useRef(null);
  React.useLayoutEffect(() => {
    if (!world) return;
    const live = f < 6 ? interpolate(t, [LIVE.from, LIVE.on], [0, 1], clampX) : 0;
    if (live > 0) {
      const want = Math.max(0, frame - Math.round(LIVE.from * 30));
      if (!sim.current || sim.current.done > want) sim.current = { m: createMarket(LIVE.seed), done: 0 };
      while (sim.current.done < want) { sim.current.m.step(); sim.current.done++; }
    }
    world.render({ f, hold, t, px: Math.sin(t * 0.5) * 0.25, py: 0, film: true, live, market: live > 0 ? sim.current.m : null, liveHold: interpolate(t, [LIVE.from, LIVE.to + 0.8], [0, 1], { ...clampX, easing: Easing.inOut(Easing.sin) }) });
  });

  const g = Math.max(0, f > 6.9 ? 8 : f), a = Math.min(7, Math.floor(g)), c0 = rgb(GROUND[a]), c1 = rgb(GROUND[a + 1]), c = c0.map((v, j) => Math.round(v + (c1[j] - v) * (g - a)));
  const ground = `rgb(${c.join()})`;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(90% 80% at 62% 38%, rgb(255 255 255 / .08), transparent 70%), linear-gradient(transparent 50%, rgb(0 0 0 / .3)), ${ground}`, color: '#eef4e9' }}>
      <canvas ref={ref} width={1920} height={1080} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <AbsoluteFill style={{ background: GROUND[8], opacity: dip }} />
      {LINES.map((l) => {
        if (t < l.a || t > l.b) return null;
        const x = interpolate(t, [l.b - 0.3, l.b], [1, 0], clampX), n = l.big.split(' ');
        return (
          <div key={l.big} style={{ position: 'absolute', inset: 0, opacity: l.left ? 1 : x }}>
            {!l.left && <div style={{ position: 'absolute', inset: 'auto 0 0', height: 420, background: `linear-gradient(transparent, ${ground} 62%)`, opacity: interpolate(t, [l.a, l.a + 0.5], [0, 0.94], clampX) }} />}
            <div style={{ position: 'absolute', left: 96, ...(l.left ? { top: 380, width: 800 } : { bottom: 78, right: 96 }) }}>
              <div style={{ font: `760 ${l.left ? 128 : 92}px/1.02 "Archivo Variable"`, letterSpacing: '-.025em' }}>
                {n.map((w, j) => { const p = interpolate(t - l.a - j * 0.055, [0, 0.8], [115, 0], { ...clampX, easing: out }); return <span key={j} style={{ display: 'inline-block', overflow: 'clip', overflowClipMargin: 12, marginRight: '.24em' }}><span style={{ display: 'inline-block', transform: `translateY(${p}%)` }}>{w}</span></span>; })}
              </div>
              {l.sub && <div style={{ font: '500 32px/1.45 "Be Vietnam Pro"', marginTop: 20, opacity: interpolate(t - l.a - 0.35, [0, 0.5], [0, 1], clampX) }}>{l.sub}</div>}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
