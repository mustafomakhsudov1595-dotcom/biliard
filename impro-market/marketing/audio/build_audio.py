#!/usr/bin/env python3
"""Builds the ad soundtrack for IMPRO MARKET (56 s).

Inputs : vo/full.mp3  (ElevenLabs single take, 49.7 s)
Outputs: vo/voice_track.raw   (f32le stereo 48k)  voice only, scene-aligned
         vo/mix_track.raw     (f32le stereo 48k)  voice + synthesized bed + SFX (ducked)
The bed and SFX are synthesized with numpy (placeholder-grade, swap for licensed music if desired).
"""
import numpy as np, subprocess, os, json

SR = 48000
DUR = 56.0
N = int(SR * DUR)
D = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)


def ff_read(args):
    r = subprocess.run(['ffmpeg', '-loglevel', 'error'] + args + ['-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)


# ------------------------------------------------------------------ voice
chain = ("highpass=f=75,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=1.8,"
         "acompressor=threshold=0.089:ratio=2.2:attack=10:release=140:makeup=2")
v = ff_read(['-i', f'{D}/full.mp3', '-af', chain])

# (audio start, audio end, shift) -> placed at audio_start + shift in the video timeline
chunks = [(0.0, 2.05, 0.85), (2.05, 10.90, 2.08), (10.90, 17.27, 2.49), (17.27, 24.435, 2.63),
          (24.435, 31.155, 3.08), (31.155, 42.275, 3.68), (42.275, 49.711, 3.99)]
vo = np.zeros(N)
for a0, a1, sh in chunks:
    seg = v[int(a0 * SR):int(a1 * SR)].copy()
    f = int(0.012 * SR)
    seg[:f] *= np.linspace(0, 1, f)
    seg[-f:] *= np.linspace(1, 0, f)
    s = int(round((a0 + sh) * SR))
    vo[s:s + len(seg)] += seg


# ------------------------------------------------------------------ helpers
def tarr(n):
    return np.arange(n) / SR


def place(buf, sig, t0, gain=1.0, pan=0.0):
    """Add mono `sig` into stereo buf (2,N) at time t0 with equal-power pan (-1..1)."""
    i = int(round(t0 * SR))
    if i >= N:
        return
    j = min(N, i + len(sig))
    seg = sig[:j - i] * gain
    ang = (pan + 1) * np.pi / 4
    buf[0, i:j] += seg * np.cos(ang)
    buf[1, i:j] += seg * np.sin(ang)


def place_st(buf, sig2, t0, gain=1.0):
    i = int(round(t0 * SR))
    if i >= N:
        return
    j = min(N, i + sig2.shape[1])
    buf[:, i:j] += sig2[:, :j - i] * gain


def noise_band(n, fc0, fc1, bw_oct=1.2, curve=1.0):
    """Band-limited noise whose center frequency sweeps fc0->fc1 (log scale), via STFT overlap-add."""
    win = 2048
    hop = win // 4
    w = np.hanning(win)
    x = rng.standard_normal(n + win)
    out = np.zeros(n + win)
    freqs = np.fft.rfftfreq(win, 1 / SR)
    freqs[0] = 1
    for s in range(0, n, hop):
        u = (s / max(1, n - 1)) ** curve
        fc = np.exp(np.log(fc0) + (np.log(fc1) - np.log(fc0)) * min(1, u))
        g = np.exp(-0.5 * ((np.log2(freqs / fc)) / (bw_oct / 2)) ** 2)
        spec = np.fft.rfft(x[s:s + win] * w) * g
        out[s:s + win] += np.fft.irfft(spec, win) * w
    out = out[:n]
    return out / (np.max(np.abs(out)) + 1e-9)


def whoosh(dur, up=True, f0=250, f1=5500, stereo=True):
    n = int(dur * SR)
    a = noise_band(n, f0, f1) if up else noise_band(n, f1, f0)
    b = noise_band(n, f0, f1) if up else noise_band(n, f1, f0)
    t = np.linspace(0, 1, n)
    env = np.sin(np.pi * t) ** 2 * (0.4 + 0.6 * (t if up else 1 - t))
    return np.stack([a * env, b * env])


def pop(f0=900, f1=520, dur=0.09):
    n = int(dur * SR)
    t = tarr(n)
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.03) * (1 - np.exp(-t / 0.002))


def chime(freq, dur=0.5):
    n = int(dur * SR)
    t = tarr(n)
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t / 0.08) + 0.2 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t / 0.04)
    return s * np.exp(-t / 0.16) * (1 - np.exp(-t / 0.002))


