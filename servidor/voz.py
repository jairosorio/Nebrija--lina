"""Voz 3 de LINA en el momento. Supertonic 3 (voz 1), un semitono más clara, con la «s» suave."""
import io, os, re, tarfile, threading, time, urllib.request, wave
from pathlib import Path
import numpy as np

NOMBRE = 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11'
URL = f'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{NOMBRE}.tar.bz2'
PIEZAS = ['duration_predictor.int8.onnx', 'text_encoder.int8.onnx', 'vector_estimator.int8.onnx', 'vocoder.int8.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin']
MEDIO = 2 ** (1 / 12)

U = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split()
D = 'x x x treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split()
C = 'x ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split()


def numero(n):
    if n < 30: return U[n]
    if n < 100: return D[n // 10] + (' y ' + U[n % 10] if n % 10 else '')
    if n == 100: return 'cien'
    if n < 1000: return C[n // 100] + (' ' + numero(n % 100) if n % 100 else '')
    if n < 1_000_000:
        m = '' if n < 2000 else re.sub(r'uno$', 'ún' if n // 1000 % 100 == 21 else 'un', numero(n // 1000)).replace('veintiún', 'veintiún') + ' '
        return m + 'mil' + (' ' + numero(n % 1000) if n % 1000 else '')
    m = n // 1_000_000
    return ('un millón' if m == 1 else numero(m) + ' millones') + (' ' + numero(n % 1_000_000) if n % 1_000_000 else '')


def _num(m):
    x = m[0]
    if len(x) > 9 or (len(x) > 1 and x[0] == '0'): return ' '.join(U[int(c)] for c in x)
    return numero(int(x))


def decible(t):
    """El texto como se dice: números en palabras y «c/z» como en Colombia."""
    t = re.sub(r'(?<=\d)[.](?=\d{3}\b)', '', t)
    t = re.sub(r'(\d+),(\d+)', lambda m: _num(re.match(r'\d+', m[1])) + ' coma ' + _num(re.match(r'\d+', m[2])), t)
    t = t.replace('%', ' por ciento').replace('€', ' euros').replace('·', '')
    t = re.sub(r'\d+', _num, t)
    t = t.replace('LINA', 'Lina').replace('QS Stars', 'cu ese Estars').replace('ECTS', 'créditos').replace('Icetex', 'Isetex').replace('ICETEX', 'Isetex').replace('MBA', 'eme be a')
    t = re.sub(r'(?i)c(?=[eiéí])', lambda m: 'S' if m[0] == 'C' else 's', t)
    return re.sub(r' +', ' ', t.replace('Z', 'S').replace('z', 's')).strip()


def frases(t):
    t = re.sub(r'\s*\n\s*', '. ', t.strip()); t = re.sub(r'([.:?!])\s*\.', r'\1', t)
    L = [x.strip() for x in re.findall(r'(?:[^.?!]|(?<=\d)\.(?=\d))+[.?!]*', t) if re.search(r'\w', x)]
    return L


NF, HP = 1024, 240


def pinta(x, sr):
    """La misma curva de la voz 3: menos retumbo y la «s» suave. No cambia la duración."""
    w = np.hanning(NF + 1)[:-1].astype(np.float32); n = len(x)
    y = np.pad(x, (NF // 2, NF)); k = 1 + (len(y) - NF) // HP
    S = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(y, NF)[::HP][:k] * w, axis=1)
    F = np.fft.rfftfreq(NF, 1 / sr); P = np.abs(S) ** 2
    lo = P[:, (F > 100) & (F < 2500)].sum(1); hi = P[:, (F >= 3500) & (F < 12000)].sum(1)
    q = np.clip((10 * np.log10((hi + 1e-12) / (lo + 1e-12)) + 4) / 8, 0, 1); q = np.convolve(np.pad(q, 2, 'edge'), np.ones(5) / 5, 'valid')[:, None]
    v = np.interp(F, [0, 60, 90, 160, 300, 24000], [-8, -6, -3, -1.5, 0, 0]); s = np.interp(F, [0, 3000, 5000, 7000, 9000, 12000, 24000], [0, -2, -4, -5, -6, -6, -6])
    Z = np.fft.irfft(S * 10 ** (((1 - q) * v + q * s) / 20), NF, axis=1) * w
    o = np.zeros(len(y)); g = np.full(len(y), 1e-6)
    for i in range(k): o[i * HP:i * HP + NF] += Z[i]; g[i * HP:i * HP + NF] += w * w
    return (o / g)[NF // 2:NF // 2 + n].astype(np.float32)


class Voz:
    def __init__(self, carpeta):
        import sherpa_onnx as so
        self.so = so; d = Path(carpeta) / NOMBRE
        if not all((d / p).exists() for p in PIEZAS): self.bajar(Path(carpeta))
        os.chdir(d)  # así abre aunque el nombre del usuario lleve tildes
        m = so.OfflineTtsSupertonicModelConfig(*PIEZAS)
        self.tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=m, num_threads=max(2, min(6, (os.cpu_count() or 2) // 2)))))
        self.llave = threading.Lock()

    @staticmethod
    def bajar(c):
        c.mkdir(parents=True, exist_ok=True); f = c / 'voz.tar.bz2'
        print('Bajando la voz de LINA. Solo pasa la primera vez y puede tardar unos minutos...')
        urllib.request.urlretrieve(URL, f)
        with tarfile.open(f) as t: t.extractall(c, filter='data')
        f.unlink()

    def decir(self, frase, ultima=False):
        """Devuelve el audio WAV de una frase."""
        g = self.so.GenerationConfig(); g.sid = 1; g.speed = 1 / MEDIO; g.num_steps = 16; g.extra = {'lang': 'es'}
        with self.llave: a = self.tts.generate(decible(frase), g)
        x = np.array(a.samples, np.float32); sr = int(a.sample_rate * MEDIO)
        b = 512; e = np.sqrt(np.array([np.mean(x[i:i + b] ** 2) for i in range(0, max(1, len(x) - b), b)]) + 1e-12); v = np.where(e > e.max() * 10 ** (-38 / 20))[0]
        x = x[max(0, v[0] * b - int(.03 * sr)):(v[-1] + 1) * b + int(.06 * sr)]
        x = pinta(x, sr); n = int(.008 * sr); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
        z = x[np.abs(x) > .01]; x = x * (.2 / (np.sqrt(np.mean(z ** 2)) if len(z) else 1)); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .2 * np.tanh((np.abs(x) - .7) / .2)), x)
        x = np.concatenate([np.zeros(int(.05 * sr)), x, np.zeros(int((.5 if ultima else .3) * sr))])
        o = io.BytesIO()
        with wave.open(o, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype('<i2').tobytes())
        return o.getvalue()
