# Voz y boca de LINA sin HeyGen

Hace los videos de `paginas/celular/lina/v/` (respuestas cortas) y los largos que no son de HeyGen.

- **Voz:** Supertonic 3, voz de mujer número 1, un semitono más arriba. Es de uso libre. Los modelos se bajan de GitHub (k2-fsa/sherpa-onnx).
- **Boca:** no se dibuja nada. Se usan pedazos de los videos de HeyGen que suenan parecido, ajustados al ritmo de la voz y unidos en las pausas.
- **Pasos:** `lista.py` saca los textos de la app, `tanda.py 0` y `tanda.py 1` hacen los videos, y `oir.py` los escucha y avisa si alguna palabra salió mal.
- El nombre del archivo sale del texto. Si se cambia un texto corto en `app.html`, contesta la voz del celular hasta hacer el video otra vez.
- Las rutas de los programas apuntan a la carpeta de trabajo donde se hicieron; hay que ajustarlas.
