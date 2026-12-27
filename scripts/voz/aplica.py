from tono import *
import json,re
from multiprocessing import Pool
f,h=ltas([rd(R+'r/'+n+'.mp4',SR) for n in H]); f,o=ltas([rd(R+'r/'+n+'.mp4',SR) for n in M]); d=np.clip(suave(f,h)-suave(f,o),-26,7); d[f<70]=-12
k=filtro(f,d)
LARGOS=[os.path.basename(x)[:-4] for x in glob.glob(R+'r/m-*.mp4')]+['reserva','vale-la-pena','miedo','familia','grado-o-master','ahora-o-despues','entre-dos','siguiente-paso']
def lufs(w):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
def uno(rel):
    v=R+rel; s='tono/'+rel; os.makedirs(os.path.dirname(s),exist_ok=True); y=fftconvolve(rd(v,SR),k,'same').astype(np.float32); y*=.5/abs(y).max(); w=f'/tmp/ap{os.getpid()}.wav'; sf.write(w,y,SR); g=-16.8-lufs(w)
    subprocess.run(['ffmpeg','-v','error','-y','-i',v,'-i',w,'-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={g}dB,alimiter=limit=0.84:level=false,aresample=48000','-ac','1','-c:a','aac','-b:a','96k','-movflags','+faststart',s],check=True)
    a,b=rd(v),rd(s); return rel,len(a)/16000,len(b)/16000,lufs(s),os.path.getsize(s)-os.path.getsize(v)
if __name__=='__main__':
    np.save('tono.npy',k); np.save('../repo/scripts/voz/tono.npy',k)
    L=['r/'+n+'.mp4' for n in LARGOS]+['v/'+os.path.basename(x) for x in glob.glob(R+'v/*.mp4')]
    with Pool(2) as p: Q=p.map(uno,L)
    print(len(Q),'dur max dif',max(abs(q[1]-q[2]) for q in Q),'lufs',min(q[3] for q in Q),max(q[3] for q in Q),'MB',sum(q[4] for q in Q)/1e6)
