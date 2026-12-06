/* Buz\u00f3n de mis apps \u2014 mensajes y archivos compartidos entre apps, guardados en Google Drive.
   Uso: <script src="buzon.js" data-app="Casa Dental" data-bottom="96" data-right="14" defer></script> */
(() => {
  'use strict';
  const me = document.currentScript || document.querySelector('script[src*="buzon.js"]');
  const APP = (me && me.dataset.app) || document.title || 'App';
  const APPS = ['Casa Dental', 'LINA', 'Mare Peter'];
  const BOTTOM = (me && me.dataset.bottom) || '96';
  const RIGHT = (me && me.dataset.right) || '14';
  const HOST = me && me.dataset.host;
  const TOP = me && me.dataset.top;
  const POS = HOST ? 'absolute' : 'fixed';
  const SERVER = 'Google Drive';
  const FOLDER_NAME = 'Buz\u00f3n de mis apps';
  const FOLDER_DEFAULT = '1X5VAGdt4csHOSh40iVRou_SGPXZ5fuyM';
  const LS = 'buzonApps:v1:';
  const POLL = 20000;
  const MAX_INLINE = 700 * 1024;

  /* ---------- almacenamiento local (para ver todo al instante y sin conexi\u00f3n) ---------- */
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} }
  };
  let msgs = ls.get('msgs', {});          // id -> mensaje
  let lastSeen = ls.get('seen:' + APP, 0);
  let folderId = ls.get('folder', FOLDER_DEFAULT);

  /* ---------- acceso a Claude / Drive ---------- */
  const getClaude = () => {
    try { if (window.claude && window.claude.use) return window.claude; } catch (e) {}
    try { if (parent !== window && parent.claude && parent.claude.use) return parent.claude; } catch (e) {}
    return null;
  };
  let mcpP = null;
  const mcp = () => {
    if (!mcpP) mcpP = new Promise(res => {
      let tries = 0;
      const t = () => { const c = getClaude(); if (c) c.use('mcp').then(res, () => res(null)); else if (++tries > 40) res(null); else setTimeout(t, 250); };
      t();
    });
    return mcpP;
  };
  const payloadOf = r => {
    let p = r && r.payload;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) {} }
    if (p && typeof p === 'object') return p;
    const b = (r && r.content || []).find(x => x && x.type === 'text');
    if (b) { try { return JSON.parse(b.text); } catch (e) { return b.text; } }
    return p;
  };
  const call = async (tool, input) => {
    const m = await mcp();
    if (!m) throw { code: 'no_mcp' };
    return m.callTool(SERVER, tool, input, { cache: false });
  };
  const b64ToBytes = s => { const bin = atob(s.replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const bytesToB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const findB64 = r => {
    for (const c of (r && r.content) || []) {
      if (c.type === 'resource' && c.resource) { if (c.resource.blob) return c.resource.blob; if (typeof c.resource.text === 'string') return btoa(unescape(encodeURIComponent(c.resource.text))); }
      if (c.type === 'image' && c.data) return c.data;
      if (c.type === 'blob' && c.data) return c.data;
    }
    const p = payloadOf(r);
    if (p && typeof p === 'object') for (const k of ['content', 'base64Content', 'data', 'blob']) if (typeof p[k] === 'string' && p[k].length > 8) return p[k];
    for (const c of (r && r.content) || []) if (c.type === 'text' && /^[A-Za-z0-9+/=\s]{12,}$/.test(c.text)) return c.text;
    return null;
  };
  const download = async id => { const b = findB64(await call('download_file_content', { fileId: id })); if (!b) throw { code: 'sin_contenido' }; return b64ToBytes(b); };

  const ensureFolder = async () => {
    if (folderId) return folderId;
    const p = payloadOf(await call('search_files', { query: `title = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`, excludeContentSnippets: true, pageSize: 5 }));
    const f = p && p.files && p.files[0];
    if (f) folderId = f.id;
    else folderId = payloadOf(await call('create_file', { title: FOLDER_NAME, contentMimeType: 'application/vnd.google-apps.folder' })).id;
    ls.set('folder', folderId); return folderId;
  };

  /* ---------- sincronizar ---------- */
  let syncing = false, lastErr = null;
  const sync = async () => {
    if (syncing) return; syncing = true;
    try {
      const fid = await ensureFolder();
      const p = payloadOf(await call('search_files', { query: `parentId = '${fid}' and title contains 'msg ' and trashed = false`, excludeContentSnippets: true, orderBy: 'modifiedTime desc', pageSize: 60 }));
      const files = (p && p.files) || [];
      let changed = false;
      for (const f of files) {
        if (msgs[f.id]) continue;
        try {
          const m = JSON.parse(new TextDecoder().decode(await download(f.id)));
          if (m && typeof m === 'object') { m.id = f.id; m.t = +m.t || Date.parse(f.createdTime) || Date.now(); msgs[f.id] = m; changed = true; }
        } catch (e) { /* mensaje ilegible: se ignora */ }
      }
      if (changed) { ls.set('msgs', msgs); render(); }
      lastErr = null; setStatus('');
    } catch (e) {
      lastErr = e; setStatus(errText(e));
      if (e && e.code === 'tool_error' && folderId === FOLDER_DEFAULT) { folderId = null; ls.set('folder', null); }
    } finally { syncing = false; badge(); }
  };
  const errText = e => {
    const c = e && e.code;
    if (c === 'no_claude') return 'Esta vista no est\u00e1 conectada a Claude. Abre la app desde claude.ai, en Artifacts, con tu cuenta.';
    if (c === 'no_mcp' || c === 'not_granted' || c === 'capability_disabled') return 'Esta vista no permite usar tus conectores. Abre la app desde claude.ai/artifact (Artifacts), con Google Drive conectado, y toca Reintentar.';
    if (c === 'needs_reauth') return 'Vuelve a conectar Google Drive en Claude (Configuraci\u00f3n, Conectores).';
    if (c === 'server_not_connected') return 'Conecta Google Drive en Claude (Configuraci\u00f3n, Conectores) para usar el buz\u00f3n.';
    if (c === 'not_in_manifest' || c === 'approval_required' || c === 'consent_required') return 'Falta tu permiso para usar Google Drive. Toca "Reintentar" y acepta.';
    if (c === 'server_unavailable' || c === 'upstream_error') return 'Google Drive no respondi\u00f3. Reintentando\u2026';
    const msg = String((e && e.message) || '');
    if (/quota/i.test(msg)) return 'Tu Google Drive est\u00e1 lleno. Libera espacio para enviar.';
    return 'No se pudo conectar con el buz\u00f3n.';
  };

  /* ---------- enviar ---------- */
  const sendMsg = async (para, texto, files) => {
    const fid = await ensureFolder();
    const m = await mcp(); let fileArgs = false;
    try { fileArgs = !!(await m.listTools()).fileArgs; } catch (e) {}
    const archivos = [];
    for (const f of files) {
      setStatus('Subiendo ' + f.name + '\u2026');
      const type = f.type || 'application/octet-stream';
      let content;
      if (fileArgs) content = { $file: { data: f, name: f.name.includes('.') ? f.name : f.name + '.bin', type } };
      else if (f.size <= MAX_INLINE) content = bytesToB64(await f.arrayBuffer());
      else throw { code: 'grande', message: f.name };
      const r = payloadOf(await call('create_file', { title: f.name, parentId: fid, base64Content: content, contentMimeType: type, disableConversionToGoogleType: true }));
      archivos.push({ id: r.id, nombre: f.name, tipo: type, tam: f.size });
    }
    const t = Date.now();
    const msg = { v: 1, de: APP, para, texto, archivos, t };
    const iso = new Date(t).toISOString().replace(/[:.]/g, '-');
    const r = payloadOf(await call('create_file', { title: `msg ${iso} ${APP} a ${para}.json`, parentId: fid, textContent: JSON.stringify(msg), contentMimeType: 'application/json', disableConversionToGoogleType: true }));
    msg.id = r.id; msgs[r.id] = msg; ls.set('msgs', msgs); render();
  };

  /* ---------- interfaz (en Shadow DOM para no tocar el estilo de la app) ---------- */
  const host = document.createElement('div');
  host.id = 'buzon-apps';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
:host{all:initial}
*{box-sizing:border-box;font-family:Lora,Georgia,serif}
.fab{position:${POS};right:${RIGHT}px;${TOP ? 'top:' + TOP + 'px;' : 'bottom:calc(' + BOTTOM + 'px + env(safe-area-inset-bottom));'}z-index:2147483000;width:54px;height:54px;border-radius:50%;border:1.5px solid #D4B67A;background:radial-gradient(circle at 50% 35%,#2B6F93,#123A52);color:#FFF1C9;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.45)}
.fab svg{width:26px;height:26px}
.fab .n{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#e5484d;color:#fff;font:700 12px/22px system-ui,sans-serif;text-align:center}
.fab .n[hidden],.fab[hidden]{display:none}
.fab:focus-visible,button:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #F0CD82;outline-offset:2px}
.pan{position:${POS};inset:0;z-index:2147483001;background:linear-gradient(180deg,#143650,#0F2A3D 45%);color:#EEF4F7;display:flex;flex-direction:column;max-width:560px;margin:0 auto}
.pan[hidden]{display:none}
.hd{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid #2B4D63}
.hd h2{flex:1;margin:0;font:600 21px/1.15 'Cinzel',Georgia,serif;color:#FFF1C9;letter-spacing:.03em}
.hd small{display:block;font:italic 13px Lora,Georgia,serif;color:#9FB6C5;letter-spacing:0}
.x{width:44px;height:44px;border-radius:50%;border:1px solid #4F6F84;background:none;color:#EADCB8;font-size:24px;cursor:pointer}
.tabs{display:flex;gap:8px;padding:10px 14px 4px}
.tabs button{flex:1;min-height:44px;border-radius:22px;border:1px solid #4F6F84;background:none;color:#EADCB8;font-size:15px;cursor:pointer}
.tabs button[aria-pressed=true]{background:#D4B67A;border-color:#D4B67A;color:#0A1F2D;font-weight:600}
.st{min-height:20px;margin:4px 14px 0;font:italic 13px Lora,Georgia,serif;color:#F0CD82}
.st button{margin-left:6px;border:0;background:none;color:#FFF1C9;text-decoration:underline;font:inherit;cursor:pointer}
.bd{flex:1;overflow-y:auto;padding:8px 14px 24px;overscroll-behavior:contain}
.empty{margin:40px 10px;text-align:center;color:#9FB6C5;font-style:italic}
.m{background:#17384F;border:1px solid #2E5570;border-radius:16px;padding:10px 12px;margin:0 0 10px}
.m.mine{background:#1E4A66;border-color:#3A6A88}
.m.new{box-shadow:inset 3px 0 0 #F0CD82}
.mh{display:flex;justify-content:space-between;gap:8px;font:13px system-ui,sans-serif;color:#9FB6C5;margin-bottom:4px}
.mh b{color:#FFF1C9;font-weight:600}
.mt{white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px;line-height:1.45;margin:0}
.at{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.a{display:flex;align-items:center;gap:10px;padding:6px 8px;border:1px solid #3A6A88;border-radius:12px;background:#0F2A3D}
.a img{width:64px;height:64px;object-fit:cover;border-radius:8px;flex:none;background:#0B2233}
.a .ic{width:40px;height:40px;flex:none;border-radius:8px;display:grid;place-items:center;background:#0B2233;color:#D4B67A;font:700 11px system-ui,sans-serif}
.a .nm{flex:1;min-width:0;font-size:14px;overflow-wrap:anywhere}
.a .nm small{display:block;color:#9FB6C5;font-size:12px}
.a a{flex:none;color:#F0CD82;font:600 13px system-ui,sans-serif;text-decoration:none;border:1px solid #D4B67A;border-radius:16px;padding:6px 10px}
.f{display:flex;flex-direction:column;gap:12px}
.f label{font:13px system-ui,sans-serif;letter-spacing:.04em;color:#9FB6C5}
.f select,.f textarea{width:100%;margin-top:4px;background:#0B2233;color:#EEF4F7;border:1px solid #4F6F84;border-radius:14px;font:16px Lora,Georgia,serif;padding:12px}
.f select{min-height:48px}
.f textarea{min-height:120px;resize:vertical}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:6px 6px 6px 12px;border-radius:16px;background:#17384F;border:1px solid #3A6A88;font-size:14px}
.chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip button{width:28px;height:28px;border-radius:50%;border:0;background:#0B2233;color:#EADCB8;cursor:pointer}
.row{display:flex;gap:10px;flex-wrap:wrap}
.btn{flex:1;min-height:52px;border-radius:26px;font:600 16px system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn svg{width:20px;height:20px}
.att{background:none;border:1px solid #D4B67A;color:#FFF1C9}
.go{background:#D4B67A;border:0;color:#0A1F2D}
.go:disabled{opacity:.55;cursor:default}
.note{font:italic 13px Lora,Georgia,serif;color:#9FB6C5;margin:0}
input[type=file]{display:none}
</style>
<button class="fab" type="button" aria-label="Buz\u00f3n de mis apps"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span class="n" hidden></span></button>
<section class="pan" role="dialog" aria-modal="true" aria-labelledby="bzT" hidden>
 <div class="hd"><h2 id="bzT">Buz\u00f3n de mis apps<small></small></h2><button class="x" type="button" aria-label="Cerrar">\u00d7</button></div>
 <div class="tabs" role="group" aria-label="Vista"><button type="button" data-v="in" aria-pressed="true">Recibidos</button><button type="button" data-v="out" aria-pressed="false">Enviar a otra app</button></div>
 <p class="st" role="status" aria-live="polite"></p>
 <div class="bd" data-p="in"></div>
 <div class="bd" data-p="out" hidden>
  <form class="f" novalidate>
   <label>Para<select name="para"></select></label>
   <label>Mensaje<textarea name="texto" placeholder="Escribe el mensaje para la otra app"></textarea></label>
   <div class="chips" aria-live="polite"></div>
   <input type="file" multiple>
   <div class="row">
    <button class="btn att" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M21 11.5 12.5 20a5 5 0 0 1-7-7L14 4.5a3.3 3.3 0 0 1 4.7 4.7L10.2 17.7a1.7 1.7 0 0 1-2.4-2.4L15.5 7.6"/></svg>Adjuntar archivo</button>
    <button class="btn go" type="submit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>Enviar a otra app</button>
   </div>
   <p class="note">Todo se guarda en tu Google Drive, en la carpeta "Buz\u00f3n de mis apps". No se pierde al cerrar la app.</p>
  </form>
 </div>
</section>`;
  const $ = s => root.querySelector(s);
  const fab = $('.fab'), pan = $('.pan'), st = $('.st'), list = $('[data-p=in]'), out = $('[data-p=out]');
  const form = $('form'), sel = form.elements.para, txt = form.elements.texto, fileIn = $('input[type=file]'), chips = $('.chips'), goBtn = $('.go');
  $('.hd small').textContent = 'Est\u00e1s en ' + APP;
  sel.innerHTML = '';
  [...APPS.filter(a => a !== APP), 'Todas'].forEach(a => { const o = document.createElement('option'); o.value = a; o.textContent = a === 'Todas' ? 'Todas las apps' : a; sel.appendChild(o); });

  let pending = [];
  const setStatus = (t, retry) => {
    st.textContent = t || '';
    if (t && retry !== false && lastErr) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Reintentar'; b.onclick = () => { if (lastErr && (lastErr.code === 'no_mcp' || lastErr.code === 'no_claude')) { mcpP = null; mcp().then(m => { if (m) { lastErr = null; sync(); } else setStatus(errText(lastErr)); }); } else sync(); }; st.appendChild(b); }
  };
  const mine = m => m.de === APP;
  const forMe = m => m.para === APP || m.para === 'Todas' || mine(m);
  const sorted = () => Object.values(msgs).filter(forMe).sort((a, b) => b.t - a.t);
  const unread = () => Object.values(msgs).filter(m => !mine(m) && (m.para === APP || m.para === 'Todas') && m.t > lastSeen).length;
  let tabBadge = () => {};
  const badge = () => { tabBadge(); const n = unread(), el = $('.n'); el.hidden = !n; el.textContent = n > 99 ? '99+' : String(n); fab.setAttribute('aria-label', n ? `Buz\u00f3n de mis apps, ${n} nuevos` : 'Buz\u00f3n de mis apps'); };
  const fmt = t => new Date(t).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const thumbs = {};
  const loadThumb = async (a, img) => {
    if (thumbs[a.id]) { img.src = thumbs[a.id]; return; }
    try { const u = await download(a.id); thumbs[a.id] = URL.createObjectURL(new Blob([u], { type: a.tipo })); img.src = thumbs[a.id]; } catch (e) { img.alt = 'Vista previa no disponible'; }
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function render() {
    badge();
    if (pan.hidden) return;
    const all = sorted(); list.textContent = '';
    if (!all.length) { list.appendChild(el('p', 'empty', 'Todav\u00eda no hay mensajes. Toca "Enviar a otra app" para mandar el primero.')); return; }
    for (const m of all) {
      const c = el('article', 'm' + (mine(m) ? ' mine' : '') + (!mine(m) && m.t > lastSeen ? ' new' : ''));
      const h = el('div', 'mh'); const who = el('span');
      const b = el('b', null, mine(m) ? 'T\u00fa' : String(m.de || '?')); who.appendChild(b);
      who.appendChild(document.createTextNode(' \u2192 ' + (m.para === 'Todas' ? 'Todas' : String(m.para || '?'))));
      h.appendChild(who); h.appendChild(el('time', null, fmt(m.t))); c.appendChild(h);
      if (m.texto) c.appendChild(el('p', 'mt', String(m.texto)));
      const at = Array.isArray(m.archivos) ? m.archivos : [];
      if (at.length) {
        const w = el('div', 'at');
        for (const a of at) {
          const r = el('div', 'a'); const tipo = String(a.tipo || '');
          if (/^image\//.test(tipo) && (+a.tam || 0) < 6e6) { const i = document.createElement('img'); i.alt = String(a.nombre || 'imagen'); i.loading = 'lazy'; r.appendChild(i); loadThumb(a, i); }
          else r.appendChild(el('span', 'ic', (String(a.nombre || '').split('.').pop() || 'archivo').slice(0, 4).toUpperCase()));
          const nm = el('span', 'nm', String(a.nombre || 'archivo')); nm.appendChild(el('small', null, a.tam ? size(+a.tam) : '')); r.appendChild(nm);
          if (/^[\w-]+$/.test(String(a.id || ''))) { const l = document.createElement('a'); l.href = 'https://drive.google.com/file/d/' + a.id + '/view'; l.target = '_blank'; l.rel = 'noopener'; l.textContent = 'Abrir'; r.appendChild(l); }
          w.appendChild(r);
        }
        c.appendChild(w);
      }
      list.appendChild(c);
    }
  }
  const markSeen = () => { const top = Math.max(0, ...Object.values(msgs).filter(m => !mine(m)).map(m => m.t)); if (top > lastSeen) { lastSeen = top; ls.set('seen:' + APP, lastSeen); } badge(); };
  const view = v => { root.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); list.hidden = v !== 'in'; out.hidden = v !== 'out'; if (v === 'in') { render(); markSeen(); } };
  const renderChips = () => { chips.textContent = ''; pending.forEach((f, i) => { const c = el('span', 'chip'); c.appendChild(el('span', null, f.name + ' \u00b7 ' + size(f.size))); const x = el('button', null, '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Quitar ' + f.name); x.onclick = () => { pending.splice(i, 1); renderChips(); }; c.appendChild(x); chips.appendChild(c); }); };

  fab.addEventListener('click', () => { const isl = HOST && document.querySelector('.island'); $('.hd').style.paddingTop = isl && getComputedStyle(isl).display !== 'none' ? '58px' : ''; pan.hidden = false; view('in'); sync(); $('.x').focus(); });
  $('.x').addEventListener('click', () => { markSeen(); pan.hidden = true; fab.focus(); });
  pan.addEventListener('keydown', e => { if (e.key === 'Escape') $('.x').click(); });
  root.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => view(b.dataset.v)));
  $('.att').addEventListener('click', () => fileIn.click());
  fileIn.addEventListener('change', () => { for (const f of fileIn.files) { if (f.size > 16 * 1048576) { setStatus(f.name + ' pesa m\u00e1s de 16 MB; no se puede adjuntar.', false); continue; } pending.push(f); } fileIn.value = ''; renderChips(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const texto = txt.value.trim();
    if (!texto && !pending.length) { setStatus('Escribe un mensaje o adjunta un archivo.', false); txt.focus(); return; }
    goBtn.disabled = true; setStatus('Enviando\u2026', false);
    try {
      await sendMsg(sel.value, texto, pending.slice());
      pending = []; renderChips(); txt.value = '';
      setStatus('Enviado a ' + (sel.value === 'Todas' ? 'todas las apps' : sel.value) + '.', false);
      view('in');
    } catch (err) {
      setStatus(err && err.code === 'grande' ? `"${err.message}" es muy pesado para enviarlo desde aqu\u00ed (m\u00e1ximo 700 KB en este navegador).` : errText(err) + ' Tu mensaje sigue escrito; vuelve a tocar Enviar.', false);
    } finally { goBtn.disabled = false; }
  });

  const start = () => {
    (HOST && document.querySelector(HOST) || document.body).appendChild(host); fab.hidden = true;
    const WAIT = me && me.dataset.wait;
    const FRAME = me && me.dataset.waitFrame;
    const waitDoc = () => { if (!FRAME) return document; try { const f = document.querySelector(FRAME); return f && f.contentDocument; } catch (e) { return null; } };

    /* data-tab: el sobre va en un bot\u00f3n de la barra de la app (dentro del iframe) en vez de flotar */
    const TAB = me && me.dataset.tab;
    const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
    const hookTab = (conDrive) => {
      const d = waitDoc(); const b = d && d.querySelector(TAB);
      if (!b) return false;
      if (!b.dataset.sobre) { b.dataset.sobre = '1'; const sv = b.querySelector('svg'); if (sv) sv.outerHTML = ICON; }
      if (conDrive && !b.dataset.buzon) {
        b.dataset.buzon = '1';
        b.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); fab.click(); }, true);
        const n = d.createElement('span'); n.className = 'bzN';
        n.style.cssText = 'position:absolute;top:2px;left:calc(50% + 6px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e5484d;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;display:none';
        if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
        b.appendChild(n);
        tabBadge = () => { const k = unread(); n.style.display = k ? 'block' : 'none'; n.textContent = k > 99 ? '99+' : String(k); };
        tabBadge();
      }
      return true;
    };
    const showFab = () => { const d = waitDoc(); if (WAIT && d && (d.querySelector(WAIT) || (FRAME && !d.querySelector('body *')))) { setTimeout(showFab, 800); return; } if (TAB) { if (!hookTab(true)) setTimeout(showFab, 800); return; } fab.hidden = false; badge(); };
    const iconLoop = () => { if (TAB && !hookTab(false)) setTimeout(iconLoop, 800); }; iconLoop();
    if (FRAME) { const f = document.querySelector(FRAME); if (f) f.addEventListener('load', () => { fab.hidden = true; iconLoop(); mcp().then(m => { if (m) showFab(); }); }); }
    /* Solo lo ve quien tiene Google Drive disponible en Claude (el due\u00f1o); los pacientes no ven el sobre. */
    mcp().then(async m => {
      if (!m) return;
      showFab();
      try {
        const lt = await m.listTools();
        const sv = (lt.servers || []).find(x => x.server === SERVER);
        if (!sv) { lastErr = { code: 'server_not_connected' }; setStatus(errText(lastErr)); }
      } catch (e) {}
      setTimeout(sync, 1200); setInterval(() => { if (!document.hidden) sync(); }, POLL);
    });
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
