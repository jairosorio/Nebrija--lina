from comun import *
import os
R='/home/claude/repo/paginas/celular/lina/r/'
M=glob.glob('*sv_*.onnx')+glob.glob('wespeaker*.onnx'); E={m:emb(m) for m in M}
refs=[rd(R+n+'.mp4') for n in ['confianza','ventaja','g-derecho','online','titulo','motivacional']]
C={m:np.mean([E[m](x) for x in refs],0) for m in M}
S='/home/claude/voz/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
sup=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(*[S+x for x in ['duration_predictor.int8.onnx','text_encoder.int8.onnx','vector_estimator.int8.onnx','vocoder.int8.onnx','tts.json','unicode_indexer.bin','voice.bin']]),num_threads=2)))
def gs(t,i=1,sp=1.0,n=16):
    g=so.GenerationConfig(); g.sid=i; g.speed=sp; g.num_steps=n; g.extra={'lang':'es'}; a=sup.generate(t,g); return np.array(a.samples,np.float32),a.sample_rate
def shift(x,sr,st,form):
    sf.write(f'/tmp/i{os.getpid()}.wav',x,sr); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/i{os.getpid()}.wav','-af',f'rubberband=pitch={2**(st/12)}:formant={form}:pitchq=quality:transients=smooth',f'/tmp/o{os.getpid()}.wav'],check=True); return sf.read(f'/tmp/o{os.getpid()}.wav',dtype='float32')[0]
if __name__=='__main__':
    T='Haces muy bien en preguntar, porque tu dinero y tu tiempo valen mucho. Nebrija es una universidad privada de Madrid, con más de treinta años. Puedes comprobarlo tú mismo. Pide siempre la información por escrito. Dime, ¿qué más necesitas para sentirte seguro?'
    x,sr=gs(T)
    for st in [0,1,2,3,4]:
        for f in ['shifted','preserved']:
            y=librosa.resample(shift(x,sr,st,f),orig_sr=sr,target_sr=16000); print(st,f,list(map(float,f0(y))),[round(float(E[m](y)@C[m]/np.linalg.norm(C[m])),2) for m in M],flush=True)
    # ceceo: energía aguda de la primera consonante
    def ag(p):
        v=[]
        for _ in range(5):
            a,s=gs(p+'.'); a,_=librosa.effects.trim(a,top_db=35); b=a[:int(.09*s)]; F=np.abs(np.fft.rfft(b))**2; fr=np.fft.rfftfreq(len(b),1/s); v.append((10*np.log10(np.mean(b**2)/np.mean(a**2)),float((F*fr).sum()/F.sum())))
        return np.mean(v,0).round(1)
    for a,b in [('Zapato','Sapato'),('Cinco cosas','Sinco cosas'),('Cena','Sena')]: print(a,ag(a),b,ag(b))
