from preg import *
V={'online':['por qué en línea','ventajas de estudiar en línea','por qué una carrera virtual','para qué estudiar virtual','cómo es eso de estudiar por internet','por qué estudiar desde la casa','por qué no presencial','qué gano estudiando online','qué beneficios tiene lo online','no me gusta lo virtual','es difícil estudiar online'],
'becas':['hay becas','tienen becas','cómo consigo una beca','quiero una beca','me pueden becar','dan ayudas económicas'],
'precio':['cuánto vale','qué precio tiene','cuánto cobran','cuál es el valor','cuánto sale','qué valor tiene la maestría','cuánto vale el semestre'],
'admision':['cómo me inscribo','cómo me matriculo','cómo entro','cuál es el proceso','cómo aplico','qué pasos sigo'],
'universidad':['qué es Nebrija','háblame de Nebrija','cuéntame de Nebrija','qué tal es la universidad','quiénes son ustedes','cuántos años tiene la universidad'],
'internacional':['dónde está la universidad','dónde queda Nebrija','tengo que ir a España','hay que viajar','es de España'],
'titulo':['el título es válido en Colombia','me sirve el título en Colombia','es válido en mi país','me lo reconocen en Colombia','el diploma sirve en Colombia','el título es oficial','lo puedo homologar','lo puedo convalidar'],
'duracion':['cuánto tiempo dura','cuántos años son','cuánto se demora','cuánto dura la maestría','cuántos semestres son'],
'inicio':['cuándo empiezan','cuándo arrancan las clases','cuándo inicia','en qué mes empiezan','cuándo comienza'],
'orientacion':['no sé qué estudiar','ayúdame a escoger','qué me recomiendas','qué carrera me sirve','estoy confundido no sé qué escoger'],
'motivacional':['lo voy a pensar','déjame pensarlo','no estoy seguro','estoy dudando','después te aviso'],
'asesor':['quiero hablar con una persona','páseme un asesor','me puede llamar alguien','quiero que me llamen','un humano'],
'programas':['qué programas hay','qué puedo estudiar','qué ofrecen','qué carreras tienen'],
'grados':['qué grados hay','qué pregrados tienen','quiero hacer un pregrado'],'masteres':['qué maestrías hay','qué posgrados tienen','quiero hacer una maestría'],
'reqGrado':['requisitos para un grado','qué necesito para un pregrado'],'reqMaster':['requisitos para una maestría','qué piden para un máster'],
'gracias':['muchas gracias','gracias Lina'],'despedida':['chao','hasta luego','nos vemos','adiós Lina'],
'porQue':['por qué Nebrija','por qué estudiar con ustedes','por qué debería escoger Nebrija','por qué estudiar en esa universidad','por qué me conviene Nebrija'],
'ventaja':['qué tiene Nebrija que no tenga otra','qué la hace diferente','por qué es mejor que otras','qué diferencia tiene con las demás'],
'dinero':['tienen financiación','puedo pagar a cuotas','está muy caro','no tengo plata','hay convenio con bancos','hay créditos'],
'confianza':['es confiable','eso es real','no será un fraude','cómo sé que es verdad','me da desconfianza'],
'empresa':['empresa','carreras de empresa','me gustan los negocios'],'comunicacion':['comunicación','carreras de comunicación'],'derecho':['derecho','quiero estudiar derecho'],'educacion':['educación','carreras de educación'],'seguridad':['seguridad'],'tecnologia':['tecnología','carreras de tecnología'],
'gAde':['administración de empresas'],'gMarketing':['marketing','mercadeo'],'gTurismo':['turismo'],'gCriminologia':['criminología','criminalística'],'gRelaciones':['relaciones internacionales'],'gInfantil':['educación infantil','pedagogía infantil'],'gEconomia':['economía'],'gDerecho':['grado en derecho','abogacía'],
'valePena':['vale la pena estudiar'],'miedo':['me da miedo','estoy muy viejo para estudiar'],'familia':['tengo que consultarlo con mi familia'],'gradoMaster':['qué es mejor grado o maestría'],'ahora':['es buen momento para empezar'],'siguiente':['qué sigue ahora','cómo empiezo'],'reserva':['si me retiro me devuelven la plata']}
LIM="x=>x.replace(LIN,'online')"
with sync_playwright() as p:
    b=abrir(p); n=pag(b,'nuevo'); k=0
    for c,xs in V.items():
        for x in xs:
            r=n.evaluate("x=>{__t.u('');if(__t.o)x=__t.o(x);return (__t.c(x)||'-')+' | '+(__t.r(x)||__t.L.responder(x).texto).slice(0,85)}",x)
            if r.split(' ')[0]!=c: print(c,'<-',x,'=>',r); k+=1
    print('fallan',k,'de',sum(map(len,V.values())))
