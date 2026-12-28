from comun import *
from p5 import sup,shift
import cv2,json,os,sys,numba as nb,pickle
R='/home/claude/repo/paginas/celular/lina/r/'
FPS=25
def feats(x):
    m=librosa.feature.mfcc(y=x,sr=16000,n_mfcc=13,n_fft=512,hop_length=320,n_mels=40)  # 50/s
    e=librosa.feature.rms(y=x,frame_length=640,hop_length=320)[0]; n=min(m.shape[1],len(e)); db=20*np.log10(e[:n]+1e-5); return m[:,:n].T.astype(np.float32),db
def tramos(db,minp=6,umb=-42):   # voz separada por pausas >=120 ms
    v=db>max(umb,np.percentile(db,95)-32); o=[];i=0;n=len(v)
    while i<n:
        if v[i]:
            j=i; s=0; k=i
            while k<n and s<minp:
                if v[k]: j=k; s=0
                else: s+=1
                k+=1
            if j-i>=5: o.append([i,j+1])
            i=k
        else: i+=1
    return o
def norma(m,db):
    v=db>np.percentile(db,95)-30; f=(m-m[v].mean(0))/(m[v].std(0)+1e-3); f[:,0]*=1.6; return np.clip(f,-3.5,3.5).astype(np.float32)
def biblioteca():
    if os.path.exists('bib.pkl'): return pickle.load(open('bib.pkl','rb'))
    B=[]
    for f in sorted(glob.glob(R+'*.mp4')):
        n=os.path.basename(f)[:-4]
        if n.startswith(('orientacion','m-')) or n in ('reserva','vale-la-pena','miedo','familia','grado-o-master','ahora-o-despues','entre-dos','siguiente-paso'): continue
        x=rd(f); m,db=feats(x); 
        p=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=36:64','-pix_fmt','gray','-f','rawvideo','-'],capture_output=True).stdout
        v=np.frombuffer(p,np.uint8).reshape(-1,64,36); B.append(dict(n=n,f=f,m=norma(m,db),db=db,t=tramos(db),v=v)); 
    pickle.dump(B,open('bib.pkl','wb')); return B
@nb.njit(cache=True)
def dtw(a,b):
    n,m=len(a),len(b); D=np.full((n,m),1e9,np.float32); P=np.zeros((n,m),np.int8); r=m/n
    for i in range(n):
        lo=max(0,int(i*r-0.22*m-6)); hi=min(m,int(i*r+0.22*m+7))
        for j in range(lo,hi):
            c=0.
            for k in range(a.shape[1]):
                d=a[i,k]-b[j,k]; c+=d*d
            c=c**.5
            if i==0 and j==0: D[i,j]=c; continue
            best=1e9;p=0
            if i>0 and j>0 and D[i-1,j-1]<best: best=D[i-1,j-1];p=1
            if i>0 and j>1 and D[i-1,j-2]+.4<best: best=D[i-1,j-2]+.4;p=2
            if i>1 and j>0 and D[i-2,j-1]+c+.4<best: best=D[i-2,j-1]+c+.4;p=3
            D[i,j]=best+c;P[i,j]=p
    return D,P
def camino(P,n,m):
    i,j=n-1,m-1; o=[]
    while True:
        o.append((i,j)); p=P[i,j]
        if p==0: break
        i,j=(i-1,j-1) if p==1 else (i-1,j-2) if p==2 else (i-2,j-1)
        if p==3: o.append((i+1,j+.5))
    return np.array(o[::-1],float)
# ---------- voz
def orto(t):
    t=t.replace('LINA','Lina').replace('QS Stars','cu ese Estars').replace('Icetex','Isetex').replace('MIM','')
    t=re.sub(r'(?i)c(?=[eiéí])',lambda m:'S' if m[0]=='C' else 's',t); t=t.replace('Z','S').replace('z','s'); return t
