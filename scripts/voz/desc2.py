from preg import *
with sync_playwright() as p:
    b=abrir(p)
    for v in ('nuevo','priv'):
        n=pag(b,v)
        def di(x):
            n.evaluate("x=>{__t.ask(x)}",x); n.wait_for_timeout(1250)
            return n.evaluate("()=>[(document.getElementById('bResp').getAttribute('src')||'').replace('lina/',''),document.getElementById('perfil').textContent]")
        for L in [['xyzzy','sí'],['xyzzy','la primera'],['xyzzy','la tercera','grado'],['xyzzy','requisitos','un máster'],['xyzzy','la última','Colombia','sí'],['xyzzy','todo'],['xyzzy','repite'],['xyzzy','no','blablá','quiero hablar con un asesor'],['xyzzy','patata','carreras'],['¿cuánto dura?','no entendí'],['¿grado o máster?','bachillerato','sí'],['no tengo dinero','México','sí']]:
            n.evaluate("__t.ask('hola')"); n.wait_for_timeout(1200)
            print(v,' > '.join(x+' '+str(di(x)) for x in L))
        print(n.er)
