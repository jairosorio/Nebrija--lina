"""Arma la carpeta para el computador de casa. Uso: python servidor/empacar.py salida.zip"""
import sys, zipfile
from pathlib import Path
A = Path(__file__).resolve().parent
with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED) as z:
    for n in ['INICIAR.bat', 'INICIAR-Mac.command', 'LEEME.txt', 'servidor.py', 'voz.py', 'oido.py', 'datos.py', 'panel.html', 'saber.md', 'ajustes.json']:
        i = zipfile.ZipInfo('Lina-en-casa/' + n, (2026, 12, 27, 0, 0, 0)); i.external_attr = (0o755 if n.endswith('.command') else 0o644) << 16; i.compress_type = 8; z.writestr(i, (A / n).read_bytes())
    z.write(A.parent / 'paginas/celular/app.html', 'Lina-en-casa/app.html')
