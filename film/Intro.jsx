// The 20 second opening film. 120 beats per minute: one beat = 0.5 s, and every cut lands on a beat.
// The soundtrack is written to the same times in film/score.py. Change a cut here and change it there.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Easing, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/be-vietnam-pro/500.css';
import { createWorld } from '../src/world.js';
import { createMarket } from '../src/market.js';
import { createQuantum } from '../src/quantum.js';
import { draw } from './draw.js';

const INK = '#07211d', NIGHT = '#041512', PALE = '#eef4e9', GOLD = '#f5c842', MOSS = '#8fc3b0';
export const CUT = { name: 2, map: 3.5, city: 6.5, lab: 8.5, hit: 10.5, trade: 11, cards: 13, people: 15.5, face: 17, end: 18 };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, seg = (t, a, b) => cl((t - a) / (b - a));
const out = (t) => 1 - Math.pow(1 - cl(t), 5), io = Easing.bezier(0.6, 0, 0.2, 1), soft = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const V3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
// [time, camera position, target, roll]
const CAMS = [
  [[0, [3.7, 2.75, -8.1], [0.3, 1.95, -5.6], 0.16], [2, [2.0, 2.95, -7.75], [0.35, 1.75, -5.5], 0.02]],
  [[3.4, [-2.7, 1.15, -2.4], [-0.3, 0.25, -5.4], -0.09], [5, [-2.2, 3.0, 3.6], [0.5, 0, -2.2], 0], [6.4, [0.9, 8.6, 9.4], [1.1, 0, 0.1], 0], [7.15, [0.3, 7.2, 4.2], [0, 0, -0.3], 0], [8.5, [4.3, 1.25, 4.3], [0.5, 0.1, -0.5], 0.05]],
  [[8.5, [0.75, 0.3, 1.9], [0, 1.2, 0], 0.12], [9.5, [-3.4, 1.5, 4.0], [0, 2.1, 0], 0], [10.5, [-4.6, 5.0, 7.2], [0, 1.35, 0], -0.05], [11.1, [-4.4, 3.4, 8.4], [0, 1.7, 0], 0], [11.9, [-3.6, 3.3, 10.8], [-0.4, 2.0, 0], 0.02], [13, [3.4, 2.7, 8.4], [2.2, 1.9, 0], -0.02]],
  [[17, [-2.3, 3.6, 6.4], [0, 3.7, 0], 0.05], [18, [0, 3.3, 11.4], [0, 3.2, 0], 0]],
];
const camAt = (t) => { const S = CAMS[t < 2 ? 0 : t < CUT.lab ? 1 : t < CUT.cards ? 2 : 3]; let i = S.findIndex((k) => k[0] > t) - 1; if (i < 0) i = t < S[0][0] ? 0 : S.length - 2; const A = S[i], B = S[i + 1], k = soft(seg(t, A[0], B[0])); return { p: V3(A[1], B[1], k), t: V3(A[2], B[2], k), roll: mix(A[3], B[3], k) }; };
const has3d = (t) => t < CUT.name + 0.05 || (t > 3.3 && t < CUT.cards) || t >= CUT.face;

function scene(t, tall) {
  const hold = Array(9).fill(0); let f = 1, q = 0, live = 0, cam = camAt(t), qHold = 0;
  if (t < CUT.name) hold[1] = 0.001;
  else if (t < CUT.lab) { hold[1] = mix(0.03, 0.66, seg(t, 3.4, 6.3)); f = 1 + seg(t, 6.35, 7.7); if (f > 1) hold[1] = 1; hold[2] = seg(t, 7.0, 8.4); }
  else if (t < CUT.cards) { f = 5; q = 1; live = io(seg(t, 10.8, 11.75)); hold[5] = 1; }
  else if (t < CUT.end) { f = 8; hold[8] = mix(0.12, 1, seg(t, 17, 17.85)); }
  else { f = -1 + out(seg(t, 18, 19.1)); cam = null; }
  if (cam && tall) { if (t < 2) cam.t = [-0.7, 2.25, -6.1]; cam.sat = t > 3.9 ? 0.0001 : 1; const m = t < 2 ? 1.3 : t < 7 ? 1.5 : t < 8.5 ? 1.2 : t < 11.2 ? 1.65 : t < 13 ? 1.15 : 1.25; cam.p = cam.t.map((v, i) => v + (cam.p[i] - v) * m); cam.s = [0, t < 2 ? 0 : t > 17 ? 0.1 : 0.06]; }
  else if (cam && t >= 17) cam.s = [0.17, 0]; else if (cam && t >= CUT.lab) { const k = soft(seg(t, 10.8, 11.75)); cam.s = [mix(-0.17, 0, k), mix(0, 0.1, k)]; }
  return { f, hold, t: t + 2, px: 0, py: 0, idle: t >= CUT.lab && t < CUT.end, film: true, cam, q, qHold, live, liveHold: 0.5 };
}
const shake = (t) => { let s = 0; for (const [h, a] of [[2, 1], [5.5, 0.5], [10.5, 1.2], [13, 0.8], [18, 1.1]]) if (t >= h) s += a * Math.exp(-(t - h) * 9) * Math.sin((t - h) * 95); return s * 13; };

