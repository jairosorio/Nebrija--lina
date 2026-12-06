// Boca de LINA: mueve la boca sobre la foto mientras habla.
// Se dibuja en un <canvas> encima de las imágenes de lina/*.webp (560×700): baja el labio
// inferior, la barbilla y la mandíbula, y deja ver el interior de la boca, al ritmo de las
// vocales del texto. Si el navegador avisa de cada palabra que dice (evento "boundary"), el
// movimiento se ajusta a ella. El cuello no se mueve, así que no se ve ningún corte.

// Boca en cada pose, en píxeles de la imagen: comisura izquierda (x1, y1), comisura derecha
// (x2, y2), yc altura de la línea entre los labios en el centro, yb borde de la barbilla,
// aj medio ancho de la mandíbula y cuello alto de la zona bajo la barbilla que se estira.
const BOCA_POSES = {
  aclara:    { x1: 312, y1: 266, x2: 362, y2: 252, yc: 263, yb: 300, aj: 40, cuello: 16 },
  despedida: { x1: 276, y1: 231, x2: 348, y2: 230, yc: 242, yb: 287, aj: 42, cuello: 16 },
  escucha:   { x1: 302, y1: 264, x2: 366, y2: 241, yc: 259, yb: 298, aj: 38, cuello: 6 },
  gracias:   { x1: 276, y1: 235, x2: 348, y2: 229, yc: 241, yb: 285, aj: 42, cuello: 16 },
  hablando:  { x1: 268, y1: 237, x2: 328, y2: 234, yc: 243, yb: 285, aj: 38, cuello: 16 },
  pensando:  { x1: 293, y1: 253, x2: 352, y2: 236, yc: 247, yb: 268, aj: 34, cuello: 4 },
  reposo:    { x1: 258, y1: 237, x2: 330, y2: 235, yc: 246, yb: 288, aj: 42, cuello: 16 },
  // El saludo usa la misma foto que la despedida (saluda con la mano y sonríe con la boca cerrada):
  // con la risa grande de la foto vieja (lina/reserva/saludo-risa.webp) la boca no se veía bien al hablar.
  saludo:    { x1: 276, y1: 231, x2: 348, y2: 230, yc: 242, yb: 287, aj: 42, cuello: 16 }
};
// Cuánto abre como máximo, en píxeles de la imagen 560×700.
const BOCA_MAX = 12;

// Cuánto abre cada letra (0 cerrada, 1 abierta del todo) y cuánto dura, en ms a velocidad 1.
const BOCA_VOCAL = { a: 1, 'á': 1, o: 0.85, 'ó': 0.85, e: 0.75, 'é': 0.75, i: 0.45, 'í': 0.45, u: 0.4, 'ú': 0.4, 'ü': 0.4, y: 0.4 };
const BOCA_CERRADA = 'mbp';

// Convierte un texto en una secuencia de cuadros { t, v }: en el ms t la boca abre v.
// marcas[i] es el ms en que empieza la letra i, para ajustar con los avisos de la voz.
function planBoca(texto, rate = 1) {
  const s = String(texto || '').toLowerCase();
  const r = rate > 0 ? rate : 1;
  const cuadros = [{ t: 0, v: 0 }], marcas = new Array(s.length + 1);
  let t = 0;
  const poner = (v, ms) => { cuadros.push({ t: t + ms * 0.45 / r, v }); t += ms / r; };
  for (let i = 0; i < s.length; i++) {
    marcas[i] = t;
    const c = s[i];
    if (c in BOCA_VOCAL) poner(BOCA_VOCAL[c], 95);
    else if (BOCA_CERRADA.includes(c)) poner(0, 70);
    else if (c === 'f' || c === 'v') poner(0.15, 65);
    else if (/[0-9]/.test(c)) { poner(0.6, 110); poner(0.2, 80); }
    else if (/[a-zñç]/.test(c)) poner(0.3, 55);
    else if (/[.!?¡¿…\n]/.test(c)) poner(0, 380);
    else if (/[,;:]/.test(c)) poner(0, 220);
    else if (/\s/.test(c)) poner(0.12, 30);
    // el resto (comillas, guiones, símbolos) no se pronuncia
  }
  marcas[s.length] = t;
  cuadros.push({ t: t + 80, v: 0 });
  return { cuadros, marcas, duracion: t + 80 };
}

