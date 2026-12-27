from preg import *
import time
with sync_playwright() as p:
    b=abrir(p)
    for v in ('nuevo','priv'):
        for caso in ('normal','lento','corte','sin video'):
            n=pag(b,v); n.evaluate("()=>{window.__b=0;const o=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{window.__b++;o(u)}}"); k=[0]
            def h(ro):
                k[0]+=1
                if caso=='lento' and k[0]==1: time.sleep(8); ro.continue_()
                elif caso=='corte' and k[0]==1: ro.abort()
                elif caso=='sin video': ro.abort()
                else: ro.continue_()
            n.route('**/r/online.mp4',h)
            n.evaluate("x=>{__t.ask(x)}",'¿por qué en línea?'); n.wait_for_timeout(3000 if caso!='lento' else 12500)
            print(v,caso,n.evaluate("()=>{const v=document.getElementById('bResp');return [v.getAttribute('src'),!v.paused,v.classList.contains('on'),'voz celular:'+window.__b,document.getElementById('you').textContent]}"),n.er); n.close()
