// Mete los datos y el cerebro de LINA en las páginas, entre las marcas LINA:inicio y LINA:fin.
// Uso: node scripts/build.js           (actualiza paginas/)
//      node scripts/build.js --check   (falla si alguna página no está al día)
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const PAGINAS = ['paginas/web/index.html', 'paginas/app/index.html', 'paginas/celular/app.html'];

const datos = {
  programas: JSON.parse(leer('data/programas.json')),
  admision: JSON.parse(leer('data/admision.json')),
  intenciones: JSON.parse(leer('data/intenciones.json'))
};
// Que ningún texto pueda cerrar la etiqueta <script> por accidente
const json = JSON.stringify(datos).replace(/</g, '\\u003c');
const cerebro = leer('src/lina.js').replace(/\nif \(typeof module[^\n]*\n?$/, '\n').trim();

const bloque = `/* LINA:inicio · Generado con "node scripts/build.js" desde data/ y src/lina.js del repo Nebrija--lina. No editar a mano. */
const LINA = (() => {
${cerebro}
return crearLina(${json});
})();
/* LINA:fin */`;

const check = process.argv.includes('--check');
const marca = /\/\* LINA:inicio[\s\S]*?\/\* LINA:fin \*\//;
let mal = 0;
for (const f of PAGINAS) {
  const ruta = path.join(raiz, f);
  const html = fs.readFileSync(ruta, 'utf8');
  if (!marca.test(html)) { console.error(`✗ ${f}: no tiene las marcas LINA:inicio / LINA:fin`); mal++; continue; }
  const nuevo = html.replace(marca, () => bloque);
  if (nuevo === html) { console.log(`= ${f}`); continue; }
  if (check) { console.error(`✗ ${f}: desactualizada, ejecuta node scripts/build.js`); mal++; continue; }
  fs.writeFileSync(ruta, nuevo);
  console.log(`✓ ${f}`);
}
process.exit(mal ? 1 : 0);
