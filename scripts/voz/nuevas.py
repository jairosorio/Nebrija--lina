from motor import *
s=open('/home/claude/repo/paginas/celular/app.html').read(); B=biblioteca()
def clave(t):
    h=0x811c9dc5
    for c in re.sub(r'\s+',' ',t).strip(): h=((h^ord(c))*0x01000193)&0xffffffff
    a='0123456789abcdefghijklmnopqrstuvwxyz'; o=''
    while h: o=a[h%36]+o; h//=36
    return o
from finales import mira
for n in ('BECA_ABIERTA','BECA_CERRADA'):
    t=re.search(n+r" = '([^']*)'",s)[1]; k=clave(t); r=hacer(t,f'nuevo/v/{k}.mp4',B,crf='26',mr='750k'); print(n,k,r['seg'],r['mal'],mira(f'nuevo/v/{k}.mp4'),'|',oye(rd(f'nuevo/v/{k}.mp4')),flush=True)
