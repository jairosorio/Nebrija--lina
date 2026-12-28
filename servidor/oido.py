"""El oído de LINA: pasa la voz a texto en este computador (Whisper small). El sonido no sale de aquí."""
import hashlib, re, tarfile, threading, urllib.request
from pathlib import Path
import numpy as np

HF = 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-small/resolve/main/'
GH = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2'
HUELLA = {'small-encoder.int8.onnx': '4cbe7b22fa9026b843b60a68640c747de05bafb1a11b57edc0e66c232d9f33a9',
          'small-decoder.int8.onnx': 'acad50b5c782696e91b55914cc5ab4f756f1532f76e22aa6fc615f39fb69a8ee',
          'small-tokens.txt': 'b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126'}
RUIDO = re.compile(r'subt[ií]tulos|amara\.org|gracias por ver|suscr[ií]b', re.I)

# Palabras que el oído suele confundir
PALABRAS = [(r'\b(de |en |por qu[eé] |la )?(n|l)?[eé](b|v)r[ií](j|g|h|ll)a\b', lambda m: (m[1] or '') + 'Nebrija'), (r'\bi[csz]e? ?te[xk]s?\b|\bictex\b', 'Icetex'), (r'\b(c[oó]mo (es|funciona|hago) (la|para la)|proceso de(?: la)?|prueba de|requisitos de) misi[oó]n\b', r'\1 admisión')]


def bajar(url, f):
    """Baja un archivo y va diciendo cuánto lleva."""
    t = f.with_name(f.name + '.parte')
    with urllib.request.urlopen(url, timeout=60) as r, open(t, 'wb') as o:
        total = int(r.headers.get('Content-Length') or 0); van = 0; dicho = -1
        while b := r.read(1 << 20):
            o.write(b); van += len(b); p = van * 100 // total if total else 0
            if p // 10 != dicho: dicho = p // 10; print(f'\r  {p} %', end='', flush=True)
    print(); t.replace(f)


def huella(f):
    h = hashlib.sha256()
    with open(f, 'rb') as x:
        while b := x.read(1 << 20): h.update(b)
    return h.hexdigest()


class Oido:
    def __init__(self, carpeta):
        import os, sherpa_onnx as so
        d = Path(carpeta) / 'whisper-small'; d.mkdir(parents=True, exist_ok=True)
        if not all((d / n).exists() for n in HUELLA): self.traer(d)
        os.chdir(d)  # así abre aunque el nombre del usuario lleve tildes
        e, c, t = HUELLA
        self.r = so.OfflineRecognizer.from_whisper(encoder=e, decoder=c, tokens=t, language='es', task='transcribe', num_threads=max(2, min(6, (os.cpu_count() or 2) // 2)))
        self.llave = threading.Lock()

    @staticmethod
    def traer(d):
        print('Bajando el oído de LINA (unos 375 megas). Solo pasa una vez...')
        try:
            for n in HUELLA:
                if not (d / n).exists(): bajar(HF + n, d / n)
            if any(huella(d / n) != h for n, h in HUELLA.items()): raise ValueError('archivo incompleto')
        except Exception:
            print('  Pruebo desde otro sitio...'); z = d / 'oido.tar.bz2'; bajar(GH, z)
            with tarfile.open(z) as t:
                for m in t:
                    n = m.name.split('/')[-1]
                    if n in HUELLA: (d / n).write_bytes(t.extractfile(m).read())
            z.unlink()
            malos = [n for n, h in HUELLA.items() if not (d / n).exists() or huella(d / n) != h]
            for n in malos: (d / n).unlink(missing_ok=True)
            if malos: raise ValueError('no se pudo bajar el oído')

    def oir(self, crudo):
        """crudo: sonido de 16 bits a 16000 por segundo, de un solo canal."""
        x = np.frombuffer(crudo[:len(crudo) // 2 * 2], '<i2').astype(np.float32) / 32768
        if len(x) < 4000 or np.abs(x).max() < .002: return ''
        x = x * min(20, .5 / np.abs(x).max()); x = np.concatenate([np.zeros(3200, np.float32), x, np.zeros(8000, np.float32)])
        with self.llave: s = self.r.create_stream(); s.accept_waveform(16000, x); self.r.decode_stream(s); t = s.result.text.strip()
        t = re.sub(r'\[[^\]]*\]|\([^)]*\)|\*[^*]*\*|♪', '', t).strip()
        if RUIDO.search(t) or not re.search(r'\w', t): return ''
        for a, b in PALABRAS: t = re.sub(a, b, t, flags=re.I)
        return t[:600]
