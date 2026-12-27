import sys; sys.argv=['x',sys.argv[1]]
src=open('graba_usted.py').read(); exec(src[:src.index('yo=int')])
from motor import *
import json
yo=int(sys.argv[1])
def dig(t):
    for a,b in {'1492':'mil cuatrocientos noventa y dos','1995':'mil novecientos noventa y cinco','2026':'dos mil veintiséis','2.026':'dos mil veintiséis',' 16 ':' dieciséis ',' 20 ':' veinte ',' 30 ':' treinta ','1.':'Uno,','2.':'Dos,','3.':'Tres,','4.':'Cuatro,'}.items(): t=t.replace(a,b)
    return t
bad=[]
for i,t in enumerate(sorted(json.load(open('ulista.json')))):
    if i%2!=yo: continue
    k=clave(t); f=f'u/{k}.mp4'; h=oye(rd(f)); w=err(' '.join(frases(t)),dig(h))
    if w>.06: bad.append(k); print(k,round(w,2),'|',t[:160].replace('\n','/'),'\n   ->',h[:200],flush=True)
print('malas',bad)