NUM={'2027':'dos mil veintisiete','150 ':'ciento cincuenta ','3,7':'tres coma siete','el 4 de':'el cuatro de','2026':'dos mil veintiséis','1995':'mil novecientos noventa y cinco','1492':'mil cuatrocientos noventa y dos'}
def frases(t):
    t=t.replace('·','').replace('\n','. '); t=re.sub(r'\s*:\s*\.',':',t); t=re.sub(r'\.\s*\.','.',t)
    t=re.sub(r'(^|\s)([1-4])\. ',lambda m:m[1]+['Uno','Dos','Tres','Cuatro'][int(m[2])-1]+', ',t)
    for a,b in NUM.items(): t=t.replace(a,b)
    t=re.sub(r'\s*\(ADE\)','',t)
    return [x.strip() for x in re.findall(r'[^.?!]+[.?!]*',t) if re.search(r'\w',x)]
def pal(t):
    t=unicodedata.normalize('NFD',t.lower()); t=''.join(c for c in t if unicodedata.category(c)!='Mn')
    for a,b in [('z','s'),('v','b'),('h','')]: t=t.replace(a,b)
    t=re.sub(r'c(?=[ei])','s',t); return re.sub(r'[^a-z0-9 ]',' ',t).split()
def err(a,b):
    a,b=''.join(pal(a)),''.join(pal(b)); d=list(range(len(b)+1))
    for i,x in enumerate(a):
        p=d[:]; d[0]=i+1
        for j,y in enumerate(b): d[j+1]=min(p[j+1]+1,d[j]+1,p[j]+(x!=y))
    return d[-1]/max(1,len(a))
_q=None
def oye(x):
    global _q
    if _q is None: _q=asr()
    return _q(x)
MEDIO=2**(1/12)   # voz 3 («natural y más clara», escogida por Jairo): un semitono más aguda leyendo más rápido, sin proceso que la deje hueca
def una(fr):
    mejor=None
    for k in range(5):
        g=so.GenerationConfig(); g.sid=1; g.speed=1/MEDIO; g.num_steps=16; g.extra={'lang':'es'}; a=sup.generate(orto(fr),g); x=np.array(a.samples,np.float32); sr=a.sample_rate; x=librosa.resample(x,orig_sr=sr,target_sr=int(sr/MEDIO)).astype(np.float32)
        y=librosa.resample(x,orig_sr=sr,target_sr=16000); _,(s,e)=librosa.effects.trim(y,top_db=38,frame_length=512,hop_length=128)
        x=x[max(0,int((s/16000-.03)*sr)):int((e/16000+.06)*sr)]; y=np.pad(librosa.resample(x,orig_sr=sr,target_sr=16000),(4000,4000))
        w=err(fr,oye(y)); 
        if mejor is None or w<mejor[0]: mejor=(w,x,sr)
        if w<=.04: break
    return mejor
def color(x,sr):
    """Voz 3: solo un poco menos de retumbo y la «s» suave; conserva cuerpo y aire"""
    from color import pinta,F
    v=np.interp(F,[0,60,90,160,300,24000],[-8,-6,-3,-1.5,0,0]); s=np.interp(F,[0,3000,5000,7000,9000,12000,24000],[0,-2,-4,-5,-6,-6,-6])
    y=pinta(librosa.resample(x,orig_sr=sr,target_sr=48000),v,s); return librosa.resample(y,orig_sr=48000,target_sr=sr)
def voz(t):
    P=[];W=[];sr=44100
    F=frases(t)
    for i,fr in enumerate(F):
        w,x,sr=una(fr); W.append((round(w,2),fr)); n=int(.008*sr); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n); P.append(x)
        if i<len(F)-1: P.append(np.zeros(int((.42 if not F[i+1].startswith(('¿')) else .34)*sr),np.float32))
    x=np.concatenate([np.zeros(int(.32*sr),np.float32)]+P+[np.zeros(int(.6*sr),np.float32)]); return color(x,sr),sr,W
