from preg import *
C=[['¿cuántas horas hay que estudiar?','6','sí'],['¿por qué estudiar online?','los domingos','no sé'],['¿qué becas hay?','cómo'],['¿por qué estudiar online?','4','un grado'],['¿cuánto dura?','cuatro','un máster'],['¿por qué estudiar online?','no tengo tiempo','por la noche','un grado'],['¿por qué estudiar online?','20 horas','sí'],['¿por qué estudiar online?','2 horas al día','máster'],['¿cuántas horas hay que estudiar?','como 6','grado'],['¿por qué estudiar online?','no sé','maestría'],['¿por qué estudiar online?','ninguna','los sábados'],['¿por qué estudiar online?','¿puede tratarme de usted?','¿cuánto dura?','4 horas']]
with sync_playwright() as p:
    b=abrir(p)
    for v in ('nuevo','priv'):
        for c in C:
            m=pag(b,v); print('--',v)
            for i,x in enumerate(c):
                m.evaluate("x=>__t.ask(x)",x); m.wait_for_timeout(2300)
                r=m.evaluate("()=>{const v=document.getElementById('bResp');return [document.querySelector('#say').textContent.slice(0,120),v.classList.contains('on')?v.getAttribute('src'):'VOZ CELULAR',!v.paused,[...document.querySelectorAll('#arch button')].filter(e=>e.offsetParent).map(e=>e.textContent.trim()).join('/')]}"); print('  ',x,'=>',r)
            print('  ' ,m.er) if m.er else 0; m.close()
