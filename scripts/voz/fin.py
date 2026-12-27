from preg import *
L=json.load(open('lista.json'))
with sync_playwright() as p:
    b=abrir(p)
    for v in ('nuevo','priv'):
        n=pag(b,v); mal=[]
        n.evaluate("()=>{window.__b=0;const o=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{window.__b++;o(u)}}")
        n.mouse.click(200,220); n.wait_for_timeout(1500)
        try: n.get_by_text('Saltar').click(timeout=2500)
        except Exception: pass
        n.wait_for_timeout(4500)
        for i,(x,e) in enumerate([('Quiero información del máster en Ciberdelincuencia','r/m-ciberdelincuencia'),('vengo del derecho','v/1hibaaa'),('¿Vale la pena?','r/vale-la-pena'),('tengo miedo','r/miedo'),('el tiempo','v/11tg64w'),('¿los exámenes son online?','v/6lsyp9'),('no tengo dinero','r/dinero'),('Colombia','v/uojfnf'),('hola','v/104a8ok'),('¿grado o máster?','r/grado-o-master'),('me quiero morir',None),('usted me puede decir si vale la pena',None)]):
            n.evaluate("window.__b=0"); n.evaluate("x=>{__t.ask(x)}",x); n.wait_for_timeout(3000)
            s=n.evaluate("()=>{const v=document.getElementById('bResp');return [v.getAttribute('src'),v.paused,v.currentTime,window.__b,v.classList.contains('on')]}")
            ok=(s[0]==f'lina/{e}.mp4' and not s[1] and s[2]>.5 and s[3]==0 and s[4]) if e else (not s[4] and s[3]>0)
            print(v,x,'OK' if ok else ('MAL',s))
            if i==0: n.screenshot(path=f'/tmp/f_{v}.png')
        print(v,n.er)
