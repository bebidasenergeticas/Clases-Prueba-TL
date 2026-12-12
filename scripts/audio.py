"""Banda sonora original, 100 % sintetizada (sin muestras de terceros).
Música alegre/mágica + viento, hojas, pájaros y efectos sincronizados con la animación.
Salida: public/audio.wav (48 kHz, estéreo, 20 s)."""
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
DUR = 20.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
t_all = np.arange(N) / SR


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2)
    R[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)


def adsr(n, a=0.005, d=0.1, s=0.6, r=0.3):
    t = np.arange(n) / SR
    e = np.where(t < a, t / a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-3)))
    rel = int(r * SR)
    if rel < n:
        e[-rel:] *= np.linspace(1, 0, rel)
    return e


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


def pluck(f, dur=1.2):
    """Karplus-Strong: guitarra/arpa suave."""
    n = int(dur * SR); p = int(SR / f)
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * np.linspace(1, 0.0, n) ** 0.5


def bell(f, dur=1.6):
    t = np.arange(int(dur * SR)) / SR
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9)
    return s * np.exp(-t * 3.2) * adsr(len(t), 0.002, 0.3, 1, 0.05)


def pad(fs, dur):
    t = np.arange(int(dur * SR)) / SR
    s = sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * 0.3 * t) * 0.4) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t) for f in fs)
    e = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
    return s * e / len(fs)


def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)


def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)


# ---------- MÚSICA: 100 bpm, Do mayor, C–G–Am–F ----------
BPM = 100; beat = 60 / BPM; bar = beat * 4
chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
bass = [36, 43, 45, 41]
start = 0.6
nbars = int((19.0 - start) / bar)
for b in range(nbars):
    t0 = start + b * bar
    c = chords[b % 4]
    add(pad([midi(m) for m in c], bar + 0.3), t0, 0, 0.08)
    if b >= 1:
        add(pluck(midi(bass[b % 4]), 1.6), t0, 0, 0.35)
        add(pluck(midi(bass[b % 4] + 7), 1.0), t0 + beat * 2, 0, 0.2)
    # arpegio
    arp = [c[0] + 12, c[1] + 12, c[2] + 12, c[1] + 12]
    for k in range(8):
        add(pluck(midi(arp[k % 4]), 0.9), t0 + k * beat / 2, 0.35 if k % 2 else -0.35, 0.16 if b >= 1 else 0.08)
    # shaker suave
    if b >= 2:
        for k in range(8):
            n = rng.normal(0, 1, int(0.06 * SR)) * np.exp(-np.arange(int(0.06 * SR)) / SR * 70)
            add(bp(n, 5000, 11000), t0 + k * beat / 2, 0.2, 0.05 if k % 2 else 0.03)

# melodía de campanitas (glockenspiel)
mel = [(76, 0), (79, 1), (81, 1.5), (79, 2), (76, 3), (74, 4), (76, 5), (79, 5.5), (83, 6), (81, 7),
       (79, 8), (76, 9), (77, 10), (76, 10.5), (74, 11), (72, 12), (74, 12.5), (76, 13), (79, 14), (84, 15)]
mstart = start + 2 * bar
for m, bt in mel:
    for rep in range(2):
        tt = mstart + (bt + rep * 16) * beat
        if tt < 18.0:
            add(bell(midi(m)), tt, 0.15, 0.12)
# acorde final con brillo
add(pad([midi(60), midi(64), midi(67), midi(72)], 2.6), 17.4, 0, 0.14)
for i, m in enumerate([72, 76, 79, 84, 88]):
    add(bell(midi(m), 2.0), 17.4 + i * 0.07, -0.5 + i * 0.25, 0.1)

music = np.stack([L, R]).copy()
L[:] = 0; R[:] = 0

# ---------- AMBIENTE ----------
noise = rng.normal(0, 1, N)
gust = 0.55 + 0.45 * np.sin(2 * np.pi * t_all * 0.11 + 1) * np.sin(2 * np.pi * t_all * 0.07)
wind = lp(noise, 500) * gust
add(wind, 0, -0.2, 0.18)
add(lp(rng.normal(0, 1, N), 420) * gust[::-1], 0, 0.3, 0.14)
# hojas (rumor de alta frecuencia modulado por ráfagas)
leaves = bp(rng.normal(0, 1, N), 3000, 9000) * np.clip(gust - 0.3, 0, 1) ** 2 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * t_all * 3.3)))
add(leaves, 0, 0.1, 0.05)


def chirp(f0=3200, f1=4600, dur=0.09):
    t = np.arange(int(dur * SR)) / SR
    f = f0 + (f1 - f0) * (t / dur) ** 0.7 + 300 * np.sin(2 * np.pi * 40 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.sin(np.pi * t / dur) ** 2


for i in range(26):
    tt = rng.uniform(0.5, 19)
    pan = rng.uniform(-0.9, 0.9)
    for k in range(rng.integers(2, 5)):
        f0 = rng.uniform(2600, 3800)
        add(chirp(f0, f0 + rng.uniform(600, 1600), rng.uniform(0.05, 0.12)), tt + k * rng.uniform(0.09, 0.16), pan, 0.05)
# bandada al fondo mientras el gato observa (8.4–12.6 s)
for k in range(10):
    add(chirp(4200, 5200, 0.06), 8.8 + k * 0.32 + rng.uniform(0, 0.1), 0.6 - k * 0.1, 0.035)

# ---------- EFECTOS ----------
def whoosh(dur=0.5, lo=300, hi=2500):
    n = int(dur * SR); t = np.arange(n) / SR
    s = bp(rng.normal(0, 1, n), lo, hi)
    return s * np.sin(np.pi * t / dur) ** 2


add(whoosh(0.45), 4.25, -0.1, 0.12)              # saludo de mano
add(whoosh(0.35), 5.2, -0.1, 0.07)
# binoculares: clic + roce
click = np.exp(-np.arange(int(0.03 * SR)) / SR * 300) * rng.normal(0, 1, int(0.03 * SR))
add(whoosh(0.5, 500, 3000), 8.15, -0.3, 0.12); add(bp(click, 1500, 6000), 8.65, -0.3, 0.25)
# saltitos del explorador: "boing" suave
for k in range(4):
    tt = 9.2 + k / 1.6
    n = int(0.25 * SR); t = np.arange(n) / SR
    f = 380 + 260 * np.exp(-t * 18) + 40 * np.sin(2 * np.pi * 18 * t)
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14), tt, -0.6, 0.12)
# destellos mágicos (alegría 12 s) y glissando de aventura (16.5 s)
for i, m in enumerate([84, 88, 91, 96]):
    add(bell(midi(m), 0.9), 12.25 + i * 0.06, 0.2, 0.07)
    add(bell(midi(m - 5), 0.9), 12.8 + i * 0.06, 0.6, 0.05)
for i, m in enumerate(range(72, 97, 2)):
    add(bell(midi(m), 0.7), 16.4 + i * 0.045, -0.6 + i * 0.1, 0.05)

amb = np.stack([L, R])
mix = music * 0.9 + amb
# fundido
fade = np.minimum(1, t_all / 0.8) * np.minimum(1, (DUR - t_all) / 1.2)
mix *= fade
mix /= np.max(np.abs(mix)) / 0.89
wavfile.write('public/audio.wav', SR, (mix.T * 32767).astype(np.int16))
print('ok', mix.shape)