def kick():
    n = int(0.32 * SR)
    t = tarr(n)
    f = 46 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.11) * (1 - np.exp(-t / 0.001))


def hat(acc=1.0):
    n = int(0.07 * SR)
    x = rng.standard_normal(n)
    # crude high-pass: first difference twice
    x = np.diff(x, prepend=0)
    x = np.diff(x, prepend=0)
    t = tarr(n)
    return x * np.exp(-t / 0.016) * 0.35 * acc


def clap():
    n = int(0.22 * SR)
    x = noise_band(n, 1400, 1400, 2.0)
    t = tarr(n)
    e = np.exp(-t / 0.05) + 0.6 * np.exp(-((t - 0.012) / 0.004) ** 2) + 0.5 * np.exp(-((t - 0.024) / 0.004) ** 2)
    return x * e


def impact():
    n = int(2.6 * SR)
    t = tarr(n)
    f = 38 + 70 * np.exp(-t / 0.22)
    ph = 2 * np.pi * np.cumsum(f) / SR
    boom = np.sin(ph) * np.exp(-t / 0.75)
    nz = noise_band(n, 3000, 900, 2.5) * np.exp(-t / 0.35)
    return boom * 0.9 + nz * 0.5


def riser(dur):
    n = int(dur * SR)
    x = noise_band(n, 220, 7000, 1.4, 1.6)
    t = np.linspace(0, 1, n)
    return x * (t ** 2.2)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def pad_note(freq, n, seed):
    r = np.random.default_rng(seed)
    t = tarr(n)
    out = np.zeros(n)
    for c in (-8, 0, 8):
        f = freq * 2 ** (c / 1200)
        for k in range(1, 15):
            fk = f * k
            if fk > 6500:
                break
            amp = (1 / k) / (1 + (fk / 1500) ** 2)
            out += amp * np.sin(2 * np.pi * fk * t + r.uniform(0, 6.28))
    return out


# ------------------------------------------------------------------ musical grid
ORIGIN = 4.1
HIT = 46.35
BEAT = (HIT - ORIGIN) / 72.0          # ~102 BPM, bar 4 beats, hit lands on a bar line
BAR = 4 * BEAT
CH = {'Cm': ([67, 72, 75], 48), 'Ab': ([68, 72, 75], 44), 'Eb': ([67, 70, 75], 51), 'Bb': ([65, 70, 74], 46)}
SEQ = ['Cm', 'Ab', 'Eb', 'Bb']


def chord_at_block(k):
    return SEQ[(k + 1) % 4]   # block 9 (starts at HIT) -> Eb


music = np.zeros((2, N))
# ---- pad
blocks = []
blocks.append(('Cm', 0.0, ORIGIN))        # intro
k = 0
while ORIGIN + k * 2 * BAR < HIT:
    blocks.append((chord_at_block(k), ORIGIN + k * 2 * BAR, ORIGIN + (k + 1) * 2 * BAR))
    k += 1
blocks.append(('Eb', HIT, 55.6))
seed = 1
for name, a, b in blocks:
    notes, _ = CH[name]
    L = (b - a) + 1.4
    n = int(L * SR)
    t = tarr(n)
    sig = np.zeros(n)
    for m in notes:
        sig += pad_note(midi(m), n, seed)
        seed += 1
    sig += 0.6 * pad_note(midi(notes[0] - 12), n, seed)
    seed += 1
    att = 0.9 if a > 0 else 2.6
    env = np.minimum(1, t / att) ** 1.5
    tail = np.minimum(1, (L - t) / 1.4)
    sig *= env * tail * (1 + 0.12 * np.sin(2 * np.pi * 0.23 * t))
    sig /= np.max(np.abs(sig)) + 1e-9
    gain = 0.5 if a < ORIGIN else (0.55 if a < 34.3 else 0.65)
    place(music, sig, a, gain, pan=0.0)
    # slight stereo width: second copy delayed 17 ms on the other side
    place(music, np.roll(sig, int(0.017 * SR)), a, gain * 0.35, pan=0.8)
    place(music, np.roll(sig, int(0.023 * SR)), a, gain * 0.35, pan=-0.8)

