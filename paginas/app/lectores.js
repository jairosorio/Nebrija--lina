// Lectores de archivos para LINA: sacan el texto de lo que el usuario adjunta, dentro del navegador.
// PDF con pdf.js y Word con mammoth (los dos van como archivos de la propia app, en lib/);
// Excel (.xlsx) con un lector propio, sin dependencias. Nada se descarga de otros sitios.
(function (global) {
  const MAX_TEXTO = 90000; // caracteres que se guardan y se envían a LINA por archivo

  const ext = nombre => (String(nombre).toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || '';

  // Qué es cada archivo y cómo se guarda
  const TIPOS = {
    pdf: { clase: 'pdf', mime: 'application/pdf', nativo: true },
    png: { clase: 'imagen', mime: 'image/png', nativo: true },
    jpg: { clase: 'imagen', mime: 'image/jpeg', nativo: true },
    jpeg: { clase: 'imagen', mime: 'image/jpeg', nativo: true },
    gif: { clase: 'imagen', mime: 'image/gif', nativo: true },
    webp: { clase: 'imagen', mime: 'image/webp', nativo: true },
    docx: { clase: 'word', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
    doc: { clase: 'word-antiguo', mime: 'application/msword' },
    xlsx: { clase: 'excel', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    xls: { clase: 'excel-antiguo', mime: 'application/vnd.ms-excel' },
    csv: { clase: 'csv', mime: 'text/csv', nativo: true },
    txt: { clase: 'texto', mime: 'text/plain', nativo: true },
    md: { clase: 'texto', mime: 'text/markdown', nativo: true },
    mp3: { clase: 'audio', mime: 'audio/mpeg' },
    m4a: { clase: 'audio', mime: 'audio/mp4' },
    aac: { clase: 'audio', mime: 'audio/aac' },
    wav: { clase: 'audio', mime: 'audio/wav' },
    ogg: { clase: 'audio', mime: 'audio/ogg' },
    oga: { clase: 'audio', mime: 'audio/ogg' },
    opus: { clase: 'audio', mime: 'audio/ogg' },
    webm: { clase: 'audio', mime: 'audio/webm' },
    flac: { clase: 'audio', mime: 'audio/flac' }
  };
  const tipoDe = file => {
    const e = ext(file.name);
    if (TIPOS[e]) return { ext: e, ...TIPOS[e] };
    if (/^image\/(png|jpeg|gif|webp)$/.test(file.type)) return { ext: e, clase: 'imagen', mime: file.type, nativo: true };
    if (/^audio\//.test(file.type)) return { ext: e, clase: 'audio', mime: file.type };
    return null;
  };
  const ACEPTA = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg,.gif,.webp,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.webm,.flac,image/*,audio/*';

  const recorta = t => {
    t = String(t || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return t.length > MAX_TEXTO ? { texto: t.slice(0, MAX_TEXTO), recortado: true } : { texto: t, recortado: false };
  };

  // ---------- ZIP mínimo (para .xlsx) ----------
  async function inflar(datos) {
    const ds = new DecompressionStream('deflate-raw');
    const out = new Blob([datos]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(out).arrayBuffer());
  }
  async function abrirZip(buf) {
    const u = new Uint8Array(buf), v = new DataView(buf);
    let fin = -1;
    for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error('zip');
    const n = v.getUint16(fin + 10, true);
    let p = v.getUint32(fin + 16, true);
    const archivos = {};
    const dec = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true);
      const ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true);
      const local = v.getUint32(p + 42, true);
      const nombre = dec.decode(u.subarray(p + 46, p + 46 + ln));
      archivos[nombre] = async () => {
        const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
        const crudo = u.subarray(inicio, inicio + tam);
        const bytes = metodo === 0 ? crudo : metodo === 8 ? await inflar(crudo) : null;
        if (!bytes) throw new Error('zip-metodo');
        return dec.decode(bytes);
      };
      p += 46 + ln + le + lc;
    }
    return archivos;
  }

  // ---------- Excel (.xlsx) ----------
  const xml = t => new DOMParser().parseFromString(t, 'application/xml');
  const porTag = (nodo, tag) => [...nodo.getElementsByTagNameNS('*', tag)];
  const col = ref => { let n = 0; for (const c of String(ref).replace(/\d+/g, '')) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; };
  const celdaCsv = s => /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  async function leerXlsx(buf) {
    const z = await abrirZip(buf);
    const compartidos = z['xl/sharedStrings.xml'] ? porTag(xml(await z['xl/sharedStrings.xml']()), 'si').map(si => porTag(si, 't').map(t => t.textContent).join('')) : [];
    const libro = xml(await z['xl/workbook.xml']());
    const rels = z['xl/_rels/workbook.xml.rels'] ? xml(await z['xl/_rels/workbook.xml.rels']()) : null;
    const destino = {};
    if (rels) porTag(rels, 'Relationship').forEach(r => { destino[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const hojas = porTag(libro, 'sheet');
    const partes = [];
    for (let i = 0; i < hojas.length; i++) {
      const h = hojas[i];
      const rid = h.getAttribute('r:id') || h.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      let ruta = destino[rid] ? destino[rid].replace(/^\//, '') : 'worksheets/sheet' + (i + 1) + '.xml';
      if (!ruta.startsWith('xl/')) ruta = 'xl/' + ruta;
      if (!z[ruta]) continue;
      const doc = xml(await z[ruta]());
      const filas = porTag(doc, 'row').map(r => {
        const fila = [];
        porTag(r, 'c').forEach((c, j) => {
          const t = c.getAttribute('t'), vNodo = porTag(c, 'v')[0];
          let val = '';
          if (t === 's' && vNodo) val = compartidos[+vNodo.textContent] || '';
          else if (t === 'inlineStr') val = porTag(c, 't').map(x => x.textContent).join('');
          else if (t === 'b' && vNodo) val = vNodo.textContent === '1' ? 'VERDADERO' : 'FALSO';
          else if (vNodo) val = vNodo.textContent;
          const k = c.getAttribute('r') ? col(c.getAttribute('r')) : j;
          fila[k] = val;
        });
        return Array.from(fila, x => celdaCsv(x == null ? '' : String(x))).join(',').replace(/,+$/, '');
      }).filter(f => f);
      partes.push('### Hoja: ' + (h.getAttribute('name') || 'Hoja ' + (i + 1)) + '\n' + filas.join('\n'));
    }
    return partes.join('\n\n');
  }

  // ---------- PDF ----------
  let pdfjs = null;
  async function cargarPdfjs() {
    if (!pdfjs) {
      pdfjs = await import(new URL('lib/pdf.min.mjs', document.baseURI).href);
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', document.baseURI).href;
    }
    return pdfjs;
  }
  async function leerPdf(buf) {
    const lib = await cargarPdfjs();
    const pdf = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    const partes = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const pag = await pdf.getPage(i);
      const c = await pag.getTextContent();
      let t = '';
      for (const it of c.items) t += it.str + (it.hasEOL ? '\n' : ' ');
      partes.push('--- Página ' + i + ' ---\n' + t.trim());
      if (partes.join('\n').length > MAX_TEXTO) break;
    }
    const texto = partes.join('\n\n');
    // Escaneado (casi sin texto): las primeras páginas como imágenes para que LINA las vea
    const imagenes = [];
    if (texto.replace(/--- Página \d+ ---/g, '').replace(/\s/g, '').length < 40 * Math.min(pdf.numPages, 3)) {
      for (let i = 1; i <= Math.min(pdf.numPages, 4); i++) {
        const pag = await pdf.getPage(i);
        const vp = pag.getViewport({ scale: Math.min(2, 1400 / pag.getViewport({ scale: 1 }).width) });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
        await pag.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        imagenes.push(await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85)));
      }
    }
    return { texto, paginas: pdf.numPages, imagenes };
  }

  // ---------- Word (.docx) ----------
  let mammothListo = null;
  function cargarMammoth() {
    if (global.mammoth) return Promise.resolve(global.mammoth);
    if (!mammothListo) mammothListo = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = new URL('lib/mammoth.browser.min.js', document.baseURI).href;
      s.onload = () => ok(global.mammoth); s.onerror = mal;
      document.head.appendChild(s);
    });
    return mammothListo;
  }
  async function leerDocx(buf) {
    const m = await cargarMammoth();
    const r = await m.extractRawText({ arrayBuffer: buf });
    return r.value;
  }

  // ---------- Entrada única ----------
  // Devuelve { texto, recortado, imagenes: Blob[], nota, paginas }
  async function leer(file, tipo) {
    const buf = await file.arrayBuffer();
    let texto = '', imagenes = [], nota = '', paginas;
    switch (tipo.clase) {
      case 'pdf': { const r = await leerPdf(buf); texto = r.texto; imagenes = r.imagenes; paginas = r.paginas; if (imagenes.length) nota = 'PDF escaneado: LINA mira las primeras páginas como imágenes.'; break; }
      case 'word': texto = await leerDocx(buf); break;
      case 'excel': texto = await leerXlsx(buf); break;
      case 'csv': case 'texto': texto = new TextDecoder().decode(buf); break;
      case 'imagen': imagenes = [file]; break;
      case 'audio': nota = 'LINA todavía no puede escuchar audios. El audio queda guardado y se puede reproducir.'; break;
      case 'word-antiguo': nota = 'Es un Word antiguo (.doc). LINA no puede leerlo; guárdalo como .docx y vuelve a adjuntarlo.'; break;
      case 'excel-antiguo': nota = 'Es un Excel antiguo (.xls). LINA no puede leerlo; guárdalo como .xlsx o .csv y vuelve a adjuntarlo.'; break;
    }
    return { ...recorta(texto), imagenes, nota, paginas };
  }

  // ---------- Guardar archivos que el almacén no acepta (Word, Excel, audio) ----------
  // Se guardan como texto en base64 dentro de un .txt y al descargarlos se reconstruye el original.
  async function aBase64(blob) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function deBase64(b64, mime) {
    const s = atob(b64.trim()), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new Blob([u], { type: mime });
  }

  global.LinaLectores = { tipoDe, leer, aBase64, deBase64, ACEPTA, MAX_TEXTO, leerXlsx, abrirZip };
})(typeof window !== 'undefined' ? window : globalThis);
