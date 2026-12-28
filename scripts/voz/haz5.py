from hazvoces import *
O=[]
def add(n,x): sale(n,x); y=librosa.resample(x,orig_sr=SR,target_sr=16000); O.append(n); print(n,round(len(x)/SR,1),[round(float(z)) for z in f0(y)],flush=True)
K='kokoro-multi-lang-v1_0/'
kk=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=K+'model.onnx',voices=K+'voices.bin',tokens=K+'tokens.txt',data_dir=K+'espeak-ng-data',lang='es'),num_threads=2)))
for n,i in (('09-dora',28),('10-sarah',9),('11-bella',2)):
    g=[kk.generate(f.replace('Lina','Lina'),sid=i,speed=.95) for f in FR]; add(n,une([rec(np.array(z.samples,np.float32)) for z in g],g[0].sample_rate))
x=rd('/home/claude/repo/paginas/celular/lina/r/online.mp4',SR); e=np.convolve(x**2,np.ones(9600),'same'); a=int(6*SR); b=a+int(np.argmin(e[a:int(9.4*SR)])); sale('00-heygen',x[:b]); print('corte',b/SR)
q=asr()
for n in O+['00-heygen']: print(n,q(rd(f'voces/{n}.mp3')))
