# Librerías incluidas en la app de LINA

Van como archivos de la propia app para no cargar nada de otros sitios.

| Archivo | Librería | Versión | Licencia |
|---------|----------|---------|----------|
| `pdf.min.mjs`, `pdf.worker.min.mjs` | [pdf.js](https://github.com/mozilla/pdf.js) (`pdfjs-dist`) | 4.10.38 | Apache-2.0 |
| `mammoth.browser.min.js` | [mammoth](https://github.com/mwilliamson/mammoth.js) | 1.13.0 | BSD-2-Clause |

Para actualizarlas: `npm install pdfjs-dist@4 mammoth` en una carpeta aparte y copiar estos archivos desde `node_modules`.
