import json,threading,http.server,shutil,os,subprocess,sys
from playwright.sync_api import sync_playwright
W='/tmp/t2'; shutil.rmtree(W,ignore_errors=True); os.makedirs(W)
C='/home/claude/repo/paginas/celular'
for v,src in [('nuevo',open(C+'/app.html').read()),('viejo',subprocess.run(['git','-C',C,'show','HEAD:paginas/celular/app.html'],capture_output=True,text=True).stdout),('priv',open('/home/claude/priv/app.html').read())]:
    os.makedirs(f'{W}/{v}')
    for f in os.listdir(C):
        if f!='app.html': os.symlink(f'{C}/{f}',f'{W}/{v}/{f}')
    a=" window.linaResp = resp;\n"; ex=",M:typeof MASTER!=='undefined'?MASTER:{},clave:typeof clave!=='undefined'?clave:null" if v!='viejo' else ''
    open(f'{W}/{v}/app.html','w').write(src.replace(a,a+" window.__t={c:clipPara,r:respuestaCorta,ask:x=>ask(x),u:x=>{ultimoClip=x},say:x=>speak(x),o:x=>{try{return entender(x)}catch(e){return x}},L:LINA"+ex+"};\n"))
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=W,**k)
    def log_message(s,*a): pass
class S(http.server.ThreadingHTTPServer):
    def handle_error(s,*a): pass
srv=S(('127.0.0.1',0),Q);PORT=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
def abrir(p): return p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required','--no-sandbox'])
def pag(b,v):
    pg=b.new_page(viewport={'width':400,'height':860}); pg.er=[]; pg.on('pageerror',lambda e:pg.er.append(str(e))); pg.goto(f'http://127.0.0.1:{PORT}/{v}/app.html'); pg.wait_for_timeout(1000); return pg
