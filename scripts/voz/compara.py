from comun import *
import json,sys
from scipy.signal import welch
R='/home/claude/repo/paginas/celular/lina/'
H=['confianza','ventaja','g-derecho','online','titulo','motivacional','dinero','por-que-nebrija','g-ade','g-turismo','inicio','seguridad']
M=['m-negocios','m-personas','m-destinos','m-eventos','m-relaciones','m-cuantica','m-temprana','reserva','miedo','familia','entre-dos','vale-la-pena']
B=[(80,200),(200,400),(400,800),(800,1500),(1500,2500),(2500,4000),(4000,6000),(6000,8000),(8000,11000),(11000,15000)]
def med(n):
    x=rd(R+'r/'+n+'.mp4',48000); y=rd(R+'r/'+n+'.mp4'); f,P=welch(x,48000,nperseg=4096); r=[10*np.log10(P[(f>=a)&(f<b)].mean()) for a,b in B]; r=np.array(r)-10*np.log10(P[(f>=200)&(f<4000)].mean())
    e=librosa.feature.rms(y=y,frame_length=640,hop_length=320)[0]; db=20*np.log10(e+1e-6); v=db>np.percentile(db,95)-32
    on=librosa.onset.onset_detect(y=y,sr=16000,units='time'); return np.r_[r,f0(y),v.mean(),len(on)/(v.sum()*.02),np.percentile(db[v],95)-np.percentile(db[v],20)]
if __name__=='__main__':
    a=np.array([med(n) for n in H]); b=np.array([med(n) for n in M]); N=[f'{p}-{q}' for p,q in B]+['tono bajo','tono medio','tono alto','% hablando','golpes/s','dinamica']
    for n,x,sx,y in zip(N,a.mean(0),a.std(0),b.mean(0)): print(f'{n:12} HeyGen {x:7.2f} ±{sx:.2f}  nuestra {y:7.2f}  dif {y-x:+.2f}')
    for m in glob.glob('*sv_*.onnx')+glob.glob('wespeaker*.onnx'):
        E=emb(m); h=np.array([E(rd(R+'r/'+n+'.mp4')) for n in H]); o=np.array([E(rd(R+'r/'+n+'.mp4')) for n in M]); c=h.mean(0);c/=np.linalg.norm(c); print(m[:22],'HeyGen consigo',(h@c).mean().round(2),'nuestra',(o@c).mean().round(2))
