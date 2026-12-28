from motor import *
import sys,time,shutil
t0=time.time(); yo=int(sys.argv[1]); LIM=float(sys.argv[2])
src=open('gu2.py').read(); ns={}; exec('import re\n'+src[src.index('def clave'):src.index('def lufs')],ns); clave=ns['clave']
def lufs(w):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
s=open('/home/claude/repo/paginas/celular/app.html').read(); L=json.load(open('lista.json'))
V=re.findall(r"'(\w+)'",re.search(r'const VOZ = new Set\(\[(.*?)\]\)',s)[1]); U=re.findall(r"'(\w+)'",re.search(r'const VOZU = new Set\(\[(.*?)\]\)',s)[1])
C={clave(x['t']):x['t'] for x in L['cortos']}|{clave(x[1]):x[1] for x in json.load(open('falta.json')).values()}|{clave(t):t for t in re.findall(r"'([^'\n]{25,})'",s)}
CU={clave(t):t for t in json.load(open('/home/claude/repo/scripts/voz/ulista.json'))}
fv=[k for k in V if k not in C]; fu=[k for k in U if k not in CU]
J=[('r',x['f'][2:],x['t']) for x in L['largos']]+[('v',k,C[k]) for k in V if k in C]+[('u',k,CU[k]) for k in U if k in CU]
if LIM==0: print(len(J),'sin texto v',fv,'u',fu); sys.exit()
B=None
for i,(d,k,t) in enumerate(J):
    o=f'v3/{d}/{k}.mp4'; os.makedirs(os.path.dirname(o),exist_ok=True)
    if i%2!=yo or os.path.exists(o): continue
    if time.time()-t0>LIM: print('sigue',i,len(J)); break
    T=f'/tmp/t3_{yo}.mp4'
    try:
        if d=='u':
            x,sr,W=voz(t); w=f'/tmp/t3_{yo}.wav'; sf.write(w,x,sr); g=-16.8-lufs(w)
            subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af',f'volume={g}dB,alimiter=limit=0.84:level=false','-ar','44100','-ac','1','-c:a','aac','-b:a','64k','-f','mp4','-movflags','+faststart',T],check=True); mal=[z for z in W if z[0]>.08]
        else:
            B=B or biblioteca(); r=hacer(t,T,B,**(dict(crf='26',mr='750k') if d=='r' else dict(crf='27',mr='650k'))); mal=r['mal']
        shutil.move(T,o); print(i,k,mal or '',flush=True)
    except Exception as e: print('ERROR',d,k,repr(e)[:300],flush=True)
else: print('FIN',yo)
