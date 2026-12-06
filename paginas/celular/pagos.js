/* Pagos \u2014 secci\u00f3n "Pagar" con espacios simulados (Bre-B, pasarela y comprobante).
   Se configura con atributos del <script>:
   data-app, data-host, data-wait, data-wait-frame, data-top | data-bottom, data-right,
   data-bg, data-card, data-accent, data-ink, data-on-accent,
   data-llave, data-titular, data-link  (cuando existan los datos reales). */
(() => {
  'use strict';
  const me = document.currentScript || document.querySelector('script[src*="pagos.js"]');
  const d = (me && me.dataset) || {};
  const APP = d.app || document.title || 'App';
  const HOST = d.host, POS = HOST ? 'absolute' : 'fixed';
  const RIGHT = d.right || '12';
  const PLACE = d.top ? `top:${d.top}px;` : `bottom:calc(${d.bottom || '164'}px + env(safe-area-inset-bottom));`;
  const C = { bg: d.bg || '#0F2A3D', card: d.card || '#17384F', accent: d.accent || '#D4B67A', ink: d.ink || '#EEF4F7', on: d.onAccent || '#0A1F2D' };
  const LLAVE = d.llave || '', TITULAR = d.titular || '', LINK = /^https:\/\//.test(d.link || '') ? d.link : '';

  const host = document.createElement('div');
  host.id = 'pagos-app';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
:host{all:initial}
*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.fab{position:${POS};right:${RIGHT}px;${PLACE}z-index:2147482999;width:54px;height:54px;border-radius:50%;border:1.5px solid ${C.accent};background:${C.bg};color:${C.accent};display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.45)}
.fab[hidden],.pan[hidden]{display:none}
.fab svg{width:26px;height:26px}
.fab:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid ${C.accent};outline-offset:2px}
.pan{position:${POS};inset:0;z-index:2147483002;background:${C.bg};color:${C.ink};display:flex;flex-direction:column;max-width:560px;margin:0 auto}
.hd{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid rgba(255,255,255,.14)}
.hd h2{flex:1;margin:0;font-size:22px;font-weight:800;color:${C.accent}}
.hd small{display:block;font-size:13px;font-weight:500;color:${C.ink};opacity:.75}
.x{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:none;color:${C.ink};font-size:24px;cursor:pointer}
.bd{flex:1;overflow-y:auto;padding:14px 14px 28px;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px}
.demo{margin:0;padding:10px 12px;border-radius:12px;border:1px dashed ${C.accent};font-size:14px;line-height:1.4}
.fld{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;opacity:.95}
.fld input{min-height:50px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:${C.ink};font-size:18px;padding:0 14px}
.fld input::placeholder{color:${C.ink};opacity:.45}
.card{background:${C.card};border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;border:1px solid rgba(255,255,255,.1)}
.ct{display:flex;align-items:center;gap:10px}
.ct .ic{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.08);color:${C.accent}}
.ct .ic svg{width:22px;height:22px}
.ct b{display:block;font-size:17px}
.ct span{display:block;font-size:13px;opacity:.75}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;font-size:15px}
dt{opacity:.7}
dd{margin:0;font-weight:700;overflow-wrap:anywhere}
.ph{display:inline-block;min-width:120px;padding:2px 10px;border-radius:8px;background:rgba(255,255,255,.08);border:1px dashed rgba(255,255,255,.35);font-weight:600;opacity:.8}
.btn{min-height:50px;border-radius:25px;font-size:16px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;text-decoration:none}
.btn svg{width:20px;height:20px}
.pri{background:${C.accent};border:0;color:${C.on}}
.sec{background:none;border:1px solid ${C.accent};color:${C.ink}}
.btn:disabled,.btn[aria-disabled=true]{opacity:.5;cursor:default}
.ok{margin:0;font-size:14px;color:${C.accent};min-height:1em}
input[type=file]{display:none}
</style>
<button class="fab" type="button" aria-label="Pagar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/></svg></button>
<section class="pan" role="dialog" aria-modal="true" aria-labelledby="pgT" hidden>
 <div class="hd"><h2 id="pgT">Pagar<small></small></h2><button class="x" type="button" aria-label="Cerrar">\u00d7</button></div>
 <div class="bd">
  <p class="demo">Medios de pago de ejemplo: todav\u00eda no se cobra nada. Los datos reales se agregan pronto.</p>
  <label class="fld">Valor a pagar (COP)<input type="text" inputmode="numeric" autocomplete="off" placeholder="$ 0" data-k="valor"></label>
  <label class="fld">Concepto<input type="text" autocomplete="off" placeholder="Ej.: cuota, consulta, factura" data-k="concepto"></label>

  <div class="card">
   <div class="ct"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg></span><span><b>Bre-B con llave</b><span>Pago inmediato desde la app de tu banco o billetera</span></span></div>
   <dl><dt>Llave</dt><dd data-f="llave"></dd><dt>Titular</dt><dd data-f="titular"></dd></dl>
   <button class="btn pri" type="button" data-a="copiar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>Copiar llave</button>
  </div>

  <div class="card">
   <div class="ct"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/></svg></span><span><b>Tarjeta, PSE o Nequi</b><span>Pasarela de pagos segura</span></span></div>
   <a class="btn sec" data-a="link" role="button" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg><span></span></a>
  </div>

  <div class="card">
   <div class="ct"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13l2 2 4-4"/></svg></span><span><b>Comprobante</b><span>Despu\u00e9s de pagar, env\u00eda la captura del pago</span></span></div>
   <input type="file" accept="image/*,application/pdf">
   <button class="btn sec" type="button" data-a="comp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M21 11.5 12.5 20a5 5 0 0 1-7-7L14 4.5a3.3 3.3 0 0 1 4.7 4.7L10.2 17.7a1.7 1.7 0 0 1-2.4-2.4L15.5 7.6"/></svg>Enviar comprobante</button>
   <p class="ok" role="status" aria-live="polite"></p>
  </div>
 </div>
