from hazvoces import *
O=[]
def add(n,x): sale(n,x); y=librosa.resample(x,orig_sr=SR,target_sr=16000); O.append(n); print(n,round(len(x)/SR,1),[round(float(z)) for z in f0(y)],flush=True)
s1=np.load('voces/s1.npy')
# actual
c=np.load('color.npz'); a=[]
L=[rec(gs(orto(f),1)[0]) for f in FR]; L=[shift(x,44100,1,'preserved') for x in L]
add('01-actual',C.pinta(une(L,44100),c['v'],c['s']))
add('02-natural',natural(s1))
k=2**(1/12); L=[rec(gs(orto(f),1,1/k)[0]) for f in FR]; J=une(L,44100); J=librosa.resample(J,orig_sr=SR,target_sr=int(SR/k)).astype(np.float32); add('03-natural-clara',natural(J))
add('04-sin-arreglos',s1)
for i,n in ((0,'05'),(2,'06'),(3,'07'),(4,'08')): add(f'{n}-super{i}',natural(np.load(f'voces/s{i}.npy')))
K='kokoro-multi-lang-v1_0/'
kk=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=K+'model.onnx',voices=K+'voices.bin',tokens=K+'tokens.txt',data_dir=K+'espeak-ng-data',lang='es-419'),num_threads=2)))
for n,i in (('09-dora',28),('10-sarah',9),('11-bella',2)):
    g=[kk.generate(f.replace('Lina','Lina'),sid=i,speed=.95) for f in FR]; add(n,une([rec(np.array(z.samples,np.float32)) for z in g],g[0].sample_rate))
for n,d,m,i in (('12-claude','vits-piper-es_MX-claude-high','es_MX-claude-high.onnx',0),('13-daniela','vits-piper-es_AR-daniela-high','es_AR-daniela-high.onnx',0),('14-sharvard','vits-piper-es_ES-sharvard-medium','es_ES-sharvard-medium.onnx',1)):
    p=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=d+'/'+m,tokens=d+'/tokens.txt',data_dir=d+'/espeak-ng-data'),num_threads=2)))
    g=[p.generate(orto(f),sid=i) for f in FR]; add(n,une([rec(np.array(z.samples,np.float32)) for z in g],g[0].sample_rate))
x=rd('/home/claude/repo/paginas/celular/lina/r/online.mp4',SR); add('00-heygen',x[:int(9.5*SR)])
q=asr()
for n in O: print(n,q(rd(f'voces/{n}.mp3')))
