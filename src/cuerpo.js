// Cuerpo de LINA: respiración y vaivén suaves sobre la foto, y un poco más de movimiento
// mientras habla. Mueve juntas todas las capas de la foto (imágenes, párpados y boca).

const CUERPO = {
  respira: 4.2,     // segundos por respiración
  escala: 0.004,    // cuánto crece al tomar aire (0,4 %)
  base: 1.008,      // un poco más grande para que el borde nunca se vea al moverse
  sube: 0.9,        // px que sube al tomar aire
  vaiven: 0.12,     // grados que se inclina, despacio
  lado: 0.8,        // px a los lados
  habla: { sube: 1.1, gira: 0.18, abre: 0.9 } // extra mientras habla
};

// Postura en el segundo t. e: cuánto está hablando (0 a 1). a: cuánto abre la boca (0 a 1).
// Devuelve { x, y } en px, r en grados y s (escala).
function posturaCuerpo(t, e = 0, a = 0) {
  const P = Math.PI * 2, C = CUERPO;
  const aire = Math.sin(P * t / C.respira);
  return {
    x: C.lado * Math.sin(P * t / 7.1) + e * 0.5 * Math.sin(P * t / 1.7),
    y: -C.sube * aire - e * C.habla.sube * Math.abs(Math.sin(P * t / 1.1)) + a * C.habla.abre,
    r: C.vaiven * Math.sin(P * t / 9.3) + e * C.habla.gira * Math.sin(P * t / 2.3),
    s: C.base + C.escala * aire
  };
}

// capas(): las capas de la foto que se mueven juntas. hablando(): si LINA está hablando.
// apertura(): cuánto abre la boca (0 a 1).
function crearCuerpo(capas, { hablando = () => false, apertura = () => 0 } = {}) {
  const nada = { parar() {} };
  if (typeof document === 'undefined' || typeof requestAnimationFrame !== 'function' || typeof capas !== 'function') return nada;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return nada;
  let e = 0, raf = 0, parado = false;
  const cuadro = ahora => {
    if (parado) return;
    e += ((hablando() ? 1 : 0) - e) * 0.05;
    const p = posturaCuerpo(ahora / 1000, e, apertura());
    const tr = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px) rotate(${p.r.toFixed(3)}deg) scale(${p.s.toFixed(4)})`;
    for (const el of capas()) { el.style.transformOrigin = '50% 90%'; el.style.transform = tr; }
    raf = requestAnimationFrame(cuadro);
  };
  raf = requestAnimationFrame(cuadro);
  return { parar() { parado = true; cancelAnimationFrame(raf); for (const el of capas()) el.style.transform = ''; } };
}

if (typeof module !== 'undefined') module.exports = { CUERPO, posturaCuerpo, crearCuerpo };
