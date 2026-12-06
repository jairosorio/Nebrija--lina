// Comprueba la respiración y el vaivén de LINA (src/cuerpo.js).
// Uso: npm test
const test = require('node:test');
const assert = require('node:assert');
const { CUERPO, posturaCuerpo, crearCuerpo } = require('../src/cuerpo.js');

// Mayor desplazamiento del borde de una foto de 460 × 600 px, con giro desde abajo.
const borde = p => Math.abs(p.x) + Math.abs(p.y) + Math.abs(Math.tan(p.r * Math.PI / 180)) * 600 * 0.9;

test('el movimiento es suave: nunca se sale del marco (6 px de margen)', () => {
  for (let t = 0; t < 60; t += 0.05) for (const e of [0, 1]) for (const a of [0, 1]) {
    const p = posturaCuerpo(t, e, a);
    assert.ok(borde(p) < 6, `se mueve demasiado en t=${t}: ${borde(p)}`);
    assert.ok(p.s >= 1 && p.s < 1.02, `escala ${p.s}`);
  }
});

test('respira: sube y baja con el tiempo', () => {
  const arriba = posturaCuerpo(CUERPO.respira / 4), abajo = posturaCuerpo(CUERPO.respira * 3 / 4);
  assert.ok(arriba.y < abajo.y);
  assert.ok(arriba.s > abajo.s);
});

test('se mueve más cuando habla', () => {
  let quieta = 0, habla = 0;
  for (let t = 0; t < 10; t += 0.1) {
    quieta += Math.abs(posturaCuerpo(t, 0, 0).y - posturaCuerpo(t + 0.1, 0, 0).y);
    habla += Math.abs(posturaCuerpo(t, 1, 0).y - posturaCuerpo(t + 0.1, 1, 0).y);
  }
  assert.ok(habla > quieta * 1.5);
});

test('sin página no hace nada y no falla', () => {
  assert.doesNotThrow(() => crearCuerpo(() => []).parar());
});
