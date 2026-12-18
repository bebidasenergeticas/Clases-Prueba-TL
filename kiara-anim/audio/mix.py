"""Banda sonora completa generada por código (música original + ambiente + foley + voz).
Todo es síntesis determinista (numpy), sin muestras externas ni licencias de terceros.
Salida: assets/soundtrack.wav (48 kHz, estéreo)
"""
import os, json, math, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SR, FPS, DUR = 48000, 30, 15.0
N = int(SR * DUR)
rng = np.random.default_rng(11)
t = np.arange(N) / SR


def fr(f):
    return int(f / FPS * SR)


def note(n):  # MIDI → Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a=0.005, d=0.25, s=0.0, r=0.05):
    tt = np.arange(n) / SR
    e = np.minimum(1, tt / a) * (s + (1 - s) * np.exp(-tt / d))
    tail = int(r * SR)
    if tail and n > tail:
        e[-tail:] *= np.linspace(1, 0, tail)
    return e


def add(buf, sig, start, pan=0.0, gain=1.0):
    s = int(start)
    if s >= len(buf):
        return
    sig = sig[:len(buf) - s]
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    buf[s:s + len(sig), 0] += sig * gain * l * 1.414
    buf[s:s + len(sig), 1] += sig * gain * r * 1.414


def pluck(freq, dur=0.9, bright=1.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    y = np.zeros(n)
    for k in range(1, 9):
        y += (bright ** (k - 1)) / k * np.sin(2 * np.pi * freq * k * tt) * np.exp(-tt * (3 + 2.2 * k))
    return y * env_adsr(n, 0.003, 10, 1, 0.05)


def bell(freq, dur=1.6):
    n = int(dur * SR); tt = np.arange(n) / SR
    y = (np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 2.5) + 0.45 * np.sin(2 * np.pi * freq * 2.76 * tt) * np.exp(-tt * 5)
         + 0.25 * np.sin(2 * np.pi * freq * 5.4 * tt) * np.exp(-tt * 9))
    return y * env_adsr(n, 0.002, 10, 1, 0.1)


def bass(freq, dur=0.5):
    n = int(dur * SR); tt = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(2 * np.pi * 2 * freq * tt)
    return y * env_adsr(n, 0.008, 0.35, 0.3, 0.08)


def pad(freqs, dur):
    n = int(dur * SR); tt = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * tt + 0.3 * np.sin(2 * np.pi * 0.25 * tt)) + 0.2 * np.sin(2 * np.pi * 2 * f * tt) for f in freqs)
    a = np.minimum(1, tt / 0.6) * np.minimum(1, (dur - tt) / 0.6)
    return y * a * (0.8 + 0.2 * np.sin(2 * np.pi * 5.5 * tt))


def band_noise(n, lo, hi, tilt=0.0):
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    m = ((f > lo) & (f < hi)).astype(float)
    m = np.convolve(m, np.hanning(41) / np.hanning(41).sum(), mode='same')
    if tilt:
        m *= (np.maximum(f, 20) / 1000) ** tilt
    y = np.fft.irfft(X * m, n)
    return y / (np.abs(y).max() + 1e-9)


# ---------------------------------------------------------------- MÚSICA
music = np.zeros((N, 2))
BPM = 112
beat = 60 / BPM
CH = {'C': [60, 64, 67], 'G': [55, 59, 62, 67], 'Am': [57, 60, 64], 'F': [53, 57, 60, 65], 'Dm': [50, 57, 62, 65],
      'E': [52, 56, 59, 64], 'Em': [52, 55, 59, 64], 'Fmaj7': [53, 57, 60, 64]}
ROOTS = {'C': 36, 'G': 43, 'Am': 45, 'F': 41, 'Dm': 38, 'E': 40, 'Em': 40, 'Fmaj7': 41}
# (inicio en beats, acorde, beats, carácter)
prog = [(0, 'C', 4, 'bright'), (4, 'G', 2, 'bright'), (6, 'Am', 4, 'myst'), (10, 'Fmaj7', 4, 'myst'), (14, 'Dm', 2, 'myst'),
        (16, 'E', 2, 'myst'), (18, 'Am', 2, 'lift'), (20, 'F', 2, 'bright'), (22, 'G', 2, 'bright'), (24, 'C', 2, 'bright'),
        (26, 'F', 2, 'bright'), (27.9, 'C', 4.2, 'end')]