const font = (px, wd = 100, w = 840) => ({ fontFamily: '"Archivo Variable"', fontSize: px, fontWeight: w, fontVariationSettings: `"wdth" ${wd}`, letterSpacing: '-.03em', lineHeight: 0.92, whiteSpace: 'nowrap' });
// letters rise and stretch from condensed to wide: the one text move used everywhere
const fit = (s, px, W) => Math.min(px, (W - 200) / (s.length * 0.53));
function Rise({ t, at, to = 99, s, px, wide = 100, gap = 0.022, w }) {
  const e = seg(t, to - 0.22, to);
  return <div style={{ ...font(px, mix(62, wide, out((t - at) / 0.75)), w), display: 'block' }}>{[...s].map((c, i) => { const k = out((t - at - i * gap) / 0.5); return <span key={i} style={{ display: 'inline-block', overflow: 'clip', overflowClipMargin: px * 0.1, whiteSpace: 'pre' }}><span style={{ display: 'inline-block', transform: `translateY(${(1 - k) * 118 - e * e * 125}%)` }}>{c}</span></span>; })}</div>;
}
const Note = ({ t, at, to = 99, children, px, style }) => <div style={{ font: `500 ${px}px/1.35 "Be Vietnam Pro"`, textWrap: 'balance', opacity: seg(t, at, at + 0.2) * (1 - seg(t, to - 0.2, to)), ...style }}>{children}</div>;

