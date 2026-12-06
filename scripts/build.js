// Mete los datos y el cerebro de LINA en las páginas, entre las marcas LINA:inicio y LINA:fin,
// y la boca, el parpadeo y el cuerpo (src/boca.js, src/parpadeo.js, src/cuerpo.js) entre sus marcas.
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

// Piezas que se copian tal cual en las tres páginas, cada una entre sus marcas.
const PIEZAS = [['BOCA', 'src/boca.js'], ['PARPADEO', 'src/parpadeo.js'], ['CUERPO', 'src/cuerpo.js']].map(([nombre, archivo]) => {
  const codigo = leer(archivo).replace(/\nif \(typeof module[^\n]*\n?$/, '\n').trim();
  return {
    nombre,
    marca: new RegExp(`/\\* ${nombre}:inicio[\\s\\S]*?/\\* ${nombre}:fin \\*/`),
    bloque: `/* ${nombre}:inicio · Generado con "node scripts/build.js" desde ${archivo}. No editar a mano. */\n${codigo}\n/* ${nombre}:fin */`
  };
});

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
  const falta = PIEZAS.find(p => !p.marca.test(nuevo));
  if (falta) { console.error(`✗ ${f}: no tiene las marcas ${falta.nombre}:inicio / ${falta.nombre}:fin`); mal++; continue; }
  for (const p of PIEZAS) nuevo = nuevo.replace(p.marca, () => p.bloque);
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
