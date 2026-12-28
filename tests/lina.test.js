// Comprueba que LINA, leyendo los datos, responde igual que los prototipos.
// Uso: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { crearLina } = require('../src/lina.js');
const ref = require('./referencia-prototipo.js');

const leer = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'));
const LINA = crearLina({ programas: leer('programas.json'), admision: leer('admision.json'), intenciones: leer('intenciones.json') });
// El prototipo tenía 18 programas. Los grados G-03 a G-08 se agregaron el 24 de diciembre de 2026: para comparar, se quitan.
const NUEVOS = ['G-03', 'G-04', 'G-05', 'G-06', 'G-07', 'G-08'];
const cat = leer('programas.json');
const LINA18 = crearLina({ programas: { ...cat, programas: [...cat.programas, ...leer('programas-en-pausa.json').programas].sort((a, b) => a.ref.localeCompare(b.ref)).filter(p => !NUEVOS.includes(p.ref)).map(p => ({ ...p, nombre_web: null })) }, admision: leer('admision.json'), intenciones: leer('intenciones.json') });
const gesto = g => (g === 'programa' ? 'hablando' : g);

const PREGUNTAS = [
  'Hola', 'buenos días', 'Buenas tardes, LINA',
  '¿Eres humana?', 'eres un robot?', 'eres IA',
  'Quiero hablar con una persona', 'tengo una queja', 'quiero un reembolso', 'hablar con alguien',
  '¿Cuánto cuesta?', 'precio del máster', 'formas de pago', '¿hay financiación?',
  'Becas', '¿Qué becas hay?', 'algún descuento?',
  '¿Cómo es la admisión?', 'quiero inscribirme', 'Quiero empezar mi admisión', 'pasos para matricularme',
  'Ver grados online', 'qué carreras tienen', 'pregrado',
  'Másteres de empresa', 'máster en educación', 'grado en empresa', 'postgrado en tecnología', 'grado en tecnología',
  'qué tienen de seguridad', 'comunicación',
  'qué másteres tienen', 'maestría',
  'Relaciones Internacionales',
  'Quiero información del programa Computación Cuántica', 'Management', 'ciberdelincuencia',
  'Atención Temprana', 'Periodismo Digital y de Datos', 'diseño industrial',
  'Quiero información del programa Economía y Negocios Internacionales',
  'es online?', 'tienen horario?', 'clases virtuales',
  'quién fue Nebrija', 'historia', '1492',
  'adiós', 'chao', 'gracias', 'muchas gracias LINA',
  '¿Tienen residencia?', 'xyz', '', 'Quiero hablar con una persona del equipo', 'Quiero saber los pasos de mi proceso'
];

test('responde igual que los prototipos', () => {
  for (const q of PREGUNTAS) {
    const viejo = ref.brain(q);
    assert.strictEqual(LINA18.brain(q), viejo, `texto distinto para: "${q}"`);
    assert.strictEqual(gesto(LINA18.stateFor(q)), gesto(ref.stateFor(q, viejo)), `gesto distinto para: "${q}"`);
  }
});

// Aquí LINA se aparta a propósito del prototipo, que contestaba mal
test('corrige los errores del prototipo', () => {
  const tema = q => LINA.responder(q).tema;
  assert.strictEqual(tema('¿Qué documentos necesito?'), 'requisitos');
  assert.match(LINA.brain('homologación de mi título'), /^Necesitas:[\s\S]*para máster[\s\S]*no hay que homologarlo/); // antes pedía homologar siempre
  assert.strictEqual(LINA.responder('máster en relaciones internacionales').programas.length, 1); // antes preguntaba cuál, aunque ya dijeron máster
  assert.strictEqual(tema('posgrado'), 'masteres'); // antes mostraba los grados
  assert.strictEqual(tema('¿Cuánto dura?'), LINA.DATA.intenciones.por_defecto.id); // antes daba el precio
  assert.strictEqual(tema('Quiero hablar con un asesor'), 'persona'); // antes no lo entendía
});

test('mismos programas y pasos', () => {
  assert.deepStrictEqual(LINA18.P, ref.P);
  assert.deepStrictEqual(LINA.STEPS, ref.STEPS);
});

test('los programas en pausa no salen en el directorio', () => {
  for (const p of leer('programas-en-pausa.json').programas) {
    assert.ok(!cat.programas.some(x => x.ref === p.ref), p.nombre);
    assert.ok(!LINA.responder('Quiero información del máster en ' + p.nombre).programas.some(x => x[1] === p.nombre), p.nombre);
  }
});

test('cada programa responde con su ficha', () => {
  for (const p of LINA.DATA.programas.programas) {
    const r = LINA.responder('Quiero información del programa ' + p.nombre);
    assert.strictEqual(r.tema, 'programa', p.nombre);
    assert.ok(r.texto.includes(p.nombre_web || p.nombre), p.nombre);
  }
});

test('los datos están bien formados', () => {
  const refs = LINA.DATA.programas.programas.map(p => p.ref);
  assert.strictEqual(new Set(refs).size, refs.length, 'referencias repetidas');
  for (const t of LINA.DATA.intenciones.temas) {
    assert.ok(t.id && t.respuesta && t.gesto, 'tema incompleto: ' + JSON.stringify(t).slice(0, 60));
    assert.ok(t.claves || t.tipo, 'tema sin claves: ' + t.id);
  }
});

