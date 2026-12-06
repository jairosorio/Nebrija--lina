// Mete los datos y el cerebro de LINA en las páginas, entre las marcas LINA:inicio y LINA:fin,
// y la boca animada (src/boca.js) entre BOCA:inicio y BOCA:fin.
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

const boca = leer('src/boca.js').replace(/\nif \(typeof module[^\n]*\n?$/, '\n').trim();
const bloqueBoca = `/* BOCA:inicio · Generado con "node scripts/build.js" desde src/boca.js. No editar a mano. */
${boca}
/* BOCA:fin */`;
const marcaBoca = /\/\* BOCA:inicio[\s\S]*?\/\* BOCA:fin \*\//;

const check = process.argv.includes('--check');
const archivos = leer('src/archivos-app.js').trim().replace(/^\/\* ARCHIVOS:inicio[^\n]*\n/, '').replace(/\n\s*\/\* ARCHIVOS:fin \*\/$/, '');
const bloqueArchivos = ` /* ARCHIVOS:inicio · Generado con "node scripts/build.js" desde src/archivos-app.js. No editar a mano. */\n${archivos}\n /* ARCHIVOS:fin */`;
const marcaArchivos = / \/\* ARCHIVOS:inicio[\s\S]*?\/\* ARCHIVOS:fin \*\//;
// Archivos que acompañan a la app (se publican junto a paginas/app/index.html)
const COPIAS = [['src/lectores.js', 'paginas/app/lectores.js']];
const marca = /\/\* LINA:inicio[\s\S]*?\/\* LINA:fin \*\//;
let mal = 0;
for (const f of PAGINAS) {
  const ruta = path.join(raiz, f);
  const html = fs.readFileSync(ruta, 'utf8');
  if (!marca.test(html)) { console.error(`✗ ${f}: no tiene las marcas LINA:inicio / LINA:fin`); mal++; continue; }
  let nuevo = html.replace(marca, () => bloque);
  if (marcaArchivos.test(nuevo)) nuevo = nuevo.replace(marcaArchivos, () => bloqueArchivos);
  if (!marcaBoca.test(nuevo)) { console.error(`✗ ${f}: no tiene las marcas BOCA:inicio / BOCA:fin`); mal++; continue; }
  nuevo = nuevo.replace(marcaBoca, () => bloqueBoca);
  if (nuevo === html) { console.log(`= ${f}`); continue; }
  if (check) { console.error(`✗ ${f}: desactualizada, ejecuta node scripts/build.js`); mal++; continue; }
  fs.writeFileSync(ruta, nuevo);
  console.log(`✓ ${f}`);
}
for (const [de, a] of COPIAS) {
  const contenido = leer(de), ruta = path.join(raiz, a);
  const actual = fs.existsSync(ruta) ? fs.readFileSync(ruta, 'utf8') : null;
  if (actual === contenido) { console.log(`= ${a}`); continue; }
  if (check) { console.error(`✗ ${a}: desactualizado, ejecuta node scripts/build.js`); mal++; continue; }
  fs.writeFileSync(ruta, contenido); console.log(`✓ ${a}`);
}
process.exit(mal ? 1 : 0);
