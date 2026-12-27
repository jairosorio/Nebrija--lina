from preg import *
C=[['reqMaster','psicología','sistemas','administración','contaduría'],['masteres','psicología','administración','diseño'],['tecnologia','sistemas','ingeniería de sistemas','diseño'],['miedo','el tiempo','el dinero','la edad','trabajo'],['ahora','el dinero','el tiempo','el programa'],['porQue','trabajo','dinero','mi familia','un título'],['dinero','Colombia','bancos','Icetex'],['familia','dinero','tiempo','trabajo'],['valePena','trabajo','dinero'],['confianza','el título','dinero'],['siguiente','documentos'],['reserva','no','el precio'],['gInfantil','trabajo'],['titulo','Colombia','España'],['derecho','familia'],['asesor','gracias']]
with sync_playwright() as p:
    b=abrir(p); n=pag(b,'nuevo'); v=pag(b,'viejo')
    A={'reqMaster':'requisitos para un máster','masteres':'qué másteres hay','tecnologia':'tecnología','miedo':'me da miedo','ahora':'es buen momento para empezar','porQue':'¿por qué Nebrija?','dinero':'hay financiación','familia':'tengo que consultarlo con mi familia','valePena':'vale la pena estudiar','confianza':'es confiable','siguiente':'qué sigue ahora','reserva':'si me retiro me devuelven la plata','gInfantil':'educación infantil','titulo':'el título sirve en mi país','derecho':'derecho','asesor':'quiero un asesor'}
    for c,*R in C:
        for r in R:
            o=[]
            for m in (n,v):
                m.evaluate("x=>__t.ask(x)",A[c]); m.wait_for_timeout(1100); m.evaluate("x=>__t.ask(x)",r); m.wait_for_timeout(1100); o.append(m.evaluate("()=>document.querySelector('#say').textContent.slice(0,95).replace(/\\n/g,'/')"))
            print(c,'|',r,'|',o[0], '' if o[0]==o[1] else '\n        ANTES: '+o[1])
