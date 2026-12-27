"""Color de la voz propia: una curva para la voz y otra para las «s» (suaves y claras, latinas). Sin cambiar la duración."""
import numpy as np,librosa
SR=48000;NF=1024;HP=240
F=np.fft.rfftfreq(NF,1/SR)
def esp(x): return librosa.stft(x,n_fft=NF,hop_length=HP)
def peso_s(S):
    P=np.abs(S)**2; lo=P[(F>100)&(F<2500)].sum(0); hi=P[(F>=3500)&(F<12000)].sum(0); w=np.clip((10*np.log10((hi+1e-12)/(lo+1e-12))+4)/8,0,1); return np.convolve(np.pad(w,2,'edge'),np.ones(5)/5,'valid')
def curvas(X):
    A=0;B=0;na=nb=0
    for x in X:
        x=x/np.sqrt((x**2).mean()); S=esp(x); P=np.abs(S)**2; t=P.sum(0); v=t>np.percentile(t,95)*10**-3.8; w=peso_s(S)
        a=v&(w<.1); b=v&(w>.9); A=A+P[:,a].sum(1); na+=a.sum(); B=B+P[:,b].sum(1); nb+=b.sum()
    return A/na,B/nb
def suave(P,o=1/4): L=10*np.log10(P+1e-12); return np.array([L[(F>=c*2**-o)&(F<=c*2**o)].mean() if c>90 else L[2] for c in F])
def calcula(ref,mia):
    a,b=curvas(ref); c,d=curvas(mia); v=np.clip(suave(a)-suave(c),-14,3); s=np.clip(suave(b,.33)-suave(d,.33),-16,3)
    v[F<70]=-12
    s=np.where(F>7000,np.maximum(s,s[np.argmin(abs(F-6500))]-(F-6500)/1000*1.2),s) # brillo: no apagar la «s» por arriba
    return v,s
def pinta(x,v,s):
    S=esp(x); w=peso_s(S)[None]; return librosa.istft(S*10**(((1-w)*v[:,None]+w*s[:,None])/20),hop_length=HP,length=len(x)).astype(np.float32)