const CARDS = [
  ['olam-agri-acquisition', '25.06%', 'return, on a 7.13% cost of capital', GOLD], ['equity-portfolio-management', '+1.93', 'points ahead of the benchmark', PALE],
  ['us-equity-risk-management', '+$287', 'after the hedge, from -$1,900 before it', MOSS], ['xau-usd-forecasting', '94.6', 'out of 100, for a gold forecast in R', GOLD], ['fpt-company-valuation', '200,000', 'dong target for FPT, against a price of 150,000', PALE],
];
function Cards({ t, W, H, tall }) {
  const i = Math.min(4, Math.floor((t - CUT.cards) / 0.5)), dt = t - CUT.cards - i * 0.5, [id, n, s, col] = CARDS[i], ref = useRef(null), flip = i % 2, k = out(dt / 0.28), gw = tall ? W : Math.round(W * 0.56), gh = tall ? Math.round(H * 0.56) : H, side = tall ? H - gh : W - gw;
  useLayoutEffect(() => { draw(ref.current.getContext('2d'), id, gw, gh, 1.2 + dt * 1.5, { enter: 1 + dt * 6.5, leave: 0 }); });
  const px = Math.min(tall ? 230 : 250, (tall ? W * 0.79 : side * 0.83) / (n.length * 0.7));
  return <AbsoluteFill style={{ background: INK }}>
    <canvas ref={ref} width={gw} height={gh} style={{ position: 'absolute', ...(tall ? { left: 0, [flip ? 'bottom' : 'top']: 0 } : { top: 0, [flip ? 'left' : 'right']: 0 }), transform: `scale(${1.07 - 0.07 * k})` }} />
    <div style={{ position: 'absolute', background: col, color: INK, ...(tall ? { left: 0, width: W, height: side, [flip ? 'top' : 'bottom']: 0, transform: `translateY(${(flip ? -1 : 1) * (1 - k) * 100}%)` } : { top: 0, height: H, width: side, [flip ? 'right' : 'left']: 0, transform: `translateX(${(flip ? 1 : -1) * (1 - k) * 100}%)` }), padding: '0 100px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
      <div style={font(px, mix(66, 104, out(dt / 0.42)), 880)}>{n}</div><div style={{ font: `500 ${tall ? 40 : 34}px/1.3 "Be Vietnam Pro"`, maxWidth: 600, textWrap: 'balance' }}>{s}</div>
    </div></AbsoluteFill>;
}
const PICS = [['team-event', 0.43], ['team-stage', 0.46]];
function People({ t, W, H, tall }) {
  const d = t - CUT.people;
  return <AbsoluteFill style={{ background: NIGHT, overflow: 'hidden' }}>
    {PICS.map(([src, x], i) => { const k = out((d - i * 0.09) / 0.6), dir = i % 2 ? 1 : -1, a = tall ? { left: 0, width: W, top: (H / 2) * i, height: H / 2 + 1 } : { top: 0, height: H, left: (W / 2) * i, width: W / 2 + 1 };
      return <div key={src} style={{ position: 'absolute', overflow: 'hidden', ...a, transform: tall ? `translateX(${dir * (1 - k) * 105}%)` : `translateY(${dir * (1 - k) * 105}%)` }}><Img src={staticFile(`img/${src}.webp`)} style={{ position: 'absolute', width: '100%', height: '116%', top: '-8%', objectFit: 'cover', objectPosition: `${x * 100}% 50%`, transform: `translateY(${dir * (d - 0.75) * 4}%) scale(${1.04 + d * 0.08})`, filter: 'saturate(.75) contrast(1.05)' }} /></div>; })}
    <AbsoluteFill style={{ background: `linear-gradient(transparent 38%, ${NIGHT}f2 88%)` }} />
    <div style={{ position: 'absolute', left: tall ? 100 : 120, bottom: tall ? 250 : 108, color: PALE }}><Rise t={t} at={15.62} s={tall ? 'Up to 300' : 'Up to 300 guests.'} px={tall ? 190 : 176} wide={96} />{tall && <Rise t={t} at={15.72} s="guests." px={190} wide={96} />}<Note t={t} at={16} px={tall ? 42 : 38} style={{ marginTop: 18 }}>Event coordinator at RMIT Hanoi, with teams of 20.</Note></div>
  </AbsoluteFill>;
}

export function Intro() {
  const frame = useCurrentFrame(), { fps, width: W, height: H } = useVideoConfig(), t = frame / fps, tall = H > W, gl = useRef(null), view = useRef(null), sim = useRef(null), stars = useRef(null), [world, setWorld] = useState(null);
  const [handle] = useState(() => delayRender('building the 3D world', { timeoutInMilliseconds: 90000 }));
  useEffect(() => { let w; const cv = document.createElement('canvas'); gl.current = cv;
    Promise.all(['900 100px "Archivo Variable"', '500 30px "Be Vietnam Pro"'].map((f) => document.fonts.load(f))).then(() => createWorld(cv, { preserve: true, photo: staticFile('img/portrait-crop.webp') })).then((x) => { w = x; x.resize(W, H); setWorld(x); continueRender(handle); });
    stars.current = Array.from({ length: 260 }, (_, i) => [Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, Math.abs(Math.sin(i * 78.233) * 12543.1) % 1, Math.abs(Math.sin(i * 3.7) * 991.3) % 1]); return () => w?.dispose(); }, [handle]);

  useLayoutEffect(() => {
    if (!world || !has3d(t)) return;
    let market = null, quantum = null;
    if (t >= CUT.lab && t < CUT.cards) { // both simulations are replayed from their start, so any frame can be rendered alone
      const want = frame - Math.round(7.05 * fps);
      if (!sim.current || sim.current.n > want) { sim.current = { n: 0, m: createMarket(25), q: createQuantum(11), lean: 0 }; sim.current.q.tick(5.06, 0.7); sim.current.q.clock = 0; }
      const s = sim.current; while (s.n < want) { s.m.advance(1 / fps); const hit = s.q.tick(1 / fps, 0.7); if (hit !== null) s.m.quantum(hit); s.n++; } market = s.m; quantum = s.q;
    }
    const g = view.current.getContext('2d'), tmp = (sim.tmp ||= Object.assign(document.createElement('canvas'), { width: W, height: H })), c = tmp.getContext('2d'), N = t >= 18.6 ? 1 : t > 10.8 && t < 13 ? 2 : 4;
    for (let i = 0; i < N; i++) { // motion blur: a half-open shutter, averaged over a few moments
      const tt = t + (i / N) * 0.5 / fps; world.render({ ...scene(tt, tall), market, quantum });
      const dark = t < 2 ? 1 : t < 8.5 ? 0.55 : t < 13 ? 0.35 : t < 18 ? 0.3 : 0, mixc = (a, b) => a.map((v, j) => Math.round(mix(v, b[j], dark))), a0 = mixc(t < 8.5 ? [16, 60, 52] : t < 13 ? [11, 48, 54] : [11, 42, 38], [3, 14, 13]);
      c.globalAlpha = 1; c.fillStyle = `rgb(${a0})`; c.fillRect(0, 0, W, H); const r = c.createRadialGradient(W * 0.62, H * 0.38, 0, W * 0.62, H * 0.38, W * 0.75); r.addColorStop(0, 'rgba(255,255,255,.075)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
      if (t < 2) for (const [x, y, s] of stars.current) { c.globalAlpha = 0.25 + s * 0.6; c.fillStyle = PALE; const d = 1 + s * 1.6; c.fillRect(((x + tt * 0.012) % 1) * W, y * H * 0.62, d, d); }
      c.globalAlpha = 1; c.drawImage(gl.current, 0, 0, W, H); g.globalAlpha = 1 / (i + 1); g.drawImage(tmp, 0, 0);
    }
    g.globalAlpha = 1; const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.72); v.addColorStop(0, 'rgba(2,12,11,0)'); v.addColorStop(1, `rgba(2,12,11,${t < 18 ? 0.62 : 0.62 * (1 - seg(t, 18, 19))})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  });

  const s = shake(t), L = tall ? 100 : 120, B = tall ? 330 : 112, big = tall ? 170 : 184;
  const nameOn = t >= CUT.name && t < CUT.map + 0.12, split = io(seg(t, 3.3, 3.62)), beat = (t - 2) % 0.5, pump = Math.exp(-beat * 7);
  const role = ['Analyst', 'Coder', 'Forecaster', 'Coordinator'][Math.min(3, Math.floor(seg(t, 2.5, 3.5) * 4))];
  const count = Math.round(2696 * soft(seg(t, 3.75, 5.45))), bars = [[CUT.name, GOLD], [CUT.lab, PALE], [CUT.cards, GOLD], [CUT.people, PALE], [CUT.face, NIGHT]];
  const Panel = ({ half }) => <div style={{ position: 'absolute', left: 0, right: 0, height: '50%', [half ? 'bottom' : 'top']: 0, overflow: 'hidden', background: GOLD, transform: `translateY(${(half ? 1 : -1) * split * 101}%)` }}>
    <div style={{ position: 'absolute', left: 0, width: W, height: H, [half ? 'bottom' : 'top']: 0, color: INK, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      {(tall ? ['Le', 'Minh', 'Hieu'] : ['Le Minh', 'Hieu']).map((x, i) => <div key={x} style={{ ...font(tall ? 430 : 440, mix(62, tall ? [112, 74, 80][i] : [104, 125][i], out((t - 2 - i * 0.07) / 0.6)) - pump * 5, 900), lineHeight: 0.84, transform: `translateY(${(1 - out((t - 2 - i * 0.07) / 0.45)) * 60}px)` }}>{x}</div>)}
      <div style={{ height: 80, marginTop: 40, ...font(tall ? 70 : 62, 100, 700), opacity: t >= 2.5 ? 1 : 0 }}>{role}</div>
    </div></div>;
  return (
    <AbsoluteFill style={{ background: NIGHT, color: PALE, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${s}px, ${s * 0.6}px) scale(${1 + Math.abs(s) * 0.0009})` }}>
        <canvas ref={view} width={W} height={H} style={{ position: 'absolute', inset: 0, visibility: has3d(t) ? 'visible' : 'hidden' }} />
        {t >= CUT.cards && t < CUT.people && <Cards {...{ t, W, H, tall }} />}
        {t >= CUT.people && t < CUT.face && <People {...{ t, W, H, tall }} />}
        {has3d(t) && t > 3 && t < CUT.end && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: tall ? '46%' : '40%', background: `linear-gradient(transparent, ${NIGHT}${tall ? 'd9' : '99'})` }} />}
        {t < CUT.name && <div style={{ position: 'absolute', left: L, bottom: B }}><Note t={t} at={0.5} to={1.95} px={tall ? 44 : 38}>Hanoi, Vietnam.</Note></div>}
        {t > 3.4 && t < 6.5 && <><div style={{ position: 'absolute', left: L, bottom: B }}><Rise t={t} at={3.65} to={6.5} s="From orbit," px={big} />
          <Note t={t} at={3.75} to={6.45} px={tall ? 42 : 36} style={{ marginTop: 20 }}><b style={{ fontVariantNumeric: 'tabular-nums' }}>{count.toLocaleString('en-US')}</b> pharmacies, one light each</Note></div>
          {t >= 5.5 && <div style={{ position: 'absolute', right: L, top: tall ? 260 : 112, background: GOLD, color: INK, padding: '22px 34px 24px', transform: `scale(${1 + 0.5 * (1 - out((t - 5.5) / 0.22))})`, opacity: seg(t, 5.5, 5.55) * (1 - seg(t, 6.3, 6.45)), transformOrigin: '100% 0' }}><div style={font(tall ? 104 : 112, 100, 880)}>Buy, +22.3%</div><div style={{ font: '500 28px/1.3 "Be Vietnam Pro"', marginTop: 12 }}>FPT Retail. CFA Research Challenge, team</div></div>}</>}
        {t >= 6.5 && t < 8.5 && <div style={{ position: 'absolute', left: L, bottom: B }}><Rise t={t} at={6.75} to={8.5} s={tall ? 'to street' : 'to street level,'} px={big} />{tall && <Rise t={t} at={6.85} to={8.5} s="level," px={big} />}<Note t={t} at={7.4} to={8.45} px={tall ? 42 : 36} style={{ marginTop: 20 }}>Hanoi. Gold: no rival within 1 km</Note></div>}
        {t >= 8.5 && t < 11 && <div style={{ position: 'absolute', left: L, bottom: B }}><Rise t={t} at={8.62} to={10.5} s="to 64 futures," px={tall ? fit("to 64 futures,", big, W) : big} /><Note t={t} at={9.1} to={10.45} px={tall ? 42 : 36} style={{ marginTop: 20 }}>A quantum walk, simulated</Note></div>}
        {t >= 10.5 && t < 13 && <><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '46%', background: `linear-gradient(transparent, ${NIGHT}e6)`, opacity: seg(t, 11, 11.5) }} /><div style={{ position: 'absolute', left: L, bottom: B }}><Rise t={t} at={10.62} s="to one trade." px={tall ? fit("to one trade.", big, W) : big} /><Note t={t} at={11.5} px={tall ? 42 : 36} style={{ marginTop: 20, maxWidth: W - L * 2 }}>VN30 bot in Python: 13.47% a year, 1.45 Sharpe. Backtest, out of sample, after fees</Note></div></>}
        {t >= 17 && t < 18 && <div style={{ position: 'absolute', ...(tall ? { left: L, bottom: 330 } : { left: W * 0.55, top: H * 0.36 }) }}><Rise t={t} at={17.12} s="Hieu Le" px={tall ? 220 : 210} wide={100} /><Note t={t} at={17.35} px={tall ? 42 : 38} style={{ marginTop: 26 }}>Finance and Economics, RMIT Hanoi.<br />Passed Level I of the CFA Program.</Note></div>}
        {t >= 18 && <div style={{ position: 'absolute', left: L, bottom: tall ? 480 : 112, width: tall ? W - 200 : 900 }}><Note t={t} at={18.8} to={19.8} px={tall ? 88 : 64} style={{ font: `720 ${tall ? 88 : 64}px/1.02 "Archivo Variable"`, letterSpacing: '-.022em', transform: `translateY(${(1 - out((t - 18.8) / 0.7)) * 40}px)` }}>I turn data into<br />investment cases.</Note></div>}
      </AbsoluteFill>
      {nameOn && <AbsoluteFill style={{ transform: `translate(${s}px, ${s * 0.6}px)` }}><Panel /><Panel half />{split > 0 && split < 1 && <div style={{ position: 'absolute', left: 0, right: 0, top: `calc(50% - ${split * 50}% - 3px)`, height: 6, background: PALE }} />}</AbsoluteFill>}
      {/* the scan line: it opens into the next shot at every hard cut */}
      {bars.map(([at, col]) => { const a = seg(t, at - 0.1, at), b = seg(t, at, at + 0.16); if (a <= 0 || b >= 1) return null; const h = t < at ? 0.4 + Math.pow(a, 3) * 99.6 : (1 - out(b)) * 100; return <div key={at} style={{ position: 'absolute', left: 0, right: 0, top: `${50 - h / 2}%`, height: `${h}%`, background: col }} />; })}
      {t >= 18 && t < 18.2 && <AbsoluteFill style={{ background: PALE, opacity: 0.55 * (1 - seg(t, 18, 18.2)) }} />}
    </AbsoluteFill>
  );
}
