from aplica import lufs,LARGOS
from comun import rd
from color import pinta
import numpy as np,soundfile as sf,subprocess,os,glob
from multiprocessing import Pool
c=np.load('color.npz')
def uno(rel):
    v='orig/'+rel; s='listo/'+rel; os.makedirs(os.path.dirname(s),exist_ok=True); y=pinta(rd(v,48000),c['v'],c['s']); y*=.5/abs(y).max(); w=f'/tmp/aq{os.getpid()}.wav'; sf.write(w,y,48000); g=-16.8-lufs(w)
    subprocess.run(['ffmpeg','-v','error','-y','-i',v,'-i',w,'-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={g}dB,alimiter=limit=0.84:level=false,aresample=48000','-ac','1','-c:a','aac','-b:a','96k','-movflags','+faststart',s],check=True)
    return abs(len(rd(v))-len(rd(s)))/16000
if __name__=='__main__':
    L=['r/'+n+'.mp4' for n in LARGOS]+['v/'+os.path.basename(x) for x in glob.glob('orig/v/*.mp4')]
    with Pool(2) as p: Q=p.map(uno,L)
    print(len(Q),max(Q))