</section>`;
  const $ = s => root.querySelector(s);
  const fab = $('.fab'), pan = $('.pan'), ok = $('.ok'), file = $('input[type=file]');
  $('.hd small').textContent = APP;
  const fill = (k, v) => { const el = $(`[data-f=${k}]`); el.textContent = ''; if (v) el.textContent = v; else { const s = document.createElement('span'); s.className = 'ph'; s.textContent = 'Por definir'; el.appendChild(s); } };
  fill('llave', LLAVE); fill('titular', TITULAR);
  const copy = $('[data-a=copiar]'); copy.disabled = !LLAVE;
  const link = $('[data-a=link]');
  if (LINK) { link.href = LINK; link.querySelector('span').textContent = 'Ir a pagar'; }
  else { link.removeAttribute('href'); link.setAttribute('aria-disabled', 'true'); link.querySelector('span').textContent = 'Pr\u00f3ximamente'; }

  const valor = $('[data-k=valor]');
  valor.addEventListener('input', () => { const n = valor.value.replace(/\D/g, '').slice(0, 12); valor.value = n ? '$ ' + Number(n).toLocaleString('es-CO') : ''; });
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(LLAVE); ok.textContent = 'Llave copiada. P\u00e9gala en la app de tu banco.'; } catch (e) { ok.textContent = 'No se pudo copiar. La llave es: ' + LLAVE; } });
  link.addEventListener('click', e => { if (!LINK) e.preventDefault(); });
  $('[data-a=comp]').addEventListener('click', () => file.click());
  file.addEventListener('change', () => { const f = file.files[0]; if (f) ok.textContent = 'Comprobante "' + f.name + '" listo (simulaci\u00f3n: todav\u00eda no se env\u00eda).'; file.value = ''; });
  const open = () => { const isl = HOST && document.querySelector('.island'); $('.hd').style.paddingTop = isl && getComputedStyle(isl).display !== 'none' ? '58px' : ''; pan.hidden = false; $('.x').focus(); };
  const close = () => { pan.hidden = true; fab.focus(); };
  fab.addEventListener('click', open);
  $('.x').addEventListener('click', close);
  pan.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.abrirPagos = open;

  const WAIT = d.wait, FRAME = d.waitFrame;
  const waitDoc = () => { if (!FRAME) return document; try { const f = document.querySelector(FRAME); return f && f.contentDocument; } catch (e) { return null; } };

  /* data-tab: usa un bot\u00f3n de la barra de la app (dentro del iframe) como acceso a Pagos, en vez del bot\u00f3n flotante */
  const TAB = d.tab;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/></svg>';
  const hookTab = () => {
    const doc = waitDoc(); const b = doc && doc.querySelector(TAB);
    if (!b) return false;
    if (b.dataset.pagos) return true;
    b.dataset.pagos = '1';
    const sv = b.querySelector('svg'); if (sv) sv.outerHTML = ICON;
    const lb = b.querySelector('span:not([data-bdg])'); if (lb) lb.textContent = d.tabLabel || 'Pagos';
    b.removeAttribute('aria-current'); b.setAttribute('aria-label', 'Pagos');
    b.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); open(); }, true);
    return true;
  };
  const show = () => { const doc = waitDoc(); if (WAIT && doc && (doc.querySelector(WAIT) || (FRAME && !doc.querySelector('body *')))) { setTimeout(show, 800); return; } if (TAB) { if (!hookTab()) setTimeout(show, 800); return; } if (d.fab === 'no') return; fab.hidden = false; };
  const start = () => {
    (HOST && document.querySelector(HOST) || document.body).appendChild(host);
    fab.hidden = true; show();
    if (FRAME) { const f = document.querySelector(FRAME); if (f) f.addEventListener('load', () => { fab.hidden = true; pan.hidden = true; show(); }); }
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
