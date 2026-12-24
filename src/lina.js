// Cerebro de LINA: responde a partir de data/programas.json, data/admision.json y data/intenciones.json.
// Lo usan las tres páginas (web, app y celular) y las pruebas. No lleva datos escritos aquí dentro.
function crearLina(DATA) {
  const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const programas = DATA.programas.programas;
  const admision = DATA.admision;
  const I = DATA.intenciones;

  // Formato corto que ya usan las páginas: [G|M, nombre, área]
  const P = programas.map(p => [p.tipo === 'grado' ? 'G' : 'M', p.nombre_web || p.nombre, p.area]);
  const kind = k => k === 'G' ? 'Grado' : 'Máster universitario';
  const AREAS = [...new Set(P.map(p => p[2]))];
  const STEPS = admision.pasos.map(p => p.nombre + ': ' + p.lina);
  const list = arr => arr.map(p => '· ' + kind(p[0]) + ' en ' + p[1]).join('\n');
  // Se busca por el nombre de hoy en la web y también por el que tenía antes
  const nombra = (q, nombre) => {
    const n = norm(nombre);
    return q.includes(n) || n.split(/\s+/).filter(w => w.length > 5 && q.includes(w)).length >= 2 || (n.length < 22 && q.includes(n.split(' (')[0]));
  };
  const findProg = q => {
    const l = P.filter((p, i) => nombra(q, p[1]) || nombra(q, programas[i].nombre));
    // «Economía y Negocios Internacionales» no debe traer también «Negocios Internacionales»
    const l2 = l.filter(p => !l.some(o => o !== p && o[1].length > p[1].length && norm(o[1]).includes(norm(p[1])) && q.includes(norm(o[1]))));
    if (l2.length < 2 || !/\b(grado|master|maestria)\b/.test(q)) return l2;
    const nivel = l2.filter(p => p[0] === (/\bgrado\b/.test(q) ? 'G' : 'M'));
    return nivel.length ? nivel : l2;
  };
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

  const temas = I.temas.map(t => ({
    ...t,
    claves: (t.claves || []).map(norm),
    excepto: (t.excepto || []).map(norm),
    filtro_master: (t.filtro_master || []).map(norm),
    filtro_grado: (t.filtro_grado || []).map(norm)
  }));
  const HANDOFF = (temas.find(t => t.id === 'persona') || {}).respuesta || '';

  // Devuelve { texto, gesto, tema, programas }
  const responder = raw => {
    const q = norm(raw);
    const has = ws => ws.some(w => q.includes(w));
    const base = {
      pasos: STEPS.map((x, i) => (i + 1) + '. ' + x).join('\n'),
      n_masteres: P.filter(p => p[0] === 'M').length,
      areas: AREAS.join(', ')
    };
    for (const t of temas) {
      if (t.tipo === 'programa') {
        const prog = findProg(q);
        if (prog.length === 1) {
          const p = prog[0];
          return { texto: fill(t.respuesta, { ...base, titulo: kind(p[0]), nombre: p[1], area: p[2] }), gesto: t.gesto, tema: t.id, programas: prog };
        }
        if (prog.length > 1) return { texto: fill(t.respuesta_varios, { ...base, lista: list(prog) }), gesto: t.gesto, tema: t.id, programas: prog };
        continue;
      }
      if (t.tipo === 'area') {
        const area = AREAS.find(a => q.includes(norm(a)));
        if (!area) continue;
        const k = has(t.filtro_master) ? 'M' : has(t.filtro_grado) ? 'G' : '';
        const l = P.filter(p => p[2] === area && (!k || p[0] === k));
        return { texto: fill(t.respuesta, { ...base, area, lista: list(l) }), gesto: t.gesto, tema: t.id, programas: l };
      }
      const qt = t.excepto.reduce((s, e) => s.split(e).join(' '), q);
      if (t.claves.some(w => qt.includes(w))) {
        const l = t.lista === 'grados' ? P.filter(p => p[0] === 'G') : [];
        return { texto: fill(t.respuesta, { ...base, lista: list(l) }), gesto: t.gesto, tema: t.id, programas: l, tarjeta: t.tarjeta };
      }
    }
    return { texto: I.por_defecto.respuesta, gesto: I.por_defecto.gesto, tema: I.por_defecto.id, programas: [] };
  };

  // Voz de mujer con acento colombiano: primero Colombia, luego Latinoamérica y España al final.
  // Dentro de cada grupo, voz de mujer conocida y de mejor calidad primero. Nunca de hombre si hay otra.
  const V = I.voz || { paises: [], mujer: [], hombre: [], mejor_calidad: [] };
  const ACENTO = V.paises[0] || 'es-CO';
  const elegirVoz = voces => {
    const es = (voces || []).filter(x => /^es([-_]|$)/i.test(x.lang));
    if (!es.length) return null;
    const n = x => norm(x.name);
    const esta = (x, lista) => lista.some(w => n(x).includes(norm(w)));
    const pais = x => { const i = V.paises.findIndex(p => x.lang.replace('_', '-').toLowerCase() === p.toLowerCase()); return i < 0 ? V.paises.length : i; };
    const grupo = x => { const l = x.lang.replace('_', '-').toLowerCase(); return l === ACENTO.toLowerCase() ? 0 : (l === 'es' || l === 'es-es') ? 2 : 1; };
    const puntos = x => grupo(x) * 1000 + (esta(x, V.mujer) ? 0 : 100) + (esta(x, V.mejor_calidad) ? 0 : 10) + pais(x);
    const ok = es.filter(x => !esta(x, V.hombre));
    if (!ok.length) return null;
    return ok.slice().sort((a, b) => puntos(a) - puntos(b))[0];
  };

  const brain = raw => responder(raw).texto;
  const stateFor = q => responder(q).gesto;

  return { DATA, P, kind, AREAS, STEPS, norm, list, findProg, HANDOFF, responder, brain, stateFor, SALUDO: I.saludo_inicial, admision, elegirVoz, ACENTO };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { crearLina };
