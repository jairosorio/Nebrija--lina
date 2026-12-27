from preg import *
import re
s=open(C+'/app.html').read(); i=s.index(' const CLIPS = {'); j=s.index(' /* Historial, fichas y hoja */'); z=s[i:j]
T=set()
for m in re.finditer(r"(?:\bt: |return |\? T?\(?|DUDA_OTRA = |CUAL_REQ = |/, |\w+: )'((?:[^'\\]|\\.)*)'",z[z.index(' const ARCHIVO'):]):
    x=m[1].replace("\\'","'")
    if len(x)>28 and re.search(r'[.?!]$',x) and not x.startswith('http'): T.add(x)
usted=re.search(r"DUDA_USTED = '([^']*)'",z)[1]; ayuda=re.search(r"AYUDA = '([^']*)'",z)[1]; T-={usted,ayuda}
# respuestas que llevan el nombre del país: los más probables
P=['Colombia','Ecuador','México','Perú']
for m in re.finditer(r"'((?:[^'\\]|\\.)*)' \+ PAIS\[k\] \+ '((?:[^'\\]|\\.)*)'",z):
    T-={m[1],m[2]}
    for p in P:
        if not (p in('Colombia','Ecuador') and 'formas de pago hay para' in m[1]): T.add(m[1]+p+m[2])
with sync_playwright() as p:
    b=abrir(p); n=pag(b,'nuevo')
    K=n.evaluate("""()=>{const o=new Set();const q=['quien fue elio','eres un robot','hola','adios','xyzzy','queja','empresa','comunicación','seguridad','tecnología','educación','sociedad','másteres','grados'];
     for(const x of q)o.add(__t.L.responder(x).texto);o.add(__t.L.SALUDO);o.add(__t.L.HANDOFF);return [...o]}""")
    # másteres sin video propio
    for x in ['Quiero información del máster en Gestión Empresarial Global','Quiero información del máster en Periodismo Digital y de Datos','Quiero información del máster en Protección de Datos y Seguridad','Relaciones Internacionales','quiero un reembolso','me importan los rankings raros','¿hay ayudas?','¿cómo pago?','elio antonio']:
        n.evaluate("x=>{__t.u('');__t.ask(x)}",x); n.wait_for_timeout(1500); y=n.evaluate("()=>{const c=JSON.parse(JSON.stringify([...document.querySelectorAll('#say')].map(e=>e.textContent)));return c[0]}"); K.append(y); print(x,'=>',(y or '')[:90])
    CL=n.evaluate("()=>1"); 
    for x in K:
        if x and len(x)<420: T.add(x.strip())
    cl=dict(re.findall(r"\n  (\w+): '((?:[^'\\]|\\.)*)'",z[:z.index(' const ARCHIVO')])); T-=set(cl.values()); T={x for x in T if '${' not in x and 'está pensando' not in x}
    L=[{'k':n.evaluate('x=>__t.clave(x)',x),'t':x} for x in sorted(T)]
arch=dict(re.findall(r"(\w+): '([\w-]+)'",re.search(r'const ARCHIVO = \{(.*?)\};',z)[1]))
G=[{'k':k,'f':'r/'+arch.get(k,k),'t':v} for k,v in cl.items() if (k.startswith('m') and k[1].isupper()) or k in('reserva','valePena','miedo','familia','gradoMaster','ahora','entreDos','siguiente')]
json.dump(dict(largos=G,cortos=L),open('lista.json','w'),ensure_ascii=False,indent=0)
print(len(G),len(L),sum(len(x['t']) for x in L)/16,'s'); 
for x in L: print(x['k'],x['t'][:150].replace('\n','/'))
