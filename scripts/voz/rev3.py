import sys; yo=int(sys.argv[1]); a=sys.argv; sys.argv=['x','0','1']
src=open('todo3.py').read(); exec(src[:src.index('if LIM==0')])
yo=int(a[1]); from finales import mira
import subprocess
def dig(t):
    for a,b in {'1492':'mil cuatrocientos noventa y dos','1995':'mil novecientos noventa y cinco','2026':'dos mil veintiséis','2.026':'dos mil veintiséis','2027':'dos mil veintisiete','150':'ciento cincuenta',' 16 ':' dieciséis ',' 20 ':' veinte ',' 30 ':' treinta ','3,7':'tres coma siete',' 4 de':' cuatro de'}.items(): t=t.replace(a,b)
    return t
import time
t0=time.time(); hechos=set(open('ok3.txt').read().split()) if os.path.exists('ok3.txt') else set()
for i,(d,k,t) in enumerate(J):
    if i%4!=yo or d+k in hechos: continue
    if time.time()-t0>540: print('sigue',i); break
    open('ok3.txt','a').write(d+k+' ')
    f=f'v3/{d}/{k}.mp4'; x=rd(f)
    try: h=oye(x); w=err(' '.join(frases(t)),dig(h))
    except Exception as e: print('ERR',f,e); continue
    if w>.06: print(d,k,round(w,2),'\n  ',t[:330].replace('\n','/'),'\n  ',h[:330],flush=True)
print('fin',yo)
