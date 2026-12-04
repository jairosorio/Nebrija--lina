// Cerebro original de los prototipos (copiado tal cual). Solo para comparar en las pruebas: no se usa en las páginas.
 const kind = k => k === 'G' ? 'Grado' : 'Máster universitario';
 const P = [
  ['G','Economía y Negocios Internacionales','Empresa'],
  ['G','Relaciones Internacionales','Sociedad'],
  ['M','Management (MIM)','Empresa'],
  ['M','Internacionalización de Empresas','Empresa'],
  ['M','Liderazgo y Dirección de Recursos Humanos','Empresa'],
  ['M','Empresas y Destinos Turísticos','Empresa'],
  ['M','Organización y Dirección de Eventos','Comunicación'],
  ['M','Periodismo Digital y de Datos','Comunicación'],
  ['M','Relaciones Internacionales','Sociedad'],
  ['M','Análisis de Inteligencia y Ciberinteligencia','Seguridad'],
  ['M','Ciberdelincuencia','Seguridad'],
  ['M','Protección de Datos y Seguridad','Seguridad'],
  ['M','Prevención de Riesgos Laborales y Cumplimiento Normativo','Seguridad'],
  ['M','Computación Cuántica','Tecnología'],
  ['M','Diseño Industrial','Tecnología'],
  ['M','Atención a la Diversidad y Necesidades Educativas Especiales','Educación'],
  ['M','Atención Temprana','Educación'],
  ['M','Desarrollo del Lenguaje y Dificultades de la Comunicación','Educación']
 ];
 const STEPS = ['Asesoría: hablas conmigo o con un asesor sobre el programa, tu acceso y las becas.','Documentos y prueba: subes tu documentación al Portal de Admisiones y haces la prueba de admisión online, gratuita.','Reserva de plaza: si te admiten, reservas tu lugar.','Matrícula: recibes tus credenciales y te matriculas online. El pago va siempre por un enlace seguro.'];
 const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
 const AREAS = [...new Set(P.map(p => p[2]))];
 const list = arr => arr.map(p => '· ' + kind(p[0]) + ' en ' + p[1]).join('\n');
 const findProg = q => P.filter(p => { const n = norm(p[1]); return q.includes(n) || n.split(/\s+/).filter(w => w.length > 5 && q.includes(w)).length >= 2 || (n.length < 22 && q.includes(n.split(' (')[0])); });
 const HANDOFF = 'Para eso lo mejor es una persona de nuestro equipo. En esta versión de prueba todavía no hay asesores conectados; cuando el servicio esté activo te conectaré aquí mismo.';
 const brain = raw => {
  const q = norm(raw);
  const has = (...w) => w.some(x => q.includes(x));
  const prog = findProg(q);
  if (has('humano','persona','asesor real','hablar con alguien','queja','reclamo','reembolso')) return HANDOFF;
  if (has('eres humana','eres una persona','eres real','eres un robot','eres ia')) return 'Soy LINA, una asistente virtual. No soy una persona, pero puedo orientarte en todo el proceso. ¿Qué te gustaría saber?';
  if (prog.length === 1) { const p = prog[0]; return kind(p[0]) + ' en ' + p[1] + ': es online, en español, del área de ' + p[2] + '.\nPrecio, duración y fechas los confirma un asesor según tu caso. ¿Quieres que te explique cómo es la admisión?'; }
  if (prog.length > 1) return 'Lo tenemos en más de una versión:\n' + list(prog) + '\n¿Cuál te interesa?';
  if (has('precio','cuesta','costo','valor','cuanto','pago','pagar','financ')) return 'El precio depende del programa y de las becas que te apliquen, así que prefiero no darte una cifra que no esté confirmada. Un asesor te la da por escrito. Nunca te pediré datos de tarjeta en este chat. ¿Te cuento qué becas hay?';
  if (has('beca','ayuda','descuento')) return 'Nebrija ofrece becas para estudiantes internacionales de grado y posgrado, junto con distintas instituciones. Cuál te aplica depende de tu país y del programa. ¿Qué te interesa estudiar?';
  if (has('requisit','documento','papeles','necesito','homolog')) return 'Necesitas:\n· Solicitud de admisión\n· Documento de identidad vigente\n· Para grado: bachillerato o equivalente\n· Para máster: título universitario\nSi estudiaste fuera de España, también la homologación o equivalencia. ¿Vas a grado o a máster?';
  if (has('admision','inscrib','matricul','empezar','postular','aplicar','proceso','pasos')) return 'Son cuatro pasos, todos online:\n' + STEPS.map((x, i) => (i + 1) + '. ' + x).join('\n') + '\n¿Empezamos por el paso 1? Cuéntame qué quieres estudiar.';
  const area = AREAS.find(a => q.includes(norm(a)));
  if (area) { const k = has('master','maestria','posgrado') ? 'M' : has('grado','pregrado') ? 'G' : ''; const l = P.filter(p => p[2] === area && (!k || p[0] === k)); return 'En ' + area + ' tenemos:\n' + list(l) + '\n¿Cuál te llama más?'; }
  if (has('grado','pregrado','carrera')) return 'Grados online:\n' + list(P.filter(p => p[0] === 'G')) + '\n¿Quieres saber cómo es la admisión?';
  if (has('master','maestria','posgrado','postgrado')) return 'Hay ' + P.filter(p => p[0] === 'M').length + ' másteres online en estas áreas: ' + AREAS.join(', ') + '. ¿Cuál te interesa?';
  if (has('online','virtual','distancia','horario','clases')) return 'Todos estos programas son online y en español. Las clases tienen interacción en directo con el profesor y puedes estudiar desde cualquier país. ¿Qué área te interesa?';
  if (has('nebrija','historia','quien fue','1492','gramatica','elio')) return 'Elio Antonio de Nebrija, nacido Antonio Martínez de Cala, publicó en 1492 la primera gramática impresa de una lengua europea moderna. La universidad nació en 1995 con su nombre y hoy lleva esa herencia al aula online.';
  if (has('hola','buenas','buenos','saludo')) return '¡Hola! Soy LINA, la asistente virtual de la Universidad Nebrija. ¿Qué te gustaría saber?';
  if (has('adios','chao','hasta luego','nos vemos')) return 'Fue un gusto ayudarte. Aquí estaré cuando quieras volver.';
  if (has('gracias')) return 'Con gusto. Aquí sigo si necesitas algo más.';
  return 'No tengo ese dato confirmado y prefiero no inventarlo. Puedo contarte sobre carreras, admisión, requisitos o becas. ¿Por dónde empezamos?';
 };
 const stateFor = (q, r) => {
  if (/^Con gusto/.test(r)) return 'gracias';
  if (/^Fue un gusto/.test(r)) return 'despedida';
  if (/^(No tengo ese dato|Para eso lo mejor|El precio depende)/.test(r)) return 'aclara';
  if (/(Grado|Máster universitario) en|másteres online|Lo tenemos en/.test(r)) return 'programa';
  if (/^¡Hola/.test(r)) return 'saludo';
  return 'hablando';
 };
module.exports = { brain, stateFor, P, STEPS };
