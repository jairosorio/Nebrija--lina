from preg import *
src=open('var.py').read(); V={}; exec(src[src.index('V={'):src.index("LIM=")],V); V=V['V']
with sync_playwright() as p:
    b=abrir(p)
    for v in ('nuevo','priv'):
        n=b.new_page(viewport={'width':400,'height':860}); er=[]; n.on('pageerror',lambda e:er.append(str(e)))
        n.add_init_script("window.__a=null;const O=window.Audio;window.Audio=function(){const a=new O();window.__a=a;return a};window.__b=[];speechSynthesis.speak=u=>{window.__b.push(u.text)}")
        n.goto(f'http://127.0.0.1:{PORT}/{v}/app.html'); n.wait_for_timeout(1500); n.mouse.click(200,220); n.wait_for_timeout(1500)
        try: n.get_by_text('Saltar').click(timeout=2500)
        except Exception: pass
        n.wait_for_timeout(33000)
        E="()=>[document.querySelector('#say').textContent.slice(0,75),(document.getElementById('bResp').classList.contains('on')?document.getElementById('bResp').getAttribute('src'):__a.src.split('/').pop()),!__a.paused,__b.length,arch.classList.contains('talk'),document.getElementById('bHabla').classList.contains('on')||document.getElementById('bResp').classList.contains('on')]".replace("arch.","document.getElementById('arch').")
        for q in ['¿me puede tratar de usted?','Nebrija','la universidad','los grados','¿por qué estudiar online?','4','un grado','¿hay becas?','Colombia','derecho','gracias','¿por qué Nebrija?','quiero hablar con un asesor','me quiero morir']:
            n.evaluate("__b=[]"); n.evaluate("x=>__t.ask(x)",q); n.wait_for_timeout(2600); print(v,q,'=>',n.evaluate(E))
            if q=='¿hay becas?': n.screenshot(path='/tmp/us.png')
        # terminar sola y cortar con micrófono
        n.evaluate("x=>__t.ask(x)",'gracias'); n.wait_for_timeout(6500); print('termina',n.evaluate(E)[2:])
        n.evaluate("x=>__t.ask(x)",'¿cuánto cuesta?'); n.wait_for_timeout(2500); n.evaluate("document.getElementById('mic').click()"); n.wait_for_timeout(500); print('mic',n.evaluate(E)[2:],er)
        if 0:
            m=0; T=0
            for xs in V.values():
                for q in xs:
                    n.evaluate("__b=[]"); n.evaluate("x=>__t.ask(x)",q); n.wait_for_timeout(1250); T+=1
                    r=n.evaluate("()=>[__b.length,document.querySelector('#say').textContent.slice(0,90)]")
                    if r[0]: m+=1; print('CEL',q,r[1])
            print('voz del celular',m,'de',T,er)
