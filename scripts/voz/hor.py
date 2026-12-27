from preg import *
R=['4 horas','cuatro horas','4','cuatro','como 4','unas 4 horas','4 horas a la semana','cuatro horas a la semana','tengo 4 horas libres','tengo cuatro horas libres a la semana','4 h','4 hrs','4h','4 horas semanales','4 horas diarias','4 horas al día','2 horas diarias','entre 4 y 6 horas','4 o 5 horas','más o menos 4','10','diez','veinte','20 horas','30 horas','una hora','dos horitas','media hora','muy poquito','poco tiempo','casi nada','ninguna','no tengo tiempo','no sé','los fines de semana','sábados y domingos','por la noche','de noche','en las noches','todo el día','bastante','muchas','tiempo completo','trabajo todo el día','depende','son 4 horas','cuatro horas nada más','solo 4 horas','4:00','4 horas libres','cuatro horas libre en la semana','a cuatro','16 horas','ocho','una hora al día','un par de horas','trabajo mucho','ni idea','no mucho','cuántas horas hay que estudiar','cuánto dura','qué becas hay','no','sí','marketing','cuatro años','precio','4 horas pero trabajo de noche','cuántas horas a la semana necesito','ninguna hora','poquitas horas','en la noche','los sábados']
with sync_playwright() as p:
    b=abrir(p)
    v=sys.argv[1] if len(sys.argv)>1 else 'nuevo'
    for c in ['online','duracion','suelta']:
        print('==',c)
        for r in R:
            m=pag(b,v) if r==R[0] else m
            try:
                x=m.evaluate("([c,r])=>{if(c!='suelta')__t.u(c);const q=__t.o(r);const k=__t.c(q);let t='';if(!k){t=__t.r(q)||('MOTOR '+JSON.stringify(__t.L.responder?__t.L.responder(q):Object.keys(__t.L)))} return (k||'-')+' | '+String(t).slice(0,75)}",[c,r])
            except Exception as e: x='ERR '+str(e)[:200]
            print(f'{r:32}',x)
