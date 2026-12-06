// Parpadeo de LINA: párpados cerrados (lina/lids-<pose>.png, 560×700, fondo transparente)
// sobre la foto de cada pose. Parpadea cada 2,6 a 6 segundos y a veces dos veces seguidas.

const PARPADEO = { cerrado: 130, segundo: 110, doble: 0.18, min: 2600, azar: 3400, primero: 2000 };

// Espera hasta el próximo parpadeo, en ms (azar entre 0 y 1).
function esperaParpadeo(azar = Math.random()) {
  return PARPADEO.min + azar * PARPADEO.azar;
}

// Archivo de los párpados de una pose.
function parpadosDe(pose) {
  return 'lina/lids-' + pose + '.png';
}

// parpados: la <img> de los párpados, encima de la foto.
// pose(): la pose que se ve ahora. puede(): si ahora puede parpadear (por ejemplo, no justo
// cuando cambia de pose). poses: las poses que hay, para precargar sus párpados.
function crearParpadeo(parpados, { pose, puede = () => true, poses = [] } = {}) {
  const nada = { parpadear() {}, parar() {} };
  if (!parpados || typeof document === 'undefined' || typeof pose !== 'function') return nada;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return nada;
  const listos = {};
  poses.forEach(p => { const i = new Image(); i.onload = () => { listos[p] = true; }; i.src = parpadosDe(p); });
  parpados.style.opacity = 0;
  let t = 0, parado = false;
  const cerrar = ms => {
    const p = pose();
    if (!p || (poses.length && !listos[p])) return; // sin párpados para esa pose: no parpadea
    const src = parpadosDe(p);
    if (!parpados.src.endsWith(src)) parpados.src = src;
    parpados.style.opacity = 1;
    setTimeout(() => { parpados.style.opacity = 0; }, ms);
  };
  const parpadear = () => {
    if (document.hidden || !puede()) return;
    cerrar(PARPADEO.cerrado);
    if (Math.random() < PARPADEO.doble) setTimeout(() => cerrar(PARPADEO.segundo), 260);
  };
  const ciclo = () => { if (parado) return; parpadear(); t = setTimeout(ciclo, esperaParpadeo()); };
  t = setTimeout(ciclo, PARPADEO.primero);
  return { parpadear, parar() { parado = true; clearTimeout(t); parpados.style.opacity = 0; } };
}

if (typeof module !== 'undefined') module.exports = { PARPADEO, esperaParpadeo, parpadosDe, crearParpadeo };