for b0, ch, nb, mood in prog:
    t0 = b0 * beat
    notes = CH[ch]
    if mood in ('bright', 'lift'):
        for k in range(int(nb * 2)):           # rasgueo en corcheas (abajo/arriba)
            st = t0 + k * beat / 2
            for j, n in enumerate(notes if k % 2 == 0 else notes[::-1]):
                add(music, pluck(note(n + 12), 0.6, 0.55), fr(0) + (st + j * 0.012) * SR, pan=-0.3 + 0.2 * j,
                    gain=0.10 if k % 2 == 0 else 0.065)
        for k in range(int(nb)):
            add(music, bass(note(ROOTS[ch]) if k % 2 == 0 else note(ROOTS[ch] + 7), beat * 0.9), (t0 + k * beat) * SR, gain=0.22)
    elif mood == 'myst':                        # pizzicato suave + colchón trémolo
        for k in range(int(nb * 2)):
            n = notes[(k * 2) % len(notes)] + 12 * (k % 2)
            add(music, pluck(note(n), 0.35, 0.3), (t0 + k * beat / 2) * SR, pan=0.25 * ((-1) ** k), gain=0.08)
        add(music, pad([note(n) for n in notes], nb * beat + 0.4), t0 * SR, gain=0.022)
        add(music, bass(note(ROOTS[ch]), beat * nb * 0.9), t0 * SR, gain=0.12)
    else:  # final: acorde sostenido + arpegio de campanitas
        for j, n in enumerate(notes):
            add(music, pluck(note(n + 12), 2.4, 0.6), (t0 + j * 0.03) * SR, pan=-0.3 + 0.2 * j, gain=0.12)
        add(music, bass(note(ROOTS[ch]), 2.0), t0 * SR, gain=0.25)
        for j, n in enumerate([72, 76, 79, 84, 88]):
            add(music, bell(note(n), 1.8), (t0 + 0.12 + j * 0.11) * SR, pan=-0.5 + 0.25 * j, gain=0.07)
# melodía de campanitas (motivo del Club)
mel = [(0, 76), (0.5, 79), (1, 84), (2, 83), (2.5, 79), (3, 81), (4, 79), (5, 74),
       (18, 76), (18.5, 79), (19, 81), (20, 84), (21, 81), (22, 83), (23, 86), (24, 84), (25, 79), (26, 81)]
for b0, n in mel:
    add(music, bell(note(n), 1.2), b0 * beat * SR, pan=0.2, gain=0.06)
# misterio: dos notas de celesta cuando aparece la luciérnaga
for tt0, n in [(3.1, 81), (3.35, 88), (5.2, 84), (5.45, 89)]:
    add(music, bell(note(n), 1.5), tt0 * SR, pan=0.4, gain=0.05)
# percusión ligera (shaker) en secciones alegres
for k in range(int(DUR / (beat / 2))):
    st = k * beat / 2
    if st < 3.2 or 9.7 < st < 14.6:
        sh = band_noise(int(0.06 * SR), 5000, 12000) * env_adsr(int(0.06 * SR), 0.002, 0.02)
        add(music, sh, st * SR, pan=0.35, gain=0.035 if k % 2 else 0.05)
# fade out final
music[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))[:, None]

# ---------------------------------------------------------------- VOZ y ducking
ls = json.load(open(os.path.join(ROOT, 'assets', 'lipsync.json')))
voice = np.zeros((N, 2))
duck = np.ones(N)
for ln in ls['lines']:
    with wave.open(os.path.join(ROOT, ln['file'])) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    s = fr(ln['start_frame'])
    add(voice, x, s, pan=0.0, gain=0.9)
    a, b = s, min(N, s + len(x))
    duck[max(0, a - 4800):b + 6000] = 0.42
k = np.hanning(9601); k /= k.sum()
duck = np.convolve(duck, k, mode='same')
music *= duck[:, None]

