from compara import *
SR=48000
def sib(x):
    S=np.abs(librosa.stft(x,n_fft=1024,hop_length=240))**2; f=np.fft.rfftfreq(1024,1/SR)
    lo=S[(f>100)&(f<2500)].sum(0); hi=S[(f>=3500)&(f<12000)].sum(0); t=S.sum(0); v=t>np.percentile(t,95)*10**-3.8
    m=(hi>1.5*lo)&v; r=[];i=0
    while i<len(m):
        if m[i]:
            j=i
            while j<len(m) and m[j]: j+=1
            if j-i>=6: r.append((i,j))
            i=j
        else: i+=1
    P=np.mean([S[:,a:b].mean(1) for a,b in r],0); g=(f>2000)&(f<14000); c=(f[g]*P[g]).sum()/P[g].sum(); pk=f[g][np.argmax(P[g])]
    voc=np.median(t[(lo>4*hi)&v]); niv=np.median([10*np.log10(t[a:b].mean()/voc) for a,b in r]); d=np.array([(b-a)*5 for a,b in r])
    b=[10*np.log10(P[(f>=p)&(f<q)].mean()/P[g].mean()) for p,q in [(2000,3000),(3000,4000),(4000,5000),(5000,6000),(6000,7000),(7000,8500),(8500,10000),(10000,13000)]]
    return [np.median(d),np.percentile(d,85),d.max(),c,pk,niv,len(r)/(v.sum()*.005)],b
def tabla(t,fs):
    Q=[sib(rd(f,SR)) for f in fs]; a=np.mean([q[0] for q in Q],0); b=np.mean([q[1] for q in Q],0); print(f'{t:14} dur {a[0]:.0f} p85 {a[1]:.0f} max {a[2]:.0f} ms | centro {a[3]:.0f} pico {a[4]:.0f} Hz | nivel {a[5]:.1f} dB | por s {a[6]:.2f} |',b.round(1))
if __name__=='__main__':
    tabla('HeyGen',[R+'r/'+n+'.mp4' for n in H]); tabla('antes',['orig/r/'+n+'.mp4' for n in M]); tabla('ahora',['tono/r/'+n+'.mp4' for n in M])
