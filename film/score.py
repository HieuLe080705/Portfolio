"""The soundtrack of the opening film, written from nothing: every sound below is synthesised here.
120 beats per minute. The cut times are the ones in film/Intro.jsx. Usage: python film/score.py OUT.wav"""
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR, T = 48000, 20.0; N = int(SR * T); rng = np.random.default_rng(7)
mix, wet = np.zeros((N, 2)), np.zeros((N, 2))
CUT = dict(name=2, map=3.5, stamp=5.5, city=6.5, lab=8.5, hit=10.5, trade=11, cards=13, people=15.5, face=17, end=18)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
def flt(x, kind, hz, order=2): return sosfilt(butter(order, np.array(hz) / (SR / 2), kind, output='sos'), x, axis=0)
def put(x, at, gain=1, pan=0, send=0, bus=None):
    """place a mono or stereo sound; send = how much of it feeds the reverb"""
    i = int(round(at * SR)); s = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414
    if i < 0: s, i = s[-i:], 0
    s = s[:max(0, N - i)] * gain; b = mix if bus is None else bus; b[i:i + len(s)] += s; wet[i:i + len(s)] += s * send
def env(d, a, r, curve=1): t = tt(d); return np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(r, 1e-4), 0, 1) ** curve
def saw(hz, d, cut):  # band-limited: harmonics fade towards the cut-off
    t = tt(d); x = np.zeros_like(t); ph = rng.random() * 6.28
    for k in range(1, int(min(cut * 2.2, 15000) / hz) + 1): x += np.sin(6.2832 * hz * k * t + ph * k) / k / (1 + (hz * k / cut) ** 4)
    return x
def sweep(d, a, b, q=1.4, shape=2.0):  # filtered noise whose centre glides from a to b hertz
    n = int(d * SR); x = rng.standard_normal(n); fc = a * (b / a) ** (np.linspace(0, 1, n) ** shape); g = np.tan(np.pi * np.minimum(fc, 20000) / SR); k = 1 / q; o = np.empty(n); s1 = s2 = 0.0
    for i in range(n):
        gi = g[i]; h = 1 / (1 + gi * (gi + k)); v1 = h * (s1 + gi * (x[i] - s2)); v2 = s2 + gi * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; o[i] = v1
    return o
def whoosh(at, d=0.9, a=250, b=6000, gain=0.2, pan=(-0.7, 0.7)):  # peaks exactly on `at`
    x = sweep(d, a, b) * np.linspace(0, 1, int(d * SR)) ** 2.4; y = sweep(0.35, b, a * 2, shape=0.6) * np.linspace(1, 0, int(0.35 * SR)) ** 2; z = np.concatenate([x, y]); p = np.linspace(*pan, len(z)); put(np.stack([z * np.cos((p + 1) * np.pi / 4), z * np.sin((p + 1) * np.pi / 4)], 1), at - d, gain, send=0.25)
