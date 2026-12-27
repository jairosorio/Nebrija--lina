from preg import *
import re
src=open('var.py').read(); V={}; exec(src[src.index('V={'):src.index("LIM=")],V); V=V['V']
L=json.load(open('lista.json')); s=open(C+'/app.html').read()
S=dict()
with sync_playwright() as p:
    b=abrir(p); n=pag(b,'nuevo')
    n.evaluate("()=>{try{const k=Object.keys(localStorage);}catch(e){}}")
    # activar usted
    n.evaluate("x=>__t.ask(x)",'¿puede tratarme de usted?'); n.wait_for_timeout(1300)
    T=lambda x:n.evaluate("x=>__t.T(x)",x)
    for x in L['cortos']:
        t=T(x['t']); S.setdefault(t,['corto',x['t']])
    def di(q,prev=None):
        if prev is not None: n.evaluate("x=>__t.u(x)",prev)
        n.evaluate("x=>__t.ask(x)",q); n.wait_for_timeout(1050)
        t=n.evaluate("()=>document.querySelector('#say').textContent"); return t
    P=n.evaluate("()=>__t.L.DATA.programas.programas.map(x=>x.nombre||x.nombre_lina||JSON.stringify(x).slice(0,80))"); print(P[:3])
    P=[ ('grado en ' if i<8 else 'máster en ')+x for i,x in enumerate(P)]
    Q=[x for v in V.values() for x in v]+['Quiero información del '+x for x in P]+['hola','quién fue Elio','eres un robot','queja','sociedad','quiero un reembolso','xyzzy','xyzzy','no sé','4','20 horas','Colombia','Ecuador','México','Perú','sí','repite']
    for q in Q:
        t=di(q,''); S.setdefault(t,['dicho',q])
    print(n.er)
json.dump(S,open('ulista.json','w'),ensure_ascii=False,indent=0)
print(len(S),sum(map(len,S)))
