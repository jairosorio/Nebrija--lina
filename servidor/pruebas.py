"""Revisa los candados de LINA en casa, con una inteligencia artificial de mentira. Uso: python pruebas.py"""
import json, os, tempfile, threading, unittest, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DICE = {'t': 'Claro que sí. ¿Qué te gusta?'}; VISTO = []


class Falsa(BaseHTTPRequestHandler):
    def log_message(s, *a): pass
    def do_POST(s):
        VISTO.append((json.loads(s.rfile.read(int(s.headers['Content-Length']))), dict(s.headers)))
        b = json.dumps({'content': [{'type': 'thinking', 'thinking': 'x'}, {'type': 'text', 'text': DICE['t']}], 'stop_reason': 'end_turn', 'usage': {'input_tokens': 4000, 'output_tokens': 100}}).encode()
        s.send_response(200); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)


api = ThreadingHTTPServer(('127.0.0.1', 0), Falsa); threading.Thread(target=api.serve_forever, daemon=True).start()
os.environ.update(LINA_CASA=tempfile.mkdtemp(), LINA_API=f'http://127.0.0.1:{api.server_address[1]}', LINA_PUERTO='8799')
import servidor as S
S.GASTO = S.Gasto(); S.CEREBRO = S.Cerebro('clave-secreta-123')
casa = S.Casa(('127.0.0.1', 8799), S.Puerta); threading.Thread(target=casa.serve_forever, daemon=True).start()


def pide(cuerpo=None, ruta='/api/lina', **h):
    H = {'Content-Type': 'application/json', 'Origin': 'http://localhost:8799', 'Host': 'localhost:8799'} if cuerpo is not None else {'Host': 'localhost:8799'}
    H.update({k.replace('_', '-'): v for k, v in h.items()})
    q = urllib.request.Request('http://127.0.0.1:8799' + ruta, None if cuerpo is None else json.dumps(cuerpo).encode(), H)
    try:
        with urllib.request.urlopen(q) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()


def di(*t, ia='Claro que sí. ¿Qué te gusta?', **k):
    DICE['t'] = ia; S.TURNOS.clear(); c, b = pide({'mensajes': [{'quien': 'u' if i % 2 == 0 else 'l', 'texto': x} for i, x in enumerate(t)], **k}); return json.loads(b) if c == 200 else c


class Candados(unittest.TestCase):
    def test_contesta(s): s.assertEqual(di('hola')['texto'], 'Claro que sí. ¿Qué te gusta?')
    def test_precios(s):
        for x in ['Cuesta 5.460 euros.', 'Vale 6750 €.', 'Son 3 millones de pesos.', 'Son US$ 2000']: s.assertEqual(di('¿cuánto vale?', ia=x)['texto'], S.SEGURA, x)
    def test_cifras_inventadas(s):
        s.assertEqual(di('fechas', ia='Empieza el 27 de septiembre de 2031.')['texto'], S.SEGURA)
        s.assertIn('150', di('icetex', ia='Son 150 becas del 50 % y cierran el 4 de febrero de 2027.')['texto'])
        s.assertIn('45', di('tengo 45 años', ia='A los 45 años también se puede.')['texto'])
    def test_promesas(s):
        s.assertEqual(di('x', ia='Tienes empleo garantizado.')['texto'], S.SEGURA)
        s.assertNotEqual(di('x', ia='Nadie te puede dar un empleo garantizado.')['texto'], S.SEGURA)
    def test_no_es_humana(s): s.assertIn('asistente virtual', di('¿eres real?', ia='Sí, soy una persona real.')['texto'])
    def test_riesgo_no_va_a_la_ia(s):
        n = len(VISTO); r = di('quiero hacerme daño'); s.assertEqual(r['texto'], S.AYUDA); s.assertEqual(len(VISTO), n)
    def test_tarjeta_no_sale(s): di('mi tarjeta es 4111 1111 1111 1111'); s.assertNotIn('4111', json.dumps(VISTO[-1][0]['messages']))
    def test_limpia(s): s.assertEqual(di('x', ia='**Hola** 😀 LINA\n- uno')['texto'], 'Hola Lina uno')
    def test_corta(s): s.assertLessEqual(len(di('x', ia='Esto es una frase larga de prueba. ' * 40)['texto']), 480)
    def test_puerta(s):
        ok = {'mensajes': [{'quien': 'u', 'texto': 'hola'}]}
        s.assertEqual(pide(ok, Origin='https://otra.com')[0], 403); s.assertEqual(pide(ok, Host='malo.com')[0], 403); s.assertEqual(pide(ok, Content_Type='text/plain')[0], 403)
        s.assertEqual(pide({'mensajes': 'x'})[0], 400); s.assertEqual(pide({'mensajes': [{'quien': 'u', 'texto': 'x' * 30000}]})[0], 403)
    def test_archivos(s):
        for r in ['/servidor.py', '/ajustes.json', '/../servidor.py', '/%2e%2e/servidor.py', '/lina/../../servidor.py', '/clave.txt', '/saber.md', '/voz/aaaaaaaaaaaa/0.wav']: s.assertEqual(pide(ruta=r)[0], 404, r)
    def test_clave_no_sale(s):
        c, b = pide(ruta='/'); s.assertEqual(c, 200); s.assertNotIn(b'clave-secreta', b); s.assertIn(b'LINA_SERVIDOR=', b)
    def test_motivo(s):
        import io
        E = lambda c, m: urllib.error.HTTPError('', c, '', {}, io.BytesIO(json.dumps({'error': {'message': m}}).encode()))
        s.assertIn('no tiene saldo', S.motivo(E(400, 'Your credit balance is too low to access the Anthropic API.')))
        s.assertIn('campo malo', S.motivo(E(400, 'campo malo'))); s.assertNotIn('saldo', S.motivo(E(400, 'campo malo')))
    def test_oido(s):
        q = lambda b, **h: urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8799/api/oir', b, {'Host': 'localhost:8799', 'Origin': 'http://localhost:8799', 'Content-Type': 'application/x-lina-voz', **h}))
        for b, h, cod in [(b'x' * 100, {'Origin': 'https://otra.com'}, 403), (b'x' * 900000, {}, 403), (b'x' * 100, {}, 503)]:
            try: q(b, **h); s.fail()
            except urllib.error.HTTPError as e: s.assertEqual(e.code, cod)
            except (ConnectionError, urllib.error.URLError): s.assertEqual(cod, 403)
    def test_limite_por_minuto(s):
        S.TURNOS.clear(); m = {'mensajes': [{'quien': 'u', 'texto': 'hola'}]}; R = [json.loads(pide(m)[1]) for _ in range(S.AJ['preguntas_por_minuto'] + 1)]; s.assertEqual(R[-1], {'error': 'despacio'})
    def test_tope(s):
        h = S.GASTO.hoy(); a = S.GASTO.d.get(h, 0); S.GASTO.d[h] = S.AJ['tope_dia_usd']; s.assertEqual(di('hola'), {'error': 'tope'}); S.GASTO.d[h] = a


if __name__ == '__main__': unittest.main()