# ---- bass (root, phone-audible range)
for kk in range(0, 72):
    t0 = ORIGIN + kk * BEAT
    name = chord_at_block(kk // 8)
    f = midi(CH[name][1])
    n = int(BEAT * 0.9 * SR)
    t = tarr(n)
    sig = (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2 * f * t) + 0.2 * np.sin(2 * np.pi * 3 * f * t)) * np.exp(-t / 0.35) * (1 - np.exp(-t / 0.004))
    place(music, sig, t0, 0.5)
    if t0 > 34.3:   # seller section: extra off-beat pulse
        place(music, sig, t0 + BEAT / 2, 0.32)

# ---- arp (8th notes) with echo
arp = np.zeros((2, N))
step = BEAT / 2
kk = 0
while ORIGIN + kk * step < HIT:
    t0 = ORIGIN + kk * step
    blk = int((t0 - ORIGIN) / (2 * BAR))
    notes = CH[chord_at_block(blk)][0]
    patt = [0, 1, 2, 1, 2, 1, 0, 1]
    m = notes[patt[kk % 8]] + 12
    n = int(0.42 * SR)
    t = tarr(n)
    f = midi(m)
    sig = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.05)) * np.exp(-t / 0.16) * (1 - np.exp(-t / 0.003))
    vel = 0.85 if kk % 2 == 0 else 0.6
    g = vel * (0.55 if t0 < 13.4 else 0.75)
    place(arp, sig, t0, g, pan=-0.35 if kk % 2 == 0 else 0.35)
    place(arp, sig, t0 + BEAT * 0.75, g * 0.35, pan=0.5 if kk % 2 == 0 else -0.5)
    kk += 1
# soft sparkle arp after the hit
for kk in range(0, 14):
    t0 = HIT + 0.4 + kk * BEAT
    notes = CH['Eb'][0]
    m = notes[[0, 2, 1, 2][kk % 4]] + 12
    n = int(0.9 * SR)
    t = tarr(n)
    f = midi(m)
    sig = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.3) * (1 - np.exp(-t / 0.003))
    place(arp, sig, t0, 0.35 * (1 - kk / 16), pan=0.3 if kk % 2 else -0.3)
music += arp * 0.7

# ---- drums
K = kick()
for kk in range(0, 72):
    t0 = ORIGIN + kk * BEAT
    if t0 < HIT - 0.01:
        place(music, K, t0, 0.55 if t0 < 13.4 else 0.7)
place(music, K, HIT, 0.9)
for kk in range(0, 144):
    t0 = ORIGIN + kk * BEAT / 2
    if t0 >= 13.0 and t0 < HIT - 0.01 and kk % 2 == 1:
        place(music, hat(1.0), t0, 0.5, pan=0.25)
    if t0 >= 34.3 and t0 < HIT - 0.01 and kk % 2 == 0:
        place(music, hat(0.5), t0, 0.35, pan=-0.25)
C = clap()
for kk in range(0, 72):
    t0 = ORIGIN + kk * BEAT
    if t0 >= 19.9 and t0 < HIT - 0.01 and kk % 4 in (1, 3):
        place(music, C, t0, 0.35)

# ---- build / hit
place_st(music, np.stack([riser(2.4), riser(2.4)]), HIT - 2.4, 0.28)
place(music, impact(), HIT, 0.7)
place_st(music, np.stack([riser(0.7), riser(0.7)]), 3.5, 0.2)

# ------------------------------------------------------------------ SFX
sfx = np.zeros((2, N))


def W(t0, dur, up=True, g=0.25, f0=250, f1=5500):
    place_st(sfx, whoosh(dur, up, f0, f1), t0, g)


place(sfx, pop(160, 55, 0.35), 0.95, 0.5)               # logo pop (sub thump)
W(3.55, 0.75, True, 0.28)                                 # phone rises
for t0, p in [(10.8, -0.5), (11.2, 0.5), (11.6, -0.4), (12.0, 0.4), (12.4, -0.3)]:
    place(sfx, pop(1000, 560, 0.09), t0 + 0.12, 0.45, p)  # chips
for t0 in (13.2, 15.3, 17.35, 19.9):
    W(t0 - 0.05, 0.4, True, 0.16, 400, 4000)               # screen swaps
