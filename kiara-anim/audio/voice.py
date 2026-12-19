"""Voz PROVISIONAL de Kiara (TTS local espeak-ng, español latinoamericano) + datos de lip-sync.

*** PISTA PROVISIONAL *** — sustituir por actriz de voz o TTS de calidad.
Para integrar otro TTS: generar assets/voice/line_XX.wav con los mismos textos y volver
a ejecutar este script con --from-wavs; el lip-sync y la mezcla se recalculan solos.
"""
import os, sys, json, subprocess, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SR = 48000
FPS = 30
LINES = [
    # (id, frame de inicio, texto)
    ("line_01", 20, "¡Hoy encontraremos algo increíble!"),
    ("line_02", 113, "¡Espera! ¿Qué fue eso?"),
    ("laugh_01", 298, "¡Ja, ja, ja!"),
    ("line_03", 350, "¡Tengo que contárselo al club!"),
]
VOICE = "es-419+f4"   # voz latinoamericana, variante femenina
SPEED, PITCH = 165, 80


def read_wav(fn):
    with wave.open(fn) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if ch > 1:
        x = x.reshape(-1, ch).mean(1)
    return x, sr


def write_wav(fn, x, sr=SR):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype(np.int16)
    if data.ndim == 2:
        ch = data.shape[1]
    else:
        ch = 1
    with wave.open(fn, 'w') as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(data.tobytes())


def resample(x, sr0, sr1):
    t1 = np.arange(int(len(x) * sr1 / sr0)) * sr0 / sr1
    return np.interp(t1, np.arange(len(x)), x).astype(np.float32)


def brighten(x):
    # leve realce de presencia (+ brillo juvenil) y compresión suave
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 + 0.6 * np.exp(-((f - 3500) / 1800) ** 2) - 0.5 * (f < 120)
    y = np.fft.irfft(X * g, len(x))
    y = np.tanh(y * 1.8) / np.tanh(1.8)
    return (y / (np.abs(y).max() + 1e-9) * 0.9).astype(np.float32)


def vowel_seq(text):
    m = {'a': 'A', 'á': 'A', 'e': 'E', 'é': 'E', 'i': 'E', 'í': 'E', 'o': 'O', 'ó': 'O', 'u': 'O', 'ú': 'O'}
    out = []
    prev_vowel = False
    for ch in text.lower():
        if ch in m:
            if not prev_vowel:
                out.append(m[ch])
            prev_vowel = True
        else:
            prev_vowel = False
    return out


def lipsync(x, text, start_frame):
    hop = SR // FPS
    n = int(np.ceil(len(x) / hop))
    env = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    env = env / env.max()
    sm = np.convolve(env, [0.25, 0.5, 0.25], mode='same')
    thr = 0.14
    peaks = [i for i in range(1, n - 1) if sm[i] >= sm[i - 1] and sm[i] > sm[i + 1] and sm[i] > 0.3]
    # separar picos demasiado cercanos
    pk = []
    for p in peaks:
        if not pk or p - pk[-1] >= 3:
            pk.append(p)
        elif sm[p] > sm[pk[-1]]:
            pk[-1] = p
    vs = vowel_seq(text)
    if pk:
        idx = np.linspace(0, len(vs) - 1, len(pk)).round().astype(int) if len(vs) != len(pk) else range(len(pk))
        pv = [vs[i] for i in idx]
    frames = {}
    for i in range(n):
        if sm[i] < thr or not pk:
            v, o = "M", 0.0
        else:
            j = int(np.argmin([abs(i - p) for p in pk]))
            v = pv[j] if sm[i] > 0.32 else "M"
            o = float(min(1.0, sm[i] * 1.3))
        frames[start_frame + i] = (v, round(o, 3))
    return frames, n


def main(from_wavs=False):
    vdir = os.path.join(ROOT, 'assets', 'voice')
    os.makedirs(vdir, exist_ok=True)
    allf, meta = {}, []
    for lid, f0, text in LINES:
        out = os.path.join(vdir, lid + '.wav')
        if not from_wavs:
            raw = os.path.join(vdir, lid + '_raw.wav')
            subprocess.run(['espeak-ng', '-v', VOICE, '-s', str(SPEED), '-p', str(PITCH), '-w', raw, text], check=True)
            x, sr = read_wav(raw)
            os.remove(raw)
            x = resample(x, sr, SR)
            # recorta silencios
            nz = np.where(np.abs(x) > 0.01)[0]
            x = x[max(0, nz[0] - 200): nz[-1] + 800]
            x = brighten(x)
            write_wav(out, x)
        x, sr = read_wav(out)
        fr, n = lipsync(x, text, f0)
        allf.update({str(k): v for k, v in fr.items()})
        meta.append(dict(id=lid, start_frame=f0, frames=n, text=text, file='assets/voice/%s.wav' % lid))
        print(lid, 'dur %.2fs' % (len(x) / SR), 'frames', f0, '->', f0 + n)
    json.dump(dict(lines=meta, visemes=allf, provisional=True, engine='espeak-ng ' + VOICE),
              open(os.path.join(ROOT, 'assets', 'lipsync.json'), 'w'), indent=1)


if __name__ == '__main__':
    main('--from-wavs' in sys.argv)
