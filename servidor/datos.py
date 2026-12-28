"""La libreta de LINA: prospectos y preguntas nuevas. Todo queda en este computador."""
import csv, datetime, io, re, sqlite3, threading, unicodedata
from pathlib import Path

ESTADOS = ['Nuevo', 'Contactado', 'Interesado', 'Enviado a Nebrija', 'Matriculado', 'No sigue']
VENCE = 120  # días: después de esto, una respuesta aprobada se revisa otra vez
VACIAS = set('a al el la los las un una unos unas de del en por para y e o u que me mi se lo le es son hola lina por favor oye pues bueno yo tu usted quisiera quiero saber puedes puede decirme dime'.split())


def norma(t): return ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if unicodedata.category(c) != 'Mn')
def ahora(): return datetime.datetime.now().isoformat(' ', 'seconds')


def clave(t, usted=False):
    """Las palabras que importan, sin orden. «no» y los números cuentan, para no confundir preguntas distintas."""
    return ('u|' if usted else 't|') + ' '.join(sorted({w for w in re.findall(r'[a-z0-9]+', norma(t)) if w not in VACIAS}))


def personal(t):
    """¿La pregunta trae datos que identifican a alguien? Entonces no se guarda."""
    return bool(re.search(r'@|(\d[ .-]?){6,}|me llamo|mi nombre|soy [A-ZÁÉÍÓÚÑ][a-záéíóúñ]+|mi (cedula|correo|telefono|celular|direccion)', t) or re.search(r'cedula|pasaporte n', norma(t)))


class Libreta:
    def __init__(s, carpeta):
        s.c = Path(carpeta); s.c.mkdir(parents=True, exist_ok=True); s.f = s.c / 'libreta.db'; s.l = threading.Lock()
        s.d = sqlite3.connect(s.f, check_same_thread=False); s.d.row_factory = sqlite3.Row
        s.d.execute('pragma secure_delete=on')
        s.d.executescript('''create table if not exists prospectos(id integer primary key, creado text, nombre text, pais text, programa text, contacto text, permiso text, permiso_nebrija text, estado text default 'Nuevo', nota text default '', prueba integer);
        create table if not exists respuestas(id integer primary key, creada text, revisada text, clave text unique, pregunta text, respuesta text, estado text, veces integer default 1);'''); s.d.commit(); s.copia()
    def _(s, q, *a):
        with s.l: r = s.d.execute(q, a).fetchall(); s.d.commit(); return [dict(x) for x in r]
    def copia(s):
        """Una copia por día; se guardan las últimas siete."""
        d = s.c / 'copias-libreta'; d.mkdir(exist_ok=True); f = d / f'libreta-{datetime.date.today()}.db'
        if not f.exists():
            with s.l:
                o = sqlite3.connect(f); s.d.backup(o); o.close()
        for v in sorted(d.glob('libreta-*.db'))[:-7]: v.unlink()
    # ---- prospectos
    def anotar(s, p, texto, texto_nebrija, prueba):
        h = ahora(); s._('insert into prospectos(creado,nombre,pais,programa,contacto,permiso,permiso_nebrija,prueba) values(?,?,?,?,?,?,?,?)', h, p['nombre'], p['pais'], p['programa'], p['contacto'], f'{h} · {texto}', f'{h} · {texto_nebrija}' if p['nebrija'] else '', int(prueba)); s.copia()
    def prospectos(s): return s._('select * from prospectos order by id desc')
    def cambiar(s, i, estado, nota):
        p = s._('select permiso_nebrija from prospectos where id=?', i)
        if not p: return 'Ya no está en la lista.'
        if estado not in ESTADOS: return 'Ese estado no existe.'
        if estado in ('Enviado a Nebrija', 'Matriculado') and not p[0]['permiso_nebrija']: return 'Esta persona no autorizó compartir sus datos con Nebrija.'
        s._('update prospectos set estado=?, nota=? where id=?', estado, nota[:500], i); return ''
    def borrar(s, i):
        """Se borra también de las copias, porque la persona tiene derecho a eso."""
        s._('delete from prospectos where id=?', i)
        for f in (s.c / 'copias-libreta').glob('libreta-*.db'):
            o = sqlite3.connect(f); o.execute('pragma secure_delete=on'); o.execute('delete from prospectos where id=?', (i,)); o.commit(); o.close()
    def tabla(s):
        o = io.StringIO(); w = csv.writer(o, delimiter=';'); w.writerow(['Fecha', 'Nombre', 'País', 'Programa', 'Contacto', 'Estado', 'Nota', 'Autoriza contacto', 'Autoriza enviar a Nebrija', 'Prueba'])
        seguro = lambda x: "'" + x if x[:1] in '=+-@\t' else x
        for p in s.prospectos(): w.writerow([seguro(str(x)) for x in (p['creado'], p['nombre'], p['pais'], p['programa'], p['contacto'], p['estado'], p['nota'], p['permiso'], p['permiso_nebrija'] or 'No', 'Sí' if p['prueba'] else 'No')])
        return '\ufeff' + o.getvalue()
    # ---- preguntas
    def guardada(s, t, usted):
        r = s._('select * from respuestas where clave=? and estado=?', clave(t, usted), 'Aprobada')
        if not r or (datetime.datetime.now() - datetime.datetime.fromisoformat(r[0]['revisada'])).days > VENCE: return ''
        s._('update respuestas set veces=veces+1 where id=?', r[0]['id']); return r[0]['respuesta']
    def apuntar(s, t, usted, respuesta):
        k = clave(t, usted)
        if personal(t) or len(k) < 6: return
        s._('''insert into respuestas(creada,clave,pregunta,respuesta,estado) values(?,?,?,?,?) on conflict(clave) do update set veces=veces+1, respuesta=case when respuestas.respuesta='' then excluded.respuesta else respuestas.respuesta end''', ahora(), k, t[:300], respuesta, 'Por revisar')
    def respuestas(s):
        L = s._("select * from respuestas order by estado='Por revisar' desc, veces desc, id desc limit 500"); h = datetime.datetime.now()
        for r in L: r['vencida'] = r['estado'] == 'Aprobada' and (h - datetime.datetime.fromisoformat(r['revisada'])).days > VENCE; r.pop('clave')
        return L
    def revisar(s, i, respuesta, aprobar):
        respuesta = re.sub(r'\s+', ' ', respuesta).strip()[:480]
        if aprobar and not respuesta: return 'Escribe la respuesta antes de aprobarla.'
        s._('update respuestas set respuesta=?, estado=?, revisada=? where id=?', respuesta, 'Aprobada' if aprobar else 'Por revisar', ahora(), i); return ''
    def olvidar(s, i): s._('delete from respuestas where id=?', i)