// Apertura de la boca en el ms t, interpolando entre cuadros.
function aperturaBoca(cuadros, t) {
  if (!cuadros.length || t <= cuadros[0].t) return cuadros.length ? cuadros[0].v : 0;
  let lo = 0, hi = cuadros.length - 1;
  if (t >= cuadros[hi].t) return cuadros[hi].v;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cuadros[m].t <= t) lo = m; else hi = m; }
  const a = cuadros[lo], b = cuadros[hi];
  return a.v + (b.v - a.v) * ((t - a.t) / ((b.t - a.t) || 1));
}

// Pose de una imagen a partir de su archivo (…/lina/hablando.webp → hablando).
function poseDeImagen(img) {
  const m = img && /(?:^|\/)lina\/([a-z]+)\.webp/.exec(img.currentSrc || img.src || '');
  return m && BOCA_POSES[m[1]] ? m[1] : null;
}

// canvas: el lienzo encima de las fotos (560×700, mismo CSS que ellas).
// imagenVisible(): la <img> que se ve ahora.
function crearBoca(canvas, imagenVisible) {
  const quieta = { hablar() {}, simular() {}, parar() {}, mostrar() {}, apertura: () => 0 };
  if (!canvas || !canvas.getContext || typeof document === 'undefined') return quieta;
  // La boca se mueve aunque el equipo pida «reducir movimiento»: muestra quién habla.
  const ctx = canvas.getContext('2d');
  if (!ctx) return quieta;
  const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
  let plan = null, inicio = 0, desfase = 0, abre = 0, raf = 0, sucio = false, activo = null, arranque = 0, fin = 0, seguir = () => false;

  const limpiar = () => { if (sucio) { ctx.clearRect(0, 0, canvas.width, canvas.height); sucio = false; } };
  const dibujar = v => {
    const img = imagenVisible(), pose = poseDeImagen(img);
    limpiar();
    if (!pose || !img.complete || !img.naturalWidth || v < 0.02) return;
    const p = BOCA_POSES[pose], k = img.naturalWidth / 560;
    const x1 = p.x1 * k, x2 = p.x2 * k, a = (x2 - x1) / 2, xm = (x1 + x2) / 2;
    const aj = Math.max(p.aj * k, a + 2 * k), izq = Math.floor(xm - aj), w = Math.ceil(2 * aj);
    // línea entre los labios: parábola por las dos comisuras y el centro
    const t = (p.y2 - p.y1) / 2 * k, q = ((p.y1 + p.y2) / 2 - p.yc) * k, yc = p.yc * k;
    const linea = u => yc + t * u + q * u * u;
    const yb = p.yb * k, cuello = p.cuello * k;
    const arriba = Math.floor(Math.min(p.y1, p.y2, p.yc) * k - 2 * k), abajo = Math.ceil(yb + cuello), H = abajo - arriba;
    const d = Math.min(BOCA_MAX * k, (yb - yc) * 0.4) * v;
    if (tmp.width !== w || tmp.height !== H) { tmp.width = w; tmp.height = H; } else tctx.clearRect(0, 0, w, H);
    tctx.drawImage(img, izq, arriba, w, H, 0, 0, w, H);
    // por columna: dónde está la línea de los labios, cuánto baja el labio y cuánto la barbilla
    const paso = Math.max(1, Math.round(k * 1.5)), cols = Math.ceil(w / paso), corte = [], labio = [], barbilla = [];
    for (let i = 0; i <= cols; i++) {
      const x = izq + i * paso, u = (x - xm) / a, um = Math.min(1, Math.abs(u) / 0.95), uj = Math.min(1, Math.abs(x - xm) / aj);
      corte[i] = linea(Math.max(-1, Math.min(1, u))) - arriba;
      labio[i] = d * Math.pow(1 - um * um, 1.2);
      barbilla[i] = d * 0.8 * Math.pow(1 - uj * uj, 1.5);
    }
    // interior de la boca, con forma de lente
    const g = tctx.createLinearGradient(0, yc - arriba, 0, yc - arriba + d + 1);
    g.addColorStop(0, '#250809'); g.addColorStop(0.6, '#3d1013'); g.addColorStop(1, '#6a2426');
    tctx.fillStyle = g;
    const borde = i => Math.min(0.5, labio[i]);
    tctx.beginPath(); tctx.moveTo(0, corte[0] - borde(0));
    for (let i = 1; i <= cols; i++) tctx.lineTo(i * paso, corte[i] - borde(i));
    for (let i = cols; i >= 0; i--) tctx.lineTo(i * paso, corte[i] + labio[i] + borde(i));
    tctx.closePath(); tctx.fill();
    // labio de abajo y mandíbula bajan; la zona bajo la barbilla se estira hasta el cuello
    const B = yb - arriba;
    for (let i = 0; i < cols; i++) {
      const cw = Math.min(paso, w - i * paso), sx = izq + i * paso, dx = i * paso;
      const c = (corte[i] + corte[i + 1]) / 2, dl = (labio[i] + labio[i + 1]) / 2, db = (barbilla[i] + barbilla[i + 1]) / 2;
      if (dl < 0.05 && db < 0.05) continue;
      const top = c + dl;
      if (B - c > 1) tctx.drawImage(img, sx, arriba + c, cw, B - c, dx, top, cw, Math.max(1, B + db - top));
      if (H - B > 1) tctx.drawImage(img, sx, arriba + B, cw, H - B, dx, B + db, cw, Math.max(1, H - B - db));
    }
    if (canvas.width !== img.naturalWidth) { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; }
    ctx.drawImage(tmp, izq, arriba);
    sucio = true;
  };
  // Si la voz sigue hablando después de lo calculado, la boca sigue moviéndose (sílabas genéricas).
  const silabas = t => 0.15 + 0.7 * Math.pow(Math.abs(Math.sin(t / 135)), 1.5) * (0.7 + 0.3 * Math.sin(t / 470));
  const cuadro = ahora => {
    raf = 0;
    let objetivo = 0;
    if (plan && inicio) {
      const t = ahora - inicio + desfase;
      objetivo = t < plan.duracion ? aperturaBoca(plan.cuadros, t) : seguir() ? silabas(t) : 0;
    }
    abre += (objetivo - abre) * (objetivo > abre ? 0.6 : 0.4);
    dibujar(abre);
    if (plan || abre > 0.02) raf = requestAnimationFrame(cuadro);
    else { abre = 0; limpiar(); }
  };
  const correr = () => { if (!raf) raf = requestAnimationFrame(cuadro); };
  const empezar = () => { clearTimeout(arranque); if (!inicio) { inicio = performance.now(); desfase = 0; } correr(); };
  const parar = () => { clearTimeout(arranque); clearTimeout(fin); plan = null; activo = null; inicio = 0; seguir = () => false; correr(); };

  // u: el SpeechSynthesisUtterance que va a decir LINA (llamar antes de speechSynthesis.speak).
  const hablar = u => {
    parar();
    if (!u) return;
    activo = u;
    plan = planBoca(u.text, u.rate);
    seguir = () => activo === u && typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
    const mio = f => e => { if (activo === u) f(e); };
    u.addEventListener('start', mio(empezar));
    u.addEventListener('boundary', mio(e => {
      empezar();
      const t = plan.marcas[Math.min(e.charIndex || 0, plan.marcas.length - 1)];
      if (t != null) desfase = t - (performance.now() - inicio);
    }));
    u.addEventListener('end', mio(parar));
    u.addEventListener('error', mio(parar));
    // si la voz no avisa de que empezó, se arranca igual
    arranque = setTimeout(() => { if (activo === u) empezar(); }, 700);
  };
  // Sin voz (sonido apagado): mueve la boca mientras se muestra el texto, durante ms.
  const simular = (texto, ms) => {
    parar();
    const pl = planBoca(texto), f = ms && pl.duracion > ms ? ms / pl.duracion : 1;
    plan = { cuadros: pl.cuadros.map(c => ({ t: c.t * f, v: c.v })), marcas: pl.marcas, duracion: pl.duracion * f };
    empezar();
    fin = setTimeout(parar, plan.duracion + 50);
  };
  return { hablar, simular, parar, mostrar: v => dibujar(v), apertura: () => abre };
}

if (typeof module !== 'undefined') module.exports = { BOCA_POSES, BOCA_MAX, planBoca, aperturaBoca, poseDeImagen, crearBoca };