def boom(at, gain=0.8, d=1.6, top=95): t = tt(d); put(np.sin(6.2832 * (34 * t + (top - 34) * 0.09 * (1 - np.exp(-t / 0.09)))) * np.exp(-t * 2.6), at, gain, send=0.05); put(flt(rng.standard_normal(int(0.5 * SR)), 'low', 2600) * np.exp(-tt(0.5) * 13), at, gain * 0.34, send=0.5)
def kick(at, gain=0.72): t = tt(0.34); put(np.sin(6.2832 * (46 * t + 110 * 0.028 * (1 - np.exp(-t / 0.028)))) * np.exp(-t * 11) + 0.25 * np.exp(-t * 400) * rng.standard_normal(len(t)), at, gain); KICKS.append(at)
def clap(at, gain=0.24): t = tt(0.26); e = sum(np.where(t >= o, np.exp(-(t - o) * 55), 0) for o in (0, 0.011, 0.023)) * 0.5 + np.exp(-t * 17) * 0.4; put(flt(rng.standard_normal(len(t)), 'band', [900, 6500]) * e, at, gain, send=0.3)
def hat(at, gain=0.05, d=0.05, pan=0.2): t = tt(d * 4); put(flt(rng.standard_normal(len(t)), 'high', 7500) * np.exp(-t / d * 2.2), at, gain, pan)
def bell(m, at, gain=0.08, d=1.2, pan=0, send=0.4, r=3.5): t = tt(d); put(np.sin(6.2832 * f(m) * t + 1.6 * np.exp(-t * 7) * np.sin(6.2832 * f(m) * r * t)) * np.exp(-t * 4.2 / d) * np.minimum(1, t * 500), at, gain, pan, send)
def pluck(m, at, gain=0.09, d=0.3, pan=0, cut=2600): x = saw(f(m), d, cut) * np.exp(-tt(d) * 11) * np.minimum(1, tt(d) * 700); put(x, at, gain, pan, 0.25); put(x, at + 0.1875 * 2, gain * 0.32, -pan, 0.3)
def tick(at, hz=2400, gain=0.05, pan=0): t = tt(0.045); put(np.sin(6.2832 * hz * t) * np.exp(-t * 110), at, gain, pan, 0.15)
def pad(notes, at, d, gain=0.05, cut=1500, a=0.05, r=0.3):
    for ch in (-1, 1):
        for m in notes: put(saw(f(m) * (1 + ch * 0.0024), d + r, cut) * env(d + r, a, r), at, gain * 0.62, ch * 0.75, 0.35, MUS)
def bass(m, at, d=0.24, gain=0.25): t = tt(d); x = np.sin(6.2832 * f(m) * t) + 0.4 * saw(f(m), d, 420); put(x * env(d, 0.004, 0.06), at, gain, bus=MUS)
KICKS, MUS = [], np.zeros((N, 2))
D, Bb, C, Gm, A, F = [50, 57, 62, 65, 69, 76], [46, 58, 62, 65, 69, 74], [48, 55, 60, 64, 67, 74], [43, 58, 62, 65, 69, 74], [45, 57, 62, 64, 69, 76], [53, 57, 60, 65, 67, 72]

