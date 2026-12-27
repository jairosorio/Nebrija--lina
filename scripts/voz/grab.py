from motor import *
from finales import mira
s=open('/home/claude/repo/paginas/celular/app.html').read(); B=biblioteca()
def clave(t):
    h=0x811c9dc5
    for c in re.sub(r'\s+',' ',t).strip(): h=((h^ord(c))*0x01000193)&0xffffffff
    a='0123456789abcdefghijklmnopqrstuvwxyz'; o=''
    while h: o=a[h%36]+o; h//=36
    return o
blk=s[s.index('const HORAS = {'):s.index('const CIFRA')]
T=re.findall(r"\w+: '([^']*)'",blk)+re.findall(r"'(Un grado online completo pide unas veinte horas[^']*)'",s)
V=set(re.findall(r"'(\w+)'",re.search(r'const VOZ = new Set\(\[(.*?)\]\)',s)[1])); K=[]
for t in dict.fromkeys(T):
    k=clave(t)
    if k in V: print('ya',k); continue
    o=f'nuevo/v/{k}.mp4'; r=hacer(t,o,B,crf='26',mr='750k'); K.append(k); print(k,round(r['seg'],1),r['mal'],mira(o),os.path.getsize(o),'\n ',t,'\n ',oye(rd(o)),flush=True)
json.dump(K,open('grab.json','w'))
