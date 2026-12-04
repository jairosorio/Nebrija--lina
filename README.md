# Nebrija Lina

LINA, asistente virtual de la Universidad Nebrija. El proyecto viene de Claude Cowork y se construye en Claude Code.

## Contenido
- [`docs/argumentario.md`](docs/argumentario.md): quién es LINA, cómo habla, reglas, respuestas por tema, objeciones y pendientes.
- [`data/programas.json`](data/programas.json): base de datos de programas online (18: 2 grados y 16 másteres).
- [`data/admision.json`](data/admision.json): pasos de admisión, requisitos, becas, cotización y sedes.
- [`data/intenciones.json`](data/intenciones.json): las respuestas de LINA por tema, en orden.
- [`src/lina.js`](src/lina.js): el cerebro de LINA. Lee los tres archivos de datos; no lleva datos dentro.
- [`paginas/`](paginas): las tres páginas (web, app y app en celular), listas para publicar.

Todos los datos están **por validar con la universidad**. Los campos en `null` (precio, duración, créditos, inicio, enlace) los confirma un asesor; LINA no los inventa.

## Cambiar algo de LINA
1. Edita el archivo de `data/` que toque (o `src/lina.js` si cambia la lógica).
2. Mete los cambios en las tres páginas a la vez:
   ```bash
   npm run build
   ```
3. Comprueba que nada se rompió:
   ```bash
   npm test
   ```
4. Publica las páginas de `paginas/` en sus prototipos.

Cada página lleva el cerebro y los datos dentro, entre las marcas `LINA:inicio` y `LINA:fin`. Ese tramo lo escribe `npm run build`: no se edita a mano.

## Prototipos
| Página | Archivo | Enlace |
|--------|---------|--------|
| Web Universidad Nebrija | `paginas/web/index.html` | https://claude.ai/artifact/VfRfh1QUdxFGtPeWbSR9DC |
| App LINA | `paginas/app/index.html` | https://claude.ai/artifact/1ThJpwegAYjjv9vP3YUcig |
| App LINA en celular | `paginas/celular/app.html` | https://claude.ai/artifact/7hs72nhdaR5ps8LJ5d7Zwn |

Las imágenes y el video de LINA están en los prototipos, no en este repo.

> El proyecto MARE (Peter, asesor virtual) está en su propio repositorio: [jairosorio/mare-peter](https://github.com/jairosorio/mare-peter).
