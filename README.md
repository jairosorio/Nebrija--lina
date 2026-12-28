# Nebrija Lina

LINA, asistente virtual de la Universidad Nebrija. El proyecto viene de Claude Cowork y se construye en Claude Code.

## Contenido
- [`docs/argumentario.md`](docs/argumentario.md): quién es LINA, cómo habla, reglas, respuestas por tema, objeciones y pendientes.
- [`data/programas.json`](data/programas.json): base de datos de programas online (22: 8 grados y 14 másteres). Periodismo Digital y Protección de Datos están en pausa, en [`data/programas-en-pausa.json`](data/programas-en-pausa.json), hasta que la universidad los confirme.
- [`data/admision.json`](data/admision.json): pasos de admisión, requisitos, becas, cotización y sedes.
- [`data/intenciones.json`](data/intenciones.json): las respuestas de LINA por tema, en orden.
- [`src/lina.js`](src/lina.js): el cerebro de LINA. Lee los tres archivos de datos; no lleva datos dentro.
- [`src/lectores.js`](src/lectores.js) y [`src/archivos-app.js`](src/archivos-app.js): adjuntar archivos en la app (leer PDF, Word, Excel e imágenes; guardar archivos y conversación).
- [`src/boca.js`](src/boca.js): la boca animada de LINA, que se mueve mientras habla.
- [`src/cuerpo.js`](src/cuerpo.js): la respiración y el vaivén de LINA, más marcados cuando habla.
- [`src/parpadeo.js`](src/parpadeo.js): el parpadeo de LINA (usa las imágenes `lina/lids-*.png` de los prototipos).
- [`paginas/`](paginas): las tres páginas (web, app y app en celular), listas para publicar, y el panel administrativo del celular.

- [`servidor/`](servidor): LINA en casa. Un servidor sencillo para que conteste en el momento, con inteligencia artificial y su voz. `python servidor/empacar.py salida.zip` arma la carpeta para el computador, que trae una libreta de prospectos y preguntas (`/panel`) guardada solo en ese equipo, y `python servidor/pruebas.py` revisa los candados. La clave nunca se guarda en el repositorio.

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

## Panel administrativo (para el personal, no para estudiantes)
La app del celular tiene un panel para manejar el call center: [`paginas/celular/admin.html`](paginas/celular/admin.html). Se abre desde **Ajustes → Abrir panel administrativo**, y con «Volver a LINA» se regresa a la app.

- **Niveles:** estratégico, táctico y operacional, con 3 indicadores cada uno y aviso de qué hay que escalar.
- **Hoy:** 12 indicadores con semáforo. Al tocar uno se carga el valor real.
- **Proceso, Equipo, LINA y Rituales:** el camino del lead hasta la matrícula, los roles, los agentes y las reuniones de control.

Ojo: las cifras son de ejemplo, y lo que se carga queda guardado solo en ese celular. El panel no tiene clave todavía: para que solo entre el personal hace falta un inicio de sesión de verdad.

## La voz de LINA
LINA habla como mujer colombiana. Usa la voz del navegador de quien la escucha: busca primero una voz de Colombia, luego de Latinoamérica y, solo si no hay otra, de España. Nunca usa voz de hombre.

- En **Microsoft Edge** (Windows) hay voz colombiana de mujer, Salomé: ahí suena con acento colombiano.
- En **Chrome** y en **Safari** normalmente no hay voz colombiana: LINA usa una voz latinoamericana de mujer (de México o Estados Unidos).

## El video de bienvenida (solo en la app en celular)
Al entrar, LINA saluda en un video (`paginas/celular/bienvenida-media.mp4`) con el micrófono a la vista. Si se toca el micrófono o el teclado, el video se corta y LINA atiende. Si el video no carga, saluda con la voz del navegador.

Desde el 23 de diciembre de 2026 la app en celular usa una sola imagen de LINA, `lina/media.webp`, con el mismo encuadre del video. Por eso ahí no cambia de gesto. Mientras contesta se repite, sin sonido, el video `lina/habla-media.mp4` (los labios no siguen cada palabra); callada, se repite `lina/escucha-media.mp4` (parpadea con la boca cerrada). Si los videos no cargan, queda la foto. La foto de entrada y los videos van en el mismo punto de la pantalla y se mueven juntos, para que no haya salto. Los gestos anteriores siguen en la carpeta `lina/`.

En la entrada la foto se ve completa, sin arco, y LINA parpadea. Cuando empieza a hablar aparece el arco, sin que LINA cambie de sitio ni de tamaño. Los archivos sin `-media` son del tamaño anterior (24 de diciembre de 2026).

## Respuestas en video (solo en la app en celular)
LINA contesta con un video de HeyGen, con voz y labios juntos, cuando le preguntan por programas, grados, másteres, el área de empresa, admisión, becas, precio o un asesor, y también cuando le dan las gracias o se despiden. El video `universidad.mp4` contesta "cuéntame de la universidad" y las preguntas de ranking; sus datos son de 2026 (U-Ranking y presentación de Nebrija) y toca revisarlos cada año. Los requisitos tienen un video para grado y otro para máster; si no dicen cuál, LINA pregunta y muestra dos botones. También hay video de las ventajas de estudiar online y de la universidad internacional. LINA entiende cuando le contestan el país o las horas libres. Si la persona tiene dudas ("no sé", "estoy pensando", "déjame lo medito"), sale el video de motivación una vez; si sigue la duda, contesta corto con la voz del celular. Si alguien habla de hacerse daño, no sale ningún video: LINA le pide buscar ayuda ya. Los videos están en `paginas/celular/lina/r/`. Los textos están en `CLIPS`, dentro de `app.html`: si cambia un video, hay que cambiar también su texto.