# ---------------------------------------------------------------- AMBIENTE + FOLEY
amb = np.zeros((N, 2))
wind = band_noise(N, 80, 900, tilt=-0.6)
wmod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.037 * t + 1)
amb[:, 0] += wind * wmod * 0.05
amb[:, 1] += np.roll(wind, 7000) * wmod * 0.05
# pájaros (trinos FM)
for k in range(14):
    st = rng.uniform(0.2, 14.2)
    n = int(rng.uniform(0.08, 0.16) * SR)
    tt = np.arange(n) / SR
    f0 = rng.uniform(2600, 4200)
    chirps = int(rng.integers(2, 5))
    for c in range(chirps):
        sweep = f0 * (1 + 0.35 * np.sin(np.pi * tt / tt[-1])) * (1 + 0.15 * c)
        ph = 2 * np.pi * np.cumsum(sweep) / SR
        y = np.sin(ph) * np.sin(np.pi * tt / tt[-1]) ** 2
        add(amb, y, (st + c * 0.13) * SR, pan=rng.uniform(-0.8, 0.8), gain=0.03)
ev = json.load(open(os.path.join(ROOT, 'assets', 'events.json')))
foley = np.zeros((N, 2))
for f, side in ev['footsteps']:
    n = int(0.12 * SR)
    th = band_noise(n, 120, 2200, tilt=-0.4) * env_adsr(n, 0.002, 0.03) + 0.4 * np.sin(2 * np.pi * 90 * np.arange(n) / SR) * env_adsr(n, 0.002, 0.04)
    gr = band_noise(int(0.08 * SR), 2000, 7000) * env_adsr(int(0.08 * SR), 0.003, 0.02) * 0.25
    add(foley, th, fr(f), pan=0.1 if side == 'R' else -0.1, gain=0.16)
    add(foley, gr, fr(f) + 300, gain=0.12)
for f in ev['torch_clicks']:  # clic de linterna
    n = int(0.03 * SR)
    add(foley, band_noise(n, 2500, 9000) * env_adsr(n, 0.0005, 0.004), fr(f), pan=0.3, gain=0.35)
    add(foley, band_noise(n, 1500, 5000) * env_adsr(n, 0.0005, 0.006), fr(f) + int(0.045 * SR), pan=0.3, gain=0.22)
# zumbido suave mientras la linterna está encendida
on0, on1 = fr(ev['torch_clicks'][0]), fr(ev['torch_clicks'][1])
hum = band_noise(on1 - on0, 180, 600) * 0.4 + 0.6 * np.sin(2 * np.pi * 120 * t[:on1 - on0])
hum *= np.minimum(1, np.arange(on1 - on0) / 2400) * np.minimum(1, (on1 - on0 - np.arange(on1 - on0)) / 2400)
add(foley, hum, on0, pan=0.3, gain=0.008)
# hojas (arbusto se agita)
for f in (150, 160, 250):
    n = int(0.5 * SR)
    add(foley, band_noise(n, 1200, 7000) * env_adsr(n, 0.01, 0.12), fr(f), pan=0.45, gain=0.14)
# luciérnaga: destellos mágicos sutiles (no poderes: solo su brillo/aleteo)
for f in [92, 100, 252, 300, 316, 332]:
    for j, n in enumerate([96, 100, 103]):
        add(foley, bell(note(n), 0.5), fr(f) + j * 2400, pan=0.5, gain=0.022)
# aleteo
for f0, f1 in [(100, 150), (252, 345)]:
    n = fr(f1) - fr(f0)
    buzz = band_noise(n, 300, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t[:n]))
    add(foley, buzz * np.hanning(n), fr(f0), pan=0.3, gain=0.012)
# whoosh al salir disparada
n = int(0.5 * SR)
add(foley, band_noise(n, 400, 5000) * np.hanning(n) ** 2, fr(248), pan=0.2, gain=0.12)

mix = music * 1.0 + voice * 1.0 + amb + foley
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix *= 0.89 / np.abs(mix).max()
out = os.path.join(ROOT, 'assets', 'soundtrack.wav')
with wave.open(out, 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
for name, b in (('music', music), ('voice', voice), ('amb', amb), ('foley', foley)):
    print(name, 'rms %.4f' % np.sqrt((b ** 2).mean()))
print(out)
