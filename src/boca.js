// Boca de LINA: mueve la boca sobre la foto mientras habla.
// Se dibuja en un <canvas> encima de las imágenes de lina/*.webp (560×700): baja el labio
// inferior y deja ver el interior de la boca, al ritmo de las vocales del texto. Si el
// navegador avisa de cada palabra que dice (evento "boundary"), el movimiento se ajusta a ella.

// Boca en cada pose, en píxeles de la imagen: comisura izquierda (x1, y1), comisura derecha
// (x2, y2), yc altura de la línea entre los labios en el centro, h alto de la zona que baja
// (labio inferior y barbilla).
const BOCA_POSES = {
  aclara:    { x1: 312, y1: 266, x2: 362, y2: 252, yc: 263, h: 24 },
  despedida: { x1: 276, y1: 231, x2: 348, y2: 230, yc: 242, h: 24 },
  escucha:   { x1: 302, y1: 264, x2: 366, y2: 241, yc: 259, h: 22 },
  gracias:   { x1: 276, y1: 235, x2: 348, y2: 229, yc: 241, h: 24 },
  hablando:  { x1: 268, y1: 237, x2: 328, y2: 234, yc: 243, h: 22 },
  pensando:  { x1: 293, y1: 253, x2: 352, y2: 236, yc: 247, h: 19 },
  reposo:    { x1: 258, y1: 237, x2: 330, y2: 235, yc: 246, h: 22 },
  saludo:    { x1: 272, y1: 238, x2: 346, y2: 236, yc: 247, h: 22 }
};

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
  const quieta = { hablar() {}, parar() {}, mostrar() {}, apertura: () => 0 };
  if (!canvas || !canvas.getContext || typeof document === 'undefined') return quieta;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return quieta;
  const ctx = canvas.getContext('2d');
  if (!ctx) return quieta;
  const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
  let plan = null, inicio = 0, desfase = 0, abre = 0, raf = 0, sucio = false, activo = null, arranque = 0;

  const limpiar = () => { if (sucio) { ctx.clearRect(0, 0, canvas.width, canvas.height); sucio = false; } };
  const dibujar = v => {
    const img = imagenVisible(), pose = poseDeImagen(img);
    limpiar();
    if (!pose || !img.complete || !img.naturalWidth || v < 0.02) return;
    const p = BOCA_POSES[pose], k = img.naturalWidth / 560, pad = 4 * k, h = p.h * k;
    const x1 = p.x1 * k, x2 = p.x2 * k, a = (x2 - x1) / 2, w = Math.ceil(x2 - x1);
    // línea entre los labios: parábola por las dos comisuras y el centro
    const t = (p.y2 - p.y1) / 2 * k, q = ((p.y1 + p.y2) / 2 - p.yc) * k, yc = p.yc * k;
    const linea = u => yc + t * u + q * u * u;
    const arriba = Math.floor(Math.min(p.y1, p.y2, p.yc) * k - pad), H = Math.ceil(Math.max(p.y1, p.y2, p.yc) * k + h - arriba);
    const d = Math.min(h * 0.32, 7 * k) * v;
    if (tmp.width !== w || tmp.height !== H) { tmp.width = w; tmp.height = H; } else tctx.clearRect(0, 0, w, H);
    tctx.globalCompositeOperation = 'source-over';
    tctx.drawImage(img, x1, arriba, w, H, 0, 0, w, H);
    // cuánto baja el labio en cada columna: lo más en el centro, nada en las comisuras
    const paso = Math.max(1, Math.round(k)), cols = Math.ceil(w / paso), corte = [], baja = [];
    for (let i = 0; i <= cols; i++) {
      const u = Math.min(1, (i * paso - a) / a), uu = Math.min(1, Math.abs(u) / 0.95);
      corte[i] = linea(u) - arriba; baja[i] = d * Math.pow(1 - uu * uu, 1.3);
    }
    // interior de la boca, con forma de lente
    const g = tctx.createLinearGradient(0, yc - arriba, 0, yc - arriba + d + 1);
    g.addColorStop(0, '#2a0b0d'); g.addColorStop(1, '#5a1e20');
    tctx.fillStyle = g;
    tctx.beginPath(); tctx.moveTo(0, corte[0] - 0.5);
    for (let i = 1; i <= cols; i++) tctx.lineTo(i * paso, corte[i] - 0.5);
    for (let i = cols; i >= 0; i--) tctx.lineTo(i * paso, corte[i] + baja[i] + 0.5);
    tctx.closePath(); tctx.fill();
    // labio de abajo y barbilla, más abajo columna a columna
    for (let i = 0; i < cols; i++) {
      const dd = (baja[i] + baja[i + 1]) / 2, cw = Math.min(paso, w - i * paso), c = (corte[i] + corte[i + 1]) / 2;
      if (dd > 0.05) tctx.drawImage(img, x1 + i * paso, arriba + c, cw, h, i * paso, c + dd, cw, h - dd);
    }
    // bordes suaves para que se funda con la cara
    tctx.globalCompositeOperation = 'destination-in';
    tctx.save();
    tctx.translate(a, H / 2); tctx.scale(1, H * 0.62 / a);
    const m = tctx.createRadialGradient(0, 0, a * 0.7, 0, 0, a);
    m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = m; tctx.fillRect(-a, -a, 2 * a, 2 * a);
    tctx.restore();
    if (canvas.width !== img.naturalWidth) { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; }
    ctx.drawImage(tmp, x1, arriba);
    sucio = true;
  };
  const cuadro = ahora => {
    raf = 0;
    const objetivo = plan && inicio ? aperturaBoca(plan.cuadros, ahora - inicio + desfase) : 0;
    abre += (objetivo - abre) * (objetivo > abre ? 0.55 : 0.35);
    dibujar(abre);
    if (plan || abre > 0.02) raf = requestAnimationFrame(cuadro);
    else { abre = 0; limpiar(); }
  };
  const correr = () => { if (!raf) raf = requestAnimationFrame(cuadro); };
  const empezar = () => { clearTimeout(arranque); if (!inicio) { inicio = performance.now(); desfase = 0; } correr(); };
  const parar = () => { clearTimeout(arranque); plan = null; activo = null; inicio = 0; correr(); };

  // u: el SpeechSynthesisUtterance que va a decir LINA (llamar antes de speechSynthesis.speak).
  const hablar = u => {
    parar();
    if (!u) return;
    activo = u;
    plan = planBoca(u.text, u.rate);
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
    arranque = setTimeout(() => { if (activo === u) empezar(); }, 900);
  };
  return { hablar, parar, mostrar: v => dibujar(v), apertura: () => abre };
}

if (typeof module !== 'undefined') module.exports = { BOCA_POSES, planBoca, aperturaBoca, poseDeImagen, crearBoca };