# 0 to 2 s: orbit. Drone, a satellite's telemetry, a riser
pad([38, 50, 57], 0, 2.0, 0.075, 650, a=0.35, r=0.05); pad([69, 76], 0.5, 1.5, 0.022, 2200, a=0.6, r=0.05)
for k, (at, m) in enumerate([(0.0, 86), (0.125, 86), (0.375, 93), (0.75, 86), (0.875, 86), (1.125, 93), (1.5, 86), (1.625, 88), (1.75, 91), (1.875, 93)]): bell(m, at, 0.05 + 0.002 * k, 0.35, (-1) ** k * 0.5, 0.6, r=1.0)
for k in range(4): put(np.sin(6.2832 * 48 * tt(0.4)) * np.exp(-tt(0.4) * 9), k * 0.5, 0.26 + 0.05 * k)
whoosh(2.0, 1.7, 180, 7000, 0.24)
# 2 s: the name
boom(2, 0.42); pad(D, 2, 1.45, 0.04, 2600)
for k in range(3): kick(2 + k * 0.5, 0.42)
for k in range(6): bass(38, 2 + k * 0.25, 0.2, 0.2 + 0.02 * k)
for k in range(4): clap(2.5 + k * 0.25, 0.10 + 0.03 * k); bell([81, 84, 86, 88][k], 2.5 + k * 0.25, 0.05, 0.5)  # one role on every eighth
whoosh(3.5, 0.6, 300, 5000, 0.2, (0.6, -0.6))
# 3.5 to 6.5 s: the scan. A light for every store: arpeggio and fast ticks that climb with the counter
pad(Bb, 3.5, 2.0, 0.045, 2300); pad(C, 5.5, 1.0, 0.045, 2600)
for k in range(6): kick(3.5 + k * 0.5, 0.62)
for k in range(12): bass(34 if k < 8 else 36, 3.5 + k * 0.25, 0.2, 0.24)
arp = [74, 77, 81, 86, 81, 77]; arpc = [72, 76, 79, 84, 79, 76]
for k in range(24): at = 3.5 + k * 0.125; pluck((arp if at < 5.5 else arpc)[k % 6], at, 0.065, pan=np.sin(k) * 0.6, cut=1600 + k * 110); hat(at, 0.028 if k % 2 else 0.045)
for k in range(64): u = k / 64; tick(3.75 + 1.7 * u, 1700 + 1900 * u, 0.022, rng.uniform(-0.8, 0.8))
clap(4.0); clap(5.0); clap(6.0); boom(5.5, 0.34, 0.8); bell(84, 5.5, 0.09); bell(91, 5.5, 0.06)
# 6.5 to 8.5 s: the dive
whoosh(6.95, 0.75, 200, 8000, 0.3); pad(Gm, 6.5, 2.0, 0.045, 2300)
for k in range(4): kick(6.5 + k * 0.5, 0.62)
for k in range(8): bass(31, 6.5 + k * 0.25, 0.2, 0.25)
for k in range(16): at = 6.5 + k * 0.125; pluck([70, 74, 77, 81, 86, 81, 77, 74][k % 8], at, 0.06, pan=np.sin(k * 1.7) * 0.7, cut=2600); hat(at, 0.03 if k % 2 else 0.05)
clap(7.0); clap(8.0)
for k in range(14): bell([86, 89, 93, 98][k % 4], 7.15 + k * 0.09, 0.022, 0.4, rng.uniform(-0.8, 0.8))
whoosh(8.5, 0.5, 400, 4000, 0.16)
# 8.5 to 10.5 s: 64 futures at once. The beat stops; interference in the high notes; a quarter second of silence
boom(8.5, 0.4, 1.2, 70); bell(81, 8.5, 0.1, 1.6); bell(88, 8.5, 0.06, 1.6); clap(8.5, 0.1)
pad(A, 8.5, 1.72, 0.05, 1500, r=0.05); t = tt(1.74); put(np.sin(6.2832 * 27.5 * 2 * t) * (0.55 + 0.45 * np.sin(6.2832 * 4 * t - 1.57)) * env(1.74, 0.02, 0.05), 8.5, 0.36)
for k in range(56): u = k / 56; at = 8.5 + 1.72 * u ** 0.85; bell(rng.choice([69, 74, 76, 81, 86, 88, 93]) + 0.06 * rng.standard_normal(), at, 0.018 + 0.022 * u, 0.3, rng.uniform(-1, 1), 0.3, r=2.0)
t = tt(1.72); put(np.sin(6.2832 * (220 * t + 110 * t ** 3)) * (t / 1.72) ** 2, 8.5, 0.05, send=0.3); x = sweep(1.72, 500, 9000) * np.linspace(0, 1, int(1.72 * SR)) ** 3; put(x, 8.5, 0.17)
# 10.5 s: the measurement. One note is left
boom(10.5, 0.66, 1.8, 130); bell(86, 10.5, 0.13, 2.0); bell(74, 10.5, 0.1, 2.0); pad(D, 10.5, 0.5, 0.045, 1800); whoosh(11, 0.45, 600, 7000, 0.14)
# 11 to 13 s: the market. The whole kit, and trades printing
pad(D, 11, 1.0, 0.05, 2800); pad(Bb, 12, 1.0, 0.05, 3000)
for k in range(4): kick(11 + k * 0.5); hat(11.25 + k * 0.5, 0.09, 0.09)
for k in range(16): at = 11 + k * 0.125; hat(at, 0.035); bass((38 if k < 8 else 34) + (12 if k % 4 == 3 else 0), at, 0.11, 0.24); pluck([74, 77, 81, 77, 86, 81, 77, 81][k % 8], at, 0.06, pan=np.cos(k * 2.1) * 0.7, cut=3400)
clap(11.5); clap(12.5)
for at in np.sort(rng.uniform(11.2, 12.95, 34)): tick(at, rng.choice([1568, 2093, 2349, 3136]), 0.026, rng.uniform(-0.9, 0.9))
whoosh(13, 0.5, 300, 6000, 0.17)
# 13 to 15.5 s: five results, five chords, one per beat
for k, ch in enumerate([D, F, Bb, C, A]):
    at = 13 + k * 0.5; pad(ch, at, 0.4, 0.056, 3400, a=0.004, r=0.09); kick(at, 0.74); clap(at + 0.25, 0.2); bass(ch[0] - 12 if ch[0] > 45 else ch[0], at, 0.4, 0.28); bell(ch[-1] + 12, at, 0.07, 0.5)
    for j in range(4): hat(at + j * 0.125, 0.05 if j % 2 == 0 else 0.03)
    if k: whoosh(at, 0.2, 900, 7000, 0.09, (-0.8, 0.8) if k % 2 else (0.8, -0.8))
