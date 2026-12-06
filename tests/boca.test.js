// Comprueba la boca animada de LINA (src/boca.js).
// Uso: npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { BOCA_POSES, planBoca, aperturaBoca, poseDeImagen } = require('../src/boca.js');

test('hay boca para todas las poses que usan las páginas', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'paginas', 'app', 'index.html'), 'utf8');
  const alt = /const ALT = \{([^}]*)\}/.exec(html)[1];
  const poses = [...alt.matchAll(/(\w+):/g)].map(m => m[1]);
  assert.ok(poses.length >= 8);
  for (const p of poses) assert.ok(BOCA_POSES[p], `falta la boca de la pose ${p}`);
  for (const [p, b] of Object.entries(BOCA_POSES)) {
    assert.ok(b.x1 < b.x2 && b.x1 >= 0 && b.x2 <= 560, `${p}: comisuras`);
    for (const y of [b.y1, b.y2, b.yc]) assert.ok(y > 200 && y < 300, `${p}: altura de la boca`);
    assert.ok(b.yb > b.yc + 15 && b.yb < 310, `${p}: barbilla`);
    assert.ok(b.aj >= (b.x2 - b.x1) / 2, `${p}: la mandíbula es al menos tan ancha como la boca`);
    assert.ok(b.cuello >= 0 && b.cuello <= 20, `${p}: cuello`);
  }
});

test('las vocales abren la boca y m, b, p y los puntos la cierran', () => {
  const { cuadros } = planBoca('mamá');
  const v = cuadros.slice(1, -1).map(c => c.v);
  assert.deepStrictEqual(v, [0, 1, 0, 1]);
  assert.strictEqual(planBoca('Hola.').cuadros.at(-2).v, 0);
  assert.ok(planBoca('a').cuadros[1].v > planBoca('i').cuadros[1].v);
});

test('el plan dura más con más texto y menos con más velocidad', () => {
  const corto = planBoca('Hola'), largo = planBoca('Hola, soy LINA, la asistente virtual de la Universidad Nebrija.');
  assert.ok(largo.duracion > corto.duracion * 5);
  assert.ok(planBoca('Hola, soy LINA', 1.5).duracion < planBoca('Hola, soy LINA', 1).duracion);
  // unas 12 a 16 letras por segundo, como una voz en español
  const porSeg = largo.marcas.length / (largo.duracion / 1000);
  assert.ok(porSeg > 10 && porSeg < 18, `letras por segundo: ${porSeg}`);
});

test('las marcas van en orden para ajustar con la voz', () => {
  const { marcas } = planBoca('¿Qué documentos necesito?');
  for (let i = 1; i < marcas.length; i++) assert.ok(marcas[i] >= marcas[i - 1]);
});

test('la apertura se interpola entre cuadros y queda en 0 al final', () => {
  const c = [{ t: 0, v: 0 }, { t: 100, v: 1 }, { t: 200, v: 0 }];
  assert.strictEqual(aperturaBoca(c, 50), 0.5);
  assert.strictEqual(aperturaBoca(c, 100), 1);
  assert.strictEqual(aperturaBoca(c, 999), 0);
  assert.strictEqual(aperturaBoca(c, -5), 0);
  const { cuadros, duracion } = planBoca('Hola');
  assert.strictEqual(aperturaBoca(cuadros, duracion + 10), 0);
});

test('reconoce la pose por el nombre de la imagen', () => {
  assert.strictEqual(poseDeImagen({ src: 'https://x/lina/hablando.webp' }), 'hablando');
  assert.strictEqual(poseDeImagen({ currentSrc: 'lina/saludo.webp', src: '' }), 'saludo');
  assert.strictEqual(poseDeImagen({ src: 'https://x/lina/patio.webp' }), null);
  assert.strictEqual(poseDeImagen(null), null);
});