W(24.1, 0.7, False, 0.22, 300, 4500)                      # phone leaves
for t0, f in [(25.0, 1046.5), (25.57, 1318.5), (26.13, 1568.0), (26.7, 2093.0)]:
    place(sfx, chime(f, 0.6), t0, 0.42, 0.0)               # tracker steps
for t0 in (27.8, 29.2, 31.3, 32.9):
    place(sfx, pop(780, 420, 0.12), t0 + 0.15, 0.5, 0.0)
    W(t0 - 0.05, 0.45, True, 0.14, 500, 3500)
place_st(sfx, np.stack([riser(2.3), riser(2.3)]), 32.6, 0.22)
W(34.8, 0.7, True, 0.28, 200, 6000)                       # seller section whoosh
W(36.1, 0.6, True, 0.2, 300, 4500)                        # phone2
for t0, f in zip([38.22, 39.08, 40.09, 41.16, 43.40], [783.99, 987.77, 1174.66, 1318.51, 1567.98]):
    place(sfx, chime(f, 0.55), t0, 0.4, 0.0)
place(sfx, chime(2093.0, 1.6) * 0.8 + chime(3135.96, 1.6) * 0.4, HIT + 0.02, 0.35, 0.0)   # logo shimmer
place(sfx, pop(900, 500, 0.1), 51.3, 0.5, 0.0)
place(sfx, pop(1100, 600, 0.1), 52.15, 0.5, 0.0)
place(sfx, chime(1568.0, 0.8), 52.35, 0.3, 0.0)


# ------------------------------------------------------------------ levels, ducking, mix
def db(x):
    return 20 * np.log10(max(x, 1e-12))


def rms_active(x, thr=0.01):
    a = np.abs(x)
    m = a > thr
    return np.sqrt(np.mean(x[m] ** 2)) if m.any() else 1e-6


v_rms = rms_active(vo)
m_mono = music.mean(axis=0)
m_rms = np.sqrt(np.mean(m_mono ** 2))
music *= (v_rms * 10 ** (-17 / 20)) / m_rms           # bed sits 17 dB under the voice (before ducking)
s_peak = np.max(np.abs(sfx))
sfx *= (np.max(np.abs(vo)) * 10 ** (-13 / 20)) / (s_peak + 1e-9)   # loudest sfx peak 13 dB under voice peak

# voice-activity envelope for ducking (200 Hz control rate, fast attack / slow release)
cr = 200
hop = SR // cr
blocks_n = N // hop
env = np.array([np.sqrt(np.mean(vo[i * hop:(i + 1) * hop] ** 2)) for i in range(blocks_n)])
env /= (np.percentile(env, 95) + 1e-9)
env = np.clip(env, 0, 1)
duck = np.zeros(blocks_n)
g = 0.0
for i, e in enumerate(env):
    tgt = min(1.0, e * 1.6)
    g = g + (tgt - g) * (0.35 if tgt > g else 0.02)     # attack ~15 ms, release ~250 ms
    duck[i] = g
duck_full = np.interp(np.arange(N) / hop, np.arange(blocks_n), duck)
mus_gain = 1 - duck_full * (1 - 10 ** (-7 / 20))        # bed ducks 7 dB under speech
sfx_gain = 1 - duck_full * (1 - 10 ** (-3 / 20))        # sfx ducks 3 dB
mix = np.stack([vo, vo]) + music * mus_gain + sfx * sfx_gain

# gentle fade in/out
fi = int(0.4 * SR)
mix[:, :fi] *= np.linspace(0, 1, fi)
fo = int(0.9 * SR)
mix[:, -fo:] *= np.linspace(1, 0, fo)
peak = np.max(np.abs(mix))
print('voice rms dB', round(db(v_rms), 1), 'mix peak', round(db(peak), 1))
if peak > 0.98:
    mix *= 0.98 / peak

voice_st = np.stack([vo, vo])
voice_st[:, :int(0.05 * SR)] *= 0
voice_st[:, -fo:] *= np.linspace(1, 0, fo)
for name, arr in (('mix_track.raw', mix), ('voice_track.raw', voice_st), ('bed_only.raw', music * 1.0)):
    out = np.ascontiguousarray(arr.T.astype(np.float32))
    out.tofile(os.path.join(D, name))
json.dump({'chunks': chunks, 'beat': BEAT, 'origin': ORIGIN, 'hit': HIT}, open(os.path.join(D, 'audio_meta.json'), 'w'))
print('written')