# 15.5 to 17 s: people. Half time, warmer
pad(Bb, 15.5, 1.5, 0.056, 1900); kick(15.5, 0.62); clap(16.5, 0.16); kick(16.25, 0.4)
for k in range(6): bell([70, 74, 77, 81, 77, 86][k], 15.5 + k * 0.25, 0.06, 0.9, (-1) ** k * 0.4); bass(34, 15.5 + k * 0.25, 0.22, 0.2)
# 17 s: the portrait builds itself from tiles. 18 s: the name lands, in F major at last
def clatter(a, b, n, gain):
    for at in np.sort(a + (b - a) * rng.beta(2, 1.6, n)): t = tt(0.03); hz = rng.uniform(1500, 4600); put(np.sin(6.2832 * hz * t) * np.exp(-t * rng.uniform(150, 320)), at, gain * rng.uniform(0.3, 1), rng.uniform(-0.9, 0.9), 0.12)
pad(C, 17, 1.0, 0.052, 2400, r=0.05); kick(17, 0.5); clatter(17.02, 17.8, 120, 0.05); whoosh(18, 0.95, 250, 8000, 0.22)
for k in range(8): bass(36, 17 + k * 0.125, 0.1, 0.18 + 0.01 * k); hat(17 + k * 0.125, 0.03 + 0.004 * k)
boom(18, 0.72, 2.0); pad([41, 53, 60, 65, 69, 72, 79], 18, 0.9, 0.052, 2600, r=1.1); clatter(18.02, 19.05, 170, 0.06)
for k, m in enumerate([77, 81, 84, 89, 96]): bell(m, 18 + k * 0.125, 0.085, 1.7, (-1) ** k * 0.35)
# bus: the music ducks under each kick, one shared room, soft limit
duck = np.ones(N)
for k in KICKS: i = int(k * SR); t = tt(0.26); e = 1 - 0.55 * np.exp(-t * 13); duck[i:i + len(t)] = np.minimum(duck[i:i + len(t)], e[:N - i])
mix += MUS * duck[:, None]
ir = rng.standard_normal((int(1.9 * SR), 2)) * np.exp(-tt(1.9) * 3.4)[:, None]; ir = flt(flt(ir, 'low', 6500), 'high', 260); ir /= np.sqrt((ir ** 2).sum(0)); room = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
gate = np.ones(N); a, b = int(10.24 * SR), int(10.497 * SR); gate[a:b] = 0; r = int(0.02 * SR); gate[a - r:a] = np.linspace(1, 0, r)  # the silence before the measurement
x = flt((mix + room * 0.85) * gate[:, None], 'high', 26); x += 0.5 * flt(x, 'high', 2800)  # a little air
x = np.tanh(x * 0.8) / 0.8
fade = int(0.9 * SR); x[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade))[:, None] ** 1.4; x[:480] *= np.linspace(0, 1, 480)[:, None]; x *= 0.8 / np.abs(x).max()
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
db = lambda a, b: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
print('rms dB per half second:', ' '.join(f'{db(k / 2, k / 2 + 0.5):.0f}' for k in range(40)))
