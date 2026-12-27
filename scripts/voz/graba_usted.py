"""Graba en audio las respuestas de «usted» (lina/u/)"""
from motor import *
import sys,time
def clave(t):
    h=0x811c9dc5
    for c in re.sub(r'\s+',' ',t).strip(): h=((h^ord(c))*0x01000193)&0xffffffff
    a='0123456789abcdefghijklmnopqrstuvwxyz'; o=''
    while h: o=a[h%36]+o; h//=36
    return o
def lufs(w):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
yo=int(sys.argv[1]); T=sorted(json.load(open('ulista.json'))); os.makedirs('u',exist_ok=True); t0=time.time()
for i,t in enumerate(T):
    s=f'u/{clave(t)}.mp4'
    if i%2!=yo or os.path.exists(s): continue
    if time.time()-t0>520: print('sigue',i); break
    x,sr,W=voz(t); w=f'/tmp/gu{yo}.wav'; sf.write(w,x,sr); g=-16.8-lufs(w)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af',f'volume={g}dB,alimiter=limit=0.84:level=false','-ar','44100','-ac','1','-c:a','aac','-b:a','64k','-f','mp4','-movflags','+faststart','/tmp/gu%d.m4a'%yo],check=True); os.replace('/tmp/gu%d.m4a'%yo,s) if False else __import__('shutil').move('/tmp/gu%d.m4a'%yo,s)
    m=[z for z in W if z[0]>.08]
    if m: print(clave(t),m,flush=True)
else: print('FIN')
