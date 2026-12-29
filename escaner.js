// Pasar los subrayados de un libro de papel a Repisa. Las fotos se leen en este dispositivo y no se guardan.
import { subraya, frases, une } from './pagina.js';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const igual = s => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const aqui = f => new URL('./vendor/tesseract/' + f, import.meta.url).href;

// ---------- lectura ----------
let ocr = null, aplanador = null, turno = 0; const esperan = new Map();
const arranca = () => ocr ||= import('./vendor/tesseract/tesseract.esm.min.js').then(async m => { const T = m.createWorker ? m : m.default;
  const w = await T.createWorker('spa', 1, { workerPath: aqui('worker.min.js'), corePath: aqui('tesseract-core-simd-lstm.wasm.js'), langPath: aqui('').replace(/\/$/, ''), workerBlobURL: false }); await w.setParameters({ tessedit_pageseg_mode: '6' }); return w; }).catch(e => { ocr = null; throw e; });
const aplanar = (g, w, h) => new Promise((si, no) => { if (!aplanador) { aplanador = new Worker(new URL('./lector.js', import.meta.url), { type: 'module' }); aplanador.onmessage = ({ data }) => { const f = esperan.get(data.n); esperan.delete(data.n); data.error ? f?.[1](Error(data.error)) : f?.[0](data); }; aplanador.onerror = () => { for (const f of esperan.values()) f[1](Error('lector')); esperan.clear(); aplanador = null; }; }
  const n = ++turno; esperan.set(n, [si, no]); aplanador.postMessage({ n, g: g.buffer, w, h }, [g.buffer]); });
const lienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function gris(i, lado) { const k = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.round(i.naturalWidth * k), h = Math.round(i.naturalHeight * k), c = lienzo(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let j = 0, q = 0; j < g.length; j++, q += 4) g[j] = (d[q] * 77 + d[q + 1] * 150 + d[q + 2] * 29) >> 8; c.width = 0; return { g, w, h }; }
// de tinta a imagen de papel, solo el trozo pedido
function trozo(t, w, x0, y0, x1, y1, f) { const a = x1 - x0, b = y1 - y0, c = lienzo(a, b), x = c.getContext('2d'), m = x.createImageData(a, b), d = m.data; for (let y = 0, q = 0; y < b; y++) for (let i = 0; i < a; i++, q += 4) { d[q] = d[q + 1] = d[q + 2] = 255 - Math.min(255, t[(y + y0) * w + i + x0] * f); d[q + 3] = 255; } x.putImageData(m, 0, 0); return c; }
export async function leePagina(archivo) {
  const u = URL.createObjectURL(archivo), i = new Image(); let r;
  try { i.src = u; await i.decode(); const max = Math.max(i.naturalWidth, i.naturalHeight); let e = gris(i, 2000); r = await aplanar(e.g, e.w, e.h);
    if (r.paso < 30 && max > 2100) { e = gris(i, Math.min(3200, 2000 * 38 / r.paso)); r = await aplanar(e.g, e.w, e.h); } } finally { URL.revokeObjectURL(u); i.src = ''; } // letra pequeña: con más detalle
  const { w, h, bloque: b, paso: p } = r, en = (l, y) => l[0] * y + l[1], x0 = b ? Math.max(0, Math.floor(Math.min(en(b.izq, 0), en(b.izq, h)) - p)) : 0, x1 = b ? Math.min(w, Math.ceil(Math.max(en(b.der, 0), en(b.der, h)) + p)) : w;
  const c = trozo(r.limpia, w, x0, 0, Math.max(x0 + 50, x1), h, 1.5), K = 1.5, g = lienzo(Math.round(c.width * K), Math.round(h * K)), x = g.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, g.width, g.height);
  const d = (await (await arranca()).recognize(g, {}, { blocks: true, text: false })).data, R = []; c.width = g.width = 0;
  for (const B of d.blocks || []) for (const P of B.paragraphs) for (const l of P.lines) { const s = l.baseline, m = (s.y1 - s.y0) / ((s.x1 - s.x0) || 1); R.push(l.words.map(q => ({ t: q.text, c: q.confidence, x0: Math.round(q.bbox.x0 / K + x0), x1: Math.round(q.bbox.x1 / K + x0), y0: q.bbox.y0 / K, y1: q.bbox.y1 / K, base: (s.y0 + m * ((q.bbox.x0 + q.bbox.x1) / 2 - s.x0)) / K }))); }
  let pag = ''; for (const k of [R.length - 1, 0]) if (!pag && R[k]?.length === 1 && /^\d{1,4}$/.test(R[k][0].t)) { pag = R[k][0].t; R.splice(k, 1); }
  const L = subraya(R, r.trazos, p), pal = L.flat(), buenas = pal.filter(q => q.c > 60).length;
  return { pag, palabras: pal, halladas: frases(L), legible: pal.length > 7 && buenas > pal.length * 0.6, recorte: ps => { const y0 = Math.max(0, Math.floor(Math.min(...ps.map(q => q.y0)) - p * 0.25)), y1 = Math.min(h, Math.ceil(Math.max(...ps.map(q => q.y1)) + p * 0.35)); return trozo(r.plana, w, x0, y0, Math.max(x0 + 50, x1), Math.max(y0 + 8, y1), 1.25); } };
}
const oraciones = ps => { const o = []; let a = []; for (const p of ps) { a.push(p); if (/[.!?…]["»”’)]*$/.test(p.t) && p.t.length > 2) { o.push(a); a = []; } } if (a.length) o.push(a); return o; };

// ---------- pantalla ----------
const aspa = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';
// libros: entre los que elegir si no viene ya uno. alGuardar(id, [{ texto, pag }]) devuelve una promesa.
export function abrirEscaner({ libro, libros, alGuardar, porque }) {
  const d = document.getElementById('escaner'); let hojas = [], leyendo = 0, viva = true, foto = 0;
  d.innerHTML = `<header><h2 id="escT" tabindex="-1">Escanear subrayados</h2><button id="escX" aria-label="Cerrar">${aspa}</button></header>
    <div class="escCuerpo">${libro ? `<p class="escLibro">${esc(libro.titulo)}</p>` : `<label class="escLibro">Libro<select id="escDe">${libros.map(l => `<option value="${esc(l.id)}">${esc(l.titulo)}</option>`).join('')}</select></label>`}
    <div class="escFotos"><button class="lleno" id="escHaz">Hacer una foto</button><button id="escElige">Elegir fotos</button><input type="file" id="escCam" accept="image/*" capture="environment" hidden><input type="file" id="escArch" accept="image/*" multiple hidden></div>
    <p class="ayuda" id="escAyuda">Fotografía las páginas que hayas subrayado, de una en una y con buena luz. Las fotos se leen aquí mismo: no se envían a ningún sitio ni se guardan.</p>
    <p id="escEstado" role="status"></p><div id="escHojas"></div></div>
    <footer hidden><p class="falta" id="escFalta" role="alert"></p><button id="escSal" hidden>Salir sin guardar</button><button class="lleno" id="escGuarda"></button></footer>`;
  const $ = i => d.querySelector('#' + i), quien = () => libro || libros.find(l => l.id === $('escDe').value), tarjetas = () => [...d.querySelectorAll('.escFrase')];
  const cuenta = () => { const n = tarjetas().length; d.querySelector('footer').hidden = !n; $('escGuarda').textContent = n === 1 ? 'Guardar 1 frase' : `Guardar ${n} frases`; $('escGuarda').disabled = leyendo > 0; $('escFalta').textContent = ''; $('escSal').hidden = true; $('escGuarda').hidden = false; };
  const estado = t => { $('escEstado').textContent = t; $('escEstado').classList.toggle('lee', leyendo > 0); };
  const crece = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  function tarjeta(hoja, ps, tras) { const a = document.createElement('article'), texto = une(ps), dudas = [...new Set(ps.filter(p => p.c < 68 && /\p{L}{2}/u.test(p.t)).map(p => p.t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')))].slice(0, 6), ya = quien()?.frases?.some(f => igual(f.texto) === igual(texto));
    a.className = 'escFrase'; a.innerHTML = `<label class="oculto">Frase</label><textarea maxlength="1200" rows="2" aria-label="Frase"></textarea><div class="escPie"><p class="ayuda"></p><button data-quita>Quitar</button></div>`; const c = hoja.r.recorte(ps); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Recorte de tu página'); a.prepend(c); a.querySelector('label').remove();
    const t = a.querySelector('textarea'); t.value = texto.slice(0, 1200); t.oninput = () => crece(t); a.querySelector('.ayuda').textContent = ya ? 'Esta frase ya la tienes guardada.' : dudas.length ? `Revisa: ${dudas.join(', ')}` : ''; a.ps = ps; tras.append(a); crece(t); return a; }
  function pinta(hoja) { const { r, el } = hoja, or = oraciones(r.palabras); el.innerHTML = `<div class="escCab"><h3>Foto ${hoja.n}</h3>${r.legible ? `<label>Página<input inputmode="numeric" maxlength="6" value="${esc(r.pag)}"></label>` : ''}</div><p class="ayuda escAviso"></p><div class="escFrases"></div>${r.legible ? `<details><summary>${r.halladas.length ? 'Elegir otra frase de esta página' : 'Elegir frases de esta página'}</summary><p class="escTexto">${or.map((o, i) => `<button aria-pressed="false" data-o="${i}">${esc(une(o))}</button>`).join(' ')}</p></details>` : ''}`;
    const aviso = el.querySelector('.escAviso'), sitio = el.querySelector('.escFrases'); if (!r.legible) { aviso.textContent = 'Esta foto no se lee bien. Repítela con más luz, sin mover el móvil y con la página lo más plana posible.'; return; }
    if (!r.halladas.length) { aviso.textContent = 'No he visto nada subrayado. Toca las frases que quieras guardar.'; el.querySelector('details').open = true; }
    for (const f of r.halladas) tarjeta(hoja, f, sitio);
    el.querySelector('details').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); if (si) { b.tarjeta = tarjeta(hoja, or[b.dataset.o], sitio); b.tarjeta.boton = b; } else b.tarjeta?.remove(); cuenta(); }; }
  async function lee(archivos) { const fs = [...archivos].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|avif)$/i.test(f.name)); if (!fs.length) return archivos.length ? estado('Elige fotos, por favor. Ese archivo no es una imagen.') : 0;
    $('escAyuda').hidden = true; const mias = fs.map(f => { const el = document.createElement('section'); el.className = 'escHoja'; $('escHojas').append(el); const h = { f, el, n: ++foto }; hojas.push(h); return h; }); leyendo += fs.length; cuenta();
    for (const h of mias) { if (!viva) return; estado(ocr ? `Leyendo la foto ${h.n}` : `Leyendo la foto ${h.n}. La primera vez tarda un poco más.`);
      try { h.r = await leePagina(h.f); if (!viva) return; pinta(h); } catch (e) { console.warn(e); if (!viva) return; h.el.innerHTML = `<div class="escCab"><h3>Foto ${h.n}</h3></div><p class="ayuda">${navigator.onLine === false && !(await ocr?.catch(() => 0)) ? 'Para leer la primera foto hace falta conexión. Después funciona sin ella.' : 'No se ha podido leer esta foto. Prueba con otra.'}</p>`; } h.f = null; leyendo--; cuenta(); }
    if (!leyendo) { const n = tarjetas().length; estado(n ? `${n === 1 ? 'Una frase lista' : n + ' frases listas'}. Compáralas con tu página y corrige lo que haga falta.` : ''); } }
  const cierra = () => { viva = false; hojas = []; d.close(); };
  const sal = () => { if (!tarjetas().length || !$('escSal').hidden) return cierra(); $('escFalta').textContent = 'Aún no has guardado estas frases.'; $('escSal').hidden = false; $('escSal').focus(); };
  d.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'escX') sal(); if (b.id === 'escSal') cierra(); if (b.id === 'escHaz') $('escCam').click(); if (b.id === 'escElige') $('escArch').click();
    if ('quita' in b.dataset) { const a = b.closest('.escFrase'), s = a.nextElementSibling || a.previousElementSibling; a.boton?.setAttribute('aria-pressed', 'false'); a.remove(); cuenta(); (s?.querySelector('textarea') || $('escHaz')).focus({ preventScroll: true }); }
    if (b.id === 'escGuarda') { const l = quien(), v = new Set((l.frases || []).map(f => igual(f.texto))), o = []; for (const h of hojas) { const pag = h.el.querySelector('.escCab input')?.value.trim() || ''; for (const t of h.el.querySelectorAll('.escFrase textarea')) { const texto = t.value.trim(), k = igual(texto); if (k && !v.has(k)) { v.add(k); o.push({ texto, pag }); } } }
      if (!o.length) { $('escFalta').textContent = 'Esas frases ya las tenías guardadas.'; return; } b.disabled = true; try { await alGuardar(l.id, o); cierra(); } catch (x) { $('escFalta').textContent = porque(x); b.disabled = false; } } };
  for (const i of ['escCam', 'escArch']) $(i).onchange = e => { const f = [...e.target.files]; e.target.value = ''; lee(f); };
  d.onkeydown = e => { if (e.key === 'Escape') e.stopPropagation(); }; d.oncancel = e => { e.preventDefault(); sal(); }; d.ondragover = e => e.preventDefault(); d.ondrop = e => { e.preventDefault(); lee(e.dataTransfer.files); };
  d.onclose = () => { viva = false; d.replaceChildren(); }; d.showModal(); $('escT').focus({ preventScroll: true }); if (!matchMedia('(pointer:coarse)').matches) { $('escHaz').hidden = true; $('escElige').classList.add('lleno'); } arranca().catch(() => { }); // se va preparando mientras se hace la foto
}
