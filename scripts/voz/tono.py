"""Acerca el tono y el color de la voz propia a los videos de HeyGen. No cambia la duración: la boca sigue igual."""
from compara import *
import subprocess,os,sys
from scipy.signal import firwin2,fftconvolve
SR=48000
def ltas(xs):
    P=0
    for x in xs: x=x/np.sqrt((x**2).mean()); f,p=welch(x,SR,nperseg=4096); P=P+p
    return f,P/len(xs)
def suave(f,P,oct=1/4):
    L=10*np.log10(P+1e-12); return np.array([L[(f>=c*2**-oct)&(f<=c*2**oct)].mean() if c>40 else L[1] for c in f])
def sube(x,st,rng=1):
    i,o=f'/tmp/ti{os.getpid()}.wav',f'/tmp/to{os.getpid()}.wav'; sf.write(i,x,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',i,'-af',f'rubberband=pitch={2**(st/12)}:formant=preserved:pitchq=quality:transients=smooth',o],check=True); y=sf.read(o,dtype='float32')[0]
    return np.pad(y,(0,max(0,len(x)-len(y))))[:len(x)]
def curva(st):
    f,h=ltas([rd(R+'r/'+n+'.mp4',SR) for n in H]); f,o=ltas([sube(rd(R+'r/'+n+'.mp4',SR),st) for n in M])
    d=suave(f,h)-suave(f,o); d=np.clip(d,-26,7); d[f<70]=np.minimum(d[f<70],-12); d-=np.interp(1000,f,d)*0; return f,d
def filtro(f,d): return firwin2(4097,f/(SR/2),10**(d/20))
def pasa(x,st,k):
    y=sube(x,st) if st else x; y=fftconvolve(y,k,'same').astype(np.float32); return y
def guarda(viejo,sal,st,k):
    y=pasa(rd(viejo,SR),st,k); y=y/max(1e-6,abs(y).max())*.7; w=f'/tmp/tg{os.getpid()}.wav'; sf.write(w,y,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',viejo,'-i',w,'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-16.8:TP=-1.5:LRA=11,aresample=48000','-c:a','aac','-b:a','96k','-shortest','-movflags','+faststart',sal],check=True)
if __name__=='__main__':
    f,d=curva(1.0); k=filtro(f,d); np.save('tono.npy',k); print({c:round(float(np.interp(c,f,d)),1) for c in (100,150,250,400,700,1000,2000,3000,5000,7000,9000,12000)})
    q=asr(); mods=glob.glob('*sv_*.onnx')+glob.glob('wespeaker*.onnx'); E=[emb(m) for m in mods]; C=[]
    for e in E: c=np.mean([e(rd(R+'r/'+n+'.mp4')) for n in H],0); C.append(c/np.linalg.norm(c))
    S={st:[] for st in ('antes',0,.6,1.0,1.4)}
    for n in M[:6]:
        x=rd(R+'r/'+n+'.mp4',SR)
        for st in S:
            y=x if st=='antes' else pasa(x,st,k); y=librosa.resample(y,orig_sr=SR,target_sr=16000); S[st].append([float(e(y)@c) for e,c in zip(E,C)]+[f0(y)[1]])
    for st,v in S.items(): print(st,np.mean(v,0).round(2))
