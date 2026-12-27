from motor import *
import sys
L=json.load(open('lista.json')); J={x['f']:x['t'] for x in L['largos']}|{'v/'+x['k']:x['t'] for x in L['cortos']}
yo=int(sys.argv[1])
def dig(t):
    for a,b in {**NUM,'2.026':'dos mil veintiséis','100%':'cien por ciento','100 %':'cien por ciento',' 30 ':' treinta '}.items(): t=t.replace(a,b)
    return t
for i,(f,t) in enumerate(sorted(J.items())):
    o=f'sal/{f}.mp4'
    if i%2!=yo or not os.path.exists(o): continue
    x=rd(o); h=oye(x); w=err(' '.join(frases(t)),dig(h)); d=len(rd(o))/16000
    v=float(subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=duration','-of','csv=p=0',o],capture_output=True,text=True).stdout)
    if w>.05 or abs(d-v)>.15: print(f,round(w,2),round(d,1),v,'|',h[:330],flush=True)
print('fin')