test('grados agregados y enlaces oficiales', () => {
  for (const g of ['Derecho', 'Marketing', 'Criminología', 'Turismo', 'Educación Infantil']) {
    const x = LINA.responder('grado en ' + g);
    assert.strictEqual(x.programas.length, 1, g); assert.strictEqual(x.programas[0][1], g);
  }
  for (const p of LINA.DATA.programas.programas) assert.ok(p.url_oficial === null || p.url_oficial.startsWith('https://www.nebrija.com/'), p.nombre);
});

test('mejoras sobre el prototipo', () => {
  // "Recursos Humanos" contiene "humano": antes pasaba a un asesor en vez de dar la ficha
  assert.strictEqual(LINA.responder('Liderazgo y Dirección de Recursos Humanos').tema, 'programa');
  assert.strictEqual(LINA.responder('quiero hablar con un humano').tema, 'persona');
});

test('voz de mujer', () => {
  const v = (name, lang) => ({ name, lang });
  const elegir = l => (LINA.elegirVoz(l) || {}).name;
  // Mac: Jorge (hombre) suele ir primero
  assert.strictEqual(elegir([v('Jorge', 'es-ES'), v('Juan', 'es-MX'), v('Mónica', 'es-ES'), v('Paulina', 'es-MX')]), 'Paulina');
  // Windows/Edge: prefiere voz natural de mujer y de Colombia
  assert.strictEqual(elegir([v('Microsoft Pablo - Spanish (Spain)', 'es-ES'), v('Microsoft Helena - Spanish (Spain)', 'es-ES'), v('Microsoft Salome Online (Natural) - Spanish (Colombia)', 'es-CO')]), 'Microsoft Salome Online (Natural) - Spanish (Colombia)');
  // Chrome
  assert.strictEqual(elegir([v('Spanish Male', 'es-ES'), v('Spanish Female', 'es-ES')]), 'Spanish Female');
  assert.strictEqual(elegir([v('Google español', 'es-ES'), v('Google US English', 'en-US')]), 'Google español');
  // Voz desconocida antes que una de hombre
  assert.strictEqual(elegir([v('Raúl', 'es-MX'), v('Voz 1', 'es-MX')]), 'Voz 1');
  // Acento colombiano: una voz de Colombia gana aunque otra de España sea de mejor calidad
  assert.strictEqual(elegir([v('Microsoft Elvira Online (Natural) - Spanish (Spain)', 'es-ES'), v('Microsoft Salome - Spanish (Colombia)', 'es-CO')]), 'Microsoft Salome - Spanish (Colombia)');
  assert.strictEqual(elegir([v('Mónica', 'es-ES'), v('Voz 2', 'es_CO')]), 'Voz 2');
  // Sin Colombia: Latinoamérica antes que España
  assert.strictEqual(elegir([v('Google español', 'es-ES'), v('Google español de Estados Unidos', 'es-US')]), 'Google español de Estados Unidos');
  assert.strictEqual(elegir([v('Mónica', 'es-ES'), v('Paulina', 'es-MX')]), 'Paulina');
  // En Colombia, nunca voz de hombre si hay otra
  assert.strictEqual(elegir([v('Microsoft Gonzalo Online (Natural) - Spanish (Colombia)', 'es-CO'), v('Paulina', 'es-MX')]), 'Paulina');
  assert.strictEqual(LINA.ACENTO, 'es-CO');
  // Solo hombres o sin español: no elige (no forzamos voz de hombre)
  assert.strictEqual(LINA.elegirVoz([v('Jorge', 'es-ES'), v('Diego', 'es-AR')]), null);
  assert.strictEqual(LINA.elegirVoz([v('Samantha', 'en-US')]), null);
});

test('los programas salen con el nombre de hoy y se encuentran también por el viejo', () => {
  const uno = q => { const l = LINA.responder(q).programas; assert.strictEqual(l.length, 1, q); return l[0][1]; };
  assert.strictEqual(uno('Internacionalización de Empresas'), 'Negocios Internacionales');
  assert.strictEqual(uno('Liderazgo y Dirección de Recursos Humanos'), 'Liderazgo y Dirección Estratégica de Personas');
  assert.strictEqual(uno('Management'), 'Gestión Empresarial Global');
  assert.strictEqual(uno('Economía y Negocios Internacionales'), 'Economía y Negocios Internacionales');
  assert.strictEqual(uno('Quiero información del máster en Negocios Internacionales'), 'Negocios Internacionales');
  assert.strictEqual(uno('Quiero información del grado en Administración y Dirección de Empresas'), 'Administración y Dirección de Empresas (ADE)');
});

test('el celular muestra el video de saludo mientras suena', () => {
  const html = require('fs').readFileSync(require('path').join(__dirname, '../paginas/celular/app.html'), 'utf8');
  assert.match(html, /\.arch\.video #bLina\{[^}]*opacity:1[^}]*\}/);
});
