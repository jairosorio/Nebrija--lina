from p5 import *
from motor import orto
import color as C, json, re, librosa
SR=48000
FR=['Hola, soy Lina, la asistente virtual de Nebrija.','Las clases quedan grabadas, así que estudias a la hora que puedas.','¿Qué te gustaría estudiar?']
def une(L,sr):
    P=[np.zeros(int(.15*sr),np.float32)]
    for x in L: P+= [x,np.zeros(int(.36*sr),np.float32)]
    return librosa.resample(np.concatenate(P).astype(np.float32),orig_sr=sr,target_sr=SR)
def rec(x):
    i=np.where(abs(x)>.01*abs(x).max())[0]; return x[max(0,i[0]-400):i[-1]+1200]
def lufs(w):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
def sale(n,x):
    x=x*.6/abs(x).max(); w=f'/tmp/hv.wav'; sf.write(w,x,SR); g=-17-lufs(w)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af',f'volume={g}dB,alimiter=limit=0.84:level=false','-ac','1','-c:a','libmp3lame','-b:a','128k',f'voces/{n}.mp3'],check=True)
def natural(x,fuerza=.35):
    """quita solo un poco de retumbo y suaviza la «s»; conserva cuerpo y aire"""
    F=C.F; v=np.interp(F,[0,60,90,160,300,24000],[-8,-6,-3,-1.5,0,0]); s=np.interp(F,[0,3000,5000,7000,9000,12000,24000],[0,-2,-4,-5,-6,-6,-6]); return C.pinta(x,v,s)
if __name__=='__main__':
    info={}
    crudo={}
    for i in range(10):
        L=[]; 
        for f in FR: x,sr=gs(orto(f),i); L.append(rec(x))
        crudo[i]=une(L,sr); print('super',i,[round(float(z)) for z in f0(librosa.resample(crudo[i],orig_sr=SR,target_sr=16000))],flush=True)
        np.save(f'voces/s{i}.npy',crudo[i])