- Las demás preguntas, las quejas y quien prefiere que lo traten de usted se contestan con la voz del celular.
- Si el video no carga, LINA dice el mismo texto con la voz del celular.
- Después del video del asesor se abre el formulario de prueba. No guarda ni envía datos.
- `lina/entrada.mp4` es el clip de la entrada: LINA parpadea y se acomoda hasta el punto exacto donde arranca el saludo. Si cambia el saludo, hay que rehacer ese clip y `lina/inicio.webp`.

## Botones a la web de la universidad (solo en la app en celular)
Debajo de la respuesta de LINA sale un botón para ver los perfiles, y cada ficha tiene "Ver perfil en la web". Los enlaces están en `data/programas.json` (`url_oficial`), junto con `modalidad_web` y `nombre_web`, tomados de nebrija.com el 24 de diciembre de 2026. Periodismo Digital y de Datos, y Protección de Datos y Seguridad no aparecieron en el índice de la universidad: su botón lleva a la lista de másteres.

## El cuerpo de LINA
LINA respira y se mece muy suave todo el tiempo, y se mueve un poco más mientras habla (como un leve movimiento de cabeza y hombros). Se mueve la foto completa, muy poco, para que nunca se salga del marco. Es gratis: lo hace el mismo navegador. Si la persona pidió «reducir movimiento» en su equipo, LINA se queda quieta.

## La boca de LINA
Cuando LINA habla, su boca se abre y se cierra sobre la foto en las tres páginas: baja el labio de abajo, la barbilla y la mandíbula, y se ve el interior de la boca. Se abre más con la «a», menos con la «i» y la «u», se cierra con la m, la b, la p y en las pausas, y se ajusta palabra a palabra con la voz del navegador. Si la voz tarda más de lo calculado, la boca sigue moviéndose hasta que termina. Funciona en las 8 poses (`lina/*.webp`).

- Con el sonido apagado, la boca también se mueve mientras aparece el texto.
- Se mueve aunque el equipo tenga «reducir movimiento» activado (así se ve que LINA habla). La respiración y el parpadeo sí se apagan en ese caso.
- Si se cambia o se añade una imagen de LINA, hay que medir su boca en `BOCA_POSES`, dentro de `src/boca.js`: las dos comisuras, el centro de los labios, el borde de la barbilla y el ancho de la mandíbula. Después: `npm run build`.

## Adjuntar archivos (solo en la App LINA)
En la app hay un botón con un clip, junto a «Enviar». Ahí se suben PDF, Word, Excel, imágenes y audios desde el computador (también se pueden arrastrar). LINA los lee y responde sobre ellos en la misma conversación. Los archivos y la conversación quedan guardados en la app, en un espacio privado de cada persona; se ven en «Mis archivos» (icono de carpeta).

| Tipo | Se guarda | LINA lo lee |
|------|-----------|-------------|
| PDF | sí | sí (texto; si es escaneado, lee hasta 4 páginas como imagen) |
| Word `.docx` | sí | sí |
| Excel `.xlsx`, CSV | sí | sí |
| Imágenes (PNG, JPG, WebP, GIF) | sí | sí |
| Audio (MP3, M4A, WAV, OGG, WebM) | sí, y se escucha en la app | no |
| Word `.doc` y Excel `.xls` antiguos | sí | no: hay que guardarlos como `.docx` / `.xlsx` |

Límites: 20 MB por archivo (15 MB para Word, Excel y audio); LINA lee hasta 90 000 caracteres por archivo. Solo quien puede editar la app puede adjuntar. Al publicar la app hay que subir también `paginas/app/lectores.js` y `paginas/app/lib/` (lectores de PDF y Word, ver `lib/LEEME.md`).

## Prototipos
| Página | Archivo | Enlace |
|--------|---------|--------|
| Web Universidad Nebrija | `paginas/web/index.html` | https://claude.ai/artifact/VfRfh1QUdxFGtPeWbSR9DC |
| App LINA | `paginas/app/index.html` | https://claude.ai/artifact/1ThJpwegAYjjv9vP3YUcig |
| App LINA en celular | `paginas/celular/app.html` | https://claude.ai/artifact/7hs72nhdaR5ps8LJ5d7Zwn |

La app en celular usa además `buzon.js` (mensajes entre apps) y `pagos.js` (sección de pagos, con espacios simulados); se publican junto a `app.html`.

Las tres páginas parpadean con las imágenes `lina/lids-*.png` (párpados cerrados de cada pose), que deben estar publicadas en cada prototipo.

Las imágenes y el video de LINA están en los prototipos, no en este repo.

> El proyecto MARE (Peter, asesor virtual) está en su propio repositorio: [jairosorio/mare-peter](https://github.com/jairosorio/mare-peter).