# ---------- imagen
REPOSO='/home/claude/repo/paginas/celular/lina/escucha-media.mp4'
def con_reposo(B):
    if B[-1]['n']=='reposo': return B
    p=subprocess.run(['ffmpeg','-v','error','-i',REPOSO,'-vf','scale=36:64','-pix_fmt','gray','-f','rawvideo','-'],capture_output=True).stdout
    return B+[dict(n='reposo',f=REPOSO,t=[],m=np.zeros((1,13),np.float32),db=None,v=np.frombuffer(p,np.uint8).reshape(-1,64,36))]
COLA=16   # cuadros de más: LINA vuelve a quedar quieta
def elegir(x16,B):
    m,db=feats(x16); A=norma(m,db); T=tramos(db); C=[]
    for a,b in T:
        n=b-a; L=[]
        for ci,c in enumerate(B):
            t=c['t']
            for i in range(len(t)):
                for j in range(i,min(i+3,len(t))):
                    s,e=t[i][0],t[j][1]; k=e-s
                    if k>1.5*n+4: break
                    if k<.68*n-2: continue
                    D,P=dtw(A[a:b],c['m'][s:e]); d=D[-1,-1]
                    if d<1e8: L.append((d/n+1.2*abs(np.log(k/n)),ci,i,j,s,e))
        L.sort(key=lambda z:z[0]); C.append(L[:120] if (a==T[0][0] or b==T[-1][1]) else L[:28])
    def ini(z): return B[z[1]]['v'][min(len(B[z[1]]['v'])-1,max(0,z[4]//2-2))].astype(float)
    def fin(z): return B[z[1]]['v'][min(len(B[z[1]]['v'])-1,z[5]//2+2)].astype(float)
    base=B[-1]['v'][0].astype(float)
    J=[[z[0]+.7*np.abs(ini(z)-base).mean() for z in C[0]]]; Q=[]
    for i in range(1,len(C)):
        f=[fin(z) for z in C[i-1]]; r=[];q=[]
        for z in C[i]:
            g=ini(z); v=[J[-1][k]+.55*np.abs(f[k]-g).mean()+(1.5 if (z[1],z[2])==(C[i-1][k][1],C[i-1][k][2]) else 0) for k in range(len(f))]; k=int(np.argmin(v)); r.append(v[k]+z[0]*min(1.5,(T[i][1]-T[i][0])/60)); q.append(k)
        J.append(r);Q.append(q)
    J[-1]=[J[-1][k]+1.1*np.abs(fin(z)-base).mean() for k,z in enumerate(C[-1])]
    k=int(np.argmin(J[-1])); S=[C[-1][k]]
    for i in range(len(C)-1,0,-1): k=Q[i-1][k]; S.append(C[i-1][k])
    S=S[::-1]; N=int(np.ceil(len(x16)/16000*FPS)); plan=[None]*N; cortes=[]
    from scipy.ndimage import gaussian_filter1d as g1
    for i,((a,b),z) in enumerate(zip(T,S)):
        c=B[z[1]]; D,P=dtw(A[a:b],c['m'][z[4]:z[5]]); w=camino(P,b-a,z[5]-z[4]); 
        ti=np.arange(a,b); sj=np.interp(ti-a,w[:,0],w[:,1])+z[4]; sj=np.maximum.accumulate(g1(sj,2.2,mode='nearest')); 
        ia=0 if i==0 else int(round((T[i-1][1]+a)/4)); ib=N if i==len(T)-1 else int(round((b+T[i+1][0])/4))
        nv=len(c['v']); prev=c['t'][z[2]-1][1] if z[2]>0 else 0; sig=c['t'][z[3]+1][0] if z[3]+1<len(c['t']) else 2*nv-1
        for f in range(ia,ib):
            t=f*2
            s=sj[0]-(a-t) if t<a else sj[-1]+(t-b+1) if t>=b else np.interp(t,ti,sj)
            s=np.clip(s,min(prev+4,z[4]),max(sig-5,z[5])); plan[f]=(z[1],int(np.clip(round(s/2),0,nv-1)))
        if i: cortes.append((ia,int(np.clip((a-T[i-1][1])//4+1,4,8))))
    # entra desde la pose quieta y vuelve a ella
    rp=len(B)-1; q0=max(3,T[0][0]//2-4)
    for f in range(q0): plan[f]=(rp,f)
    cortes.insert(0,(q0,min(q0,5)))
    q1=min(N-1,(T[-1][1]+1)//2+6)
    plan=plan[:q1]+[(rp,k) for k in range(N+COLA-q1)]; cortes.append((q1,6))
    return plan,cortes,[round(z[0],2) for z in S]
def render(plan,cortes,B,x,sr,sal,crf='25',mr='900k',audio=None):
    need={}
    for c,f in plan: need.setdefault(c,set()).add(f)
    CR=5; ext=[]
    N=len(plan); mez={}
    for q,CR in cortes:
        for k in range(-CR,CR):
            f=q+k
            if not 0<=f<N: continue
            u=(k+CR+.5)/(2*CR); u=u*u*(3-2*u)
            pa=plan[max(0,q-CR-1+0)] if False else None
            A0=plan[q-1]; B0=plan[q]
            ca=plan[f] if f<q else A0; cb=plan[f] if f>=q else B0
            mez[f]=(ca,cb,u)
    im={}
    for c,fs in need.items():
        v=cv2.VideoCapture(B[c]['f']); fs=set(fs); i=0; mx=max(fs)
        while i<=mx:
            if i in fs: ok,fr=v.read(); im[(c,i)]=cv2.imencode('.jpg',fr,[1,97])[1] if ok else im[(c,i-1)]
            else: v.grab()
            i+=1
    dec=lambda k:cv2.imdecode(im[k],1)
    if audio is None: sf.write('/tmp/a_%d.wav'%os.getpid(),x,sr)
    sonido=['-i',audio,'-map','0:v','-map','1:a','-c:a','copy'] if audio else ['-i','/tmp/a_%d.wav'%os.getpid(),'-af','loudnorm=I=-16.8:TP=-1.5:LRA=11,aresample=48000','-c:a','aac','-b:a','96k']
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','25','-i','-',*sonido,'-c:v','libx264','-preset','medium','-crf',crf,'-maxrate',mr,'-bufsize','1800k','-pix_fmt','yuv420p','-movflags','+faststart',sal],stdin=subprocess.PIPE)
    dis=cv2.DISOpticalFlow_create(1); gy,gx=np.mgrid[0:1280,0:720].astype(np.float32); ul=None
    def flujo(a,b):
        g=[cv2.cvtColor(cv2.resize(z,(360,640)),6) for z in (a,b)]; f=dis.calc(g[0],g[1],None); f=cv2.GaussianBlur(f,(0,0),5); return cv2.resize(f,(720,1280))*2
    for f in range(N):
        if f in mez:
            ka,kb,u=mez[f]; a,b=dec(ka),dec(kb)
            if ka!=kb:
                F,G=flujo(a,b),flujo(b,a)
                a=cv2.remap(a,gx-F[...,0]*u,gy-F[...,1]*u,1,borderMode=1); b=cv2.remap(b,gx-G[...,0]*(1-u),gy-G[...,1]*(1-u),1,borderMode=1)
            o=cv2.addWeighted(a,1-u,b,u,0)
        else: o=dec(plan[f])
        p.stdin.write(o.tobytes())
    p.stdin.close(); p.wait()
def rehacer(viejo,sal,B,**k):
    """La misma voz, con la imagen nueva"""
    B=con_reposo(B); pl,co,cs=elegir(rd(viejo),B); render(pl,co,B,None,0,sal,audio=viejo,**k)
def hacer(t,sal,B,**k):
    B=con_reposo(B); x,sr,W=voz(t); x16=librosa.resample(x,orig_sr=sr,target_sr=16000); pl,co,cs=elegir(x16,B); render(pl,co,B,x,sr,sal,**k); return dict(seg=round(len(x)/sr,1),err=max(w for w,_ in W),mal=[w for w in W if w[0]>.08],enc=cs,uniones=[int(q) for q,_ in co])
