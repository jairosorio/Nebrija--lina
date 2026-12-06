// Comprueba el parpadeo de LINA (src/parpadeo.js).
// Uso: npm test
const test = require('node:test');
const assert = require('node:assert');
const { PARPADEO, esperaParpadeo, parpadosDe, crearParpadeo } = require('../src/parpadeo.js');

test('parpadea cada 2,6 a 6 segundos', () => {
  assert.strictEqual(esperaParpadeo(0), 2600);
  assert.strictEqual(esperaParpadeo(1), 6000);
  for (let i = 0; i < 50; i++) { const t = esperaParpadeo(); assert.ok(t >= 2600 && t <= 6000); }
});

test('el ojo se cierra solo un instante', () => {
  assert.ok(PARPADEO.cerrado >= 80 && PARPADEO.cerrado <= 200);
  assert.ok(PARPADEO.doble > 0 && PARPADEO.doble < 0.5);
});

test('cada pose tiene su archivo de párpados', () => {
  assert.strictEqual(parpadosDe('hablando'), 'lina/lids-hablando.png');
});

test('sin página (o sin imagen) no hace nada y no falla', () => {
  const p = crearParpadeo(null, { pose: () => 'saludo' });
  assert.doesNotThrow(() => { p.parpadear(); p.parar(); });
});
