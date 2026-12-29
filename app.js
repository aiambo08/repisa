import { MUESTRA, RETIRADOS, ORDENES, hace, fecha } from './datos.js';
import { portada, recorta } from './portadas.js';
import { contraste, oscurece } from './colores.js';
import { crearAlmacen, limpio, local, porque, semilla, ESTADOS } from './almacen.js';
import { abrirEditor } from './editor.js';
import { abrirTraer, crearCola } from './traer.js';
import { crearNube } from './nube.js';

const $ = i => document.getElementById(i), raiz = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const liso = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const guarda = local;
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
// La biblioteca que se ve: la propia o, hasta añadir el primer libro, la de ejemplo.
let LIBROS = [], porId = {}, verEjemplos = false; const almacen = crearAlmacen(() => actualiza());
const deMuestra = Object.fromEntries(MUESTRA.map(l => [l.id, Object.assign(l, { ejemplo: true })]));
let propias = guarda.lee('frases', []); // frases escritas en los libros de ejemplo, en este navegador
for (const id of new Set([...propias.map(f => f.libro), ...Object.keys(guarda.lee('portadas', {}))])) if (!deMuestra[id] && Object.hasOwn(RETIRADOS, id)) MUESTRA.push(deMuestra[id] = Object.assign(RETIRADOS[id](), { ejemplo: true }));
for (const f of propias) deMuestra[f.libro]?.frases.push(f);
const haEmpezado = () => almacen.libros.size > 0 || !!almacen.ajustes.empezada;
const conEjemplos = () => !almacen.libros.size && (verEjemplos || !almacen.ajustes.empezada);
const vacia = () => !LIBROS.length;
let escena = null, orden = guarda.lee('orden', 'categoria'), abierto = null, pliego = 0, paginas = [], recuerdo = null, listaVista = false, pasando = false, balda = 0;
if (!ORDENES[orden]) orden = 'categoria';
let borraAviso = 0;
// acciones: { 'Deshacer': función }. Con botones el aviso dura más y no se va mientras se usa.
const avisa = (t, visible, acciones) => {
  $('aviso').textContent = t; if (!visible) return; const n = $('nota'), hay = !!acciones; n.replaceChildren(Object.assign(document.createElement('span'), { textContent: t }));
  for (const [k, f] of Object.entries(acciones || {})) n.append(Object.assign(document.createElement('button'), { textContent: k, onclick: () => { n.classList.remove('si'); n.inert = true; f(); } }));
  n.toggleAttribute('aria-hidden', !hay); if (!hay) n.setAttribute('aria-hidden', 'true'); n.inert = !hay; n.classList.toggle('con', hay); n.classList.add('si');
  const fin = () => { clearTimeout(borraAviso); borraAviso = setTimeout(() => { if (hay && n.matches(':hover,:focus-within')) return fin(); n.classList.remove('si'); n.inert = true; }, hay ? 9000 : 4500); }; fin(); };

// ---------- páginas del libro ----------
const enFicha = () => innerWidth < 700 || !escena || listaVista; // la ficha sustituye al libro 3D
const cuerpo = t => { const n = t.length; return n < 40 ? '13cqw' : n < 70 ? '10.4cqw' : n < 110 ? '9cqw' : n < 180 ? '7.2cqw' : '5.6cqw'; };
const num = n => String(n).replace('.', ',');
const miPag = l => Math.max(l.leyendo > 0.001 ? 1 : 0, Math.round(l.pags * l.leyendo));
const datos = (l, toca) => l.estado === 'leyendo'
  ? `<dt>Leyendo</dt><dd>${toca && !l.ejemplo ? `<button id="miPagina" aria-label="Vas por la página ${miPag(l)} de ${l.pags}. Cambiar">página ${miPag(l)} de ${l.pags}</button>` : `página ${miPag(l)} de ${l.pags}`}</dd><dt>Avance</dt><dd class="avance"><i style="transform:scaleX(${l.leyendo})"></i></dd>`
  : `${l.estado === 'quiero' ? '<dt>Estado</dt><dd>Quiero leer</dd>' : l.estado === 'abandonado' ? `<dt>Estado</dt><dd>${l.leyendo ? `Abandonado en la página ${Math.round(l.pags * l.leyendo)}` : 'Abandonado'}</dd>` : ''}${l.leido ? `<dt>Leído</dt><dd>${fecha(l.leido)}</dd>` : ''}${l.nota ? `<dt>Valoración</dt><dd>${num(l.nota)} de 5</dd>` : ''}<dt>Páginas</dt><dd>${l.pags}</dd>`;
const ficha = l => `<h2 id="tituloLibro">${esc(l.titulo)}</h2><p class="autor">${esc(l.autor)}</p><p class="apunte">${esc(l.apunte)}</p><dl class="datos">${datos(l)}</dl>`;
const pagFrase = f => `<p class="frase" style="--t:${cuerpo(f.texto)}">${esc(f.texto)}</p><div class="pie"><span>${f.pag ? 'Página ' + esc(f.pag) + ', guardada ' : 'Guardada '}${hace(f.guardada)}</span>${f.tema ? `<button class="tema" data-tema="${esc(f.tema)}">${esc(f.tema)}</button>` : ''}</div>`;
const formulario = () => { const b = guarda.lee('borrador.' + abierto, {}); return `<form id="nueva" novalidate><h3>Una frase que no quieras olvidar</h3>${fichaAbierta ? '' : '<button type="button" id="escaneaLibro">Escanear subrayados</button>'}<label class="larga">Frase<textarea id="nTexto" maxlength="600">${esc(b.texto || '')}</textarea></label><div class="dos"><label>Página<input id="nPag" inputmode="numeric" maxlength="6" value="${esc(b.pag || '')}"></label><label>Tema<input id="nTema" maxlength="30" value="${esc(b.tema || '')}"></label></div><p class="falta" id="falta" role="alert" hidden>Escribe la frase antes de guardarla.</p><button>Guardar frase</button></form>`; };
const arma = l => { const p = ['ficha', ...l.frases, 'form']; if (p.length % 2) p.splice(-1, 0, 'lamina'); return p; };
const pinta = (el, p) => {
  const l = porId[abierto], d = document.createElement('div');
  if (p === 'lamina') { d.className = 'lamina'; d.append(lienzoDe(l) ? copia(lienzoDe(l)) : portada(l, l.alto * 0.69, l.alto)); }
  else d.innerHTML = p === 'ficha' ? ficha(l) : p === 'form' ? formulario() : pagFrase(p);
  el.replaceChildren(d);
};
const pintaPliego = () => {
  pinta($('izq'), paginas[pliego * 2]); pinta($('der'), paginas[pliego * 2 + 1]);
  const n = paginas.length / 2; $('folio').textContent = `${pliego + 1} de ${n}`; $('antes').disabled = !pliego; $('despues').disabled = pliego >= n - 1;
};
const muestra = si => { for (const i of ['izq', 'der', 'mandos']) $(i).classList.toggle('si', si); };
const encaja = r => {
  if (!r) return; let pie = 0;
  for (const k of ['izq', 'der']) { const e = $(k).style, q = r[k]; e.left = q.x + 'px'; e.top = q.y + 'px'; e.width = q.w + 'px'; e.height = q.h + 'px'; pie = q.y + q.h; }
  $('mandos').style.top = Math.min(innerHeight - 52, pie + 22) + 'px';
};
const espera = ms => new Promise(r => setTimeout(r, ms));

function abrir(id, frase) {
  if (abierto === id && !fichaAbierta) return; if (sinFoto(porId[id])) return asegura(porId[id]).then(() => { if (porId[id]) abrir(id, frase); }); if (enFicha() || fichaAbierta) return abrirFicha(id, frase); const l = porId[id]; abierto = id; paginas = arma(l);
  pliego = frase ? Math.floor(paginas.indexOf(frase) / 2) : 0; if (pliego < 0) pliego = 0;
  raiz.style.setProperty('--libro', l.color); document.body.classList.add('leyendo');
  $('etiqueta').classList.remove('si'); $('resultados').hidden = true; muestra(false); $('lectura').hidden = false; pintaPliego();
  escena.abrir(id);
  avisa(`${l.titulo}, de ${l.autor}. ${l.frases.length} ${l.frases.length === 1 ? 'frase guardada' : 'frases guardadas'}.`);
}
function sinGuardar() { // avisa una vez antes de perder una nota a medio editar
  const s = [...document.querySelectorAll('.enSitio textarea,.enSitio input')].filter(x => x.value !== x.defaultValue), f = s[0]?.closest('.enSitio'); if (!f || f.dataset.avisado) return false;
  f.dataset.avisado = 1; f.oninput = () => { delete f.dataset.avisado; }; avisa('Tienes una nota sin guardar. Repite la acción para descartar los cambios.', true); return true;
}
function cerrar() { if (!abierto || sinGuardar()) return; fichaAbierta ? cerrarFicha() : escena.cerrar(); }
function alCerrar() {
  abierto = null; pasando = false; muestra(false); document.body.classList.remove('leyendo');
  setTimeout(() => { if (!abierto) { $('lectura').hidden = true; $('izq').replaceChildren(); $('der').replaceChildren(); } }, 170);
  $('sala').focus({ preventScroll: true });
}
async function pasar(d, destino = pliego + d) {
  if (pasando || !abierto || destino < 0 || destino >= paginas.length / 2) return; pasando = true; const quien = abierto;
  $('izq').classList.remove('si'); $('der').classList.remove('si');
  await Promise.all([escena.pasar(d), espera(150)]);
  if (abierto !== quien) return; pliego = destino; pintaPliego(); $('izq').classList.add('si'); $('der').classList.add('si'); pasando = false;
}

$('antes').onclick = () => pasar(-1); $('despues').onclick = () => pasar(1); $('cerrar').onclick = cerrar;
$('verFicha').onclick = () => { const id = abierto; cerrar(); $('lectura').hidden = true; $('izq').replaceChildren(); $('der').replaceChildren(); abrirFicha(id); };
for (const caja of [$('lectura'), $('detalle')]) {
caja.addEventListener('click', e => {
  if (e.target.closest('#escaneaLibro')) return escanea(porId[abierto]);
  const t = e.target.closest('[data-tema]');
  if (t) { cerrar(); $('q').value = t.dataset.tema; buscar(); }
});
caja.addEventListener('input', () => { if ($('nTexto')) $('falta').hidden = true, guarda.pon('borrador.' + abierto, { texto: $('nTexto').value, pag: $('nPag').value, tema: $('nTema').value }); });
caja.addEventListener('submit', async e => {
  e.preventDefault(); if (e.target.id !== 'nueva' || sinGuardar()) return; const texto = $('nTexto').value.trim(); if (!texto) { $('falta').textContent = 'Escribe la frase antes de guardarla.'; $('falta').hidden = false; return $('nTexto').focus(); }
  const l = porId[abierto], f = { id: 'f' + Date.now().toString(36), texto, pag: $('nPag').value.trim(), tema: $('nTema').value.trim(), guardada: hoy() }, boton = e.target.querySelector('button:not([type=button])'); boton.disabled = true; pendiente = true;
  try { await guardaFrases(l, [...l.frases, f]); } catch (x) { $('falta').textContent = porque(x); $('falta').hidden = false; return; } finally { boton.disabled = false; pendiente = false; }
  guarda.pon('borrador.' + l.id, {}); if (abierto !== l.id) return; avisa('Frase guardada.');
  if (fichaAbierta) { $('hueco').replaceChildren(); $('anadir').hidden = false; $('anadir').focus(); return conFlip(() => pintaNotas(f)); }
  paginas = arma(porId[l.id]); const n = Math.floor(paginas.findIndex(p => p.id === f.id) / 2);
  if (n === pliego) { muestra(false); await espera(170); pintaPliego(); muestra(true); } else pasar(n < pliego ? -1 : 1, n);
});
}
const hoy = () => { const h = new Date(); return [h.getFullYear(), h.getMonth() + 1, h.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
let pendiente = false; // mientras se guarda, lo que llega del almacén no toca la página abierta
async function guardaFrases(l, frases) {
  if (!l.ejemplo) return almacen.guardarLibro({ ...almacen.libros.get(l.id), frases });
  l.frases = frases; propias = MUESTRA.flatMap(m => m.frases.filter(f => f.id).map(f => ({ ...f, libro: m.id }))); if (!guarda.pon('frases', propias)) throw { code: 'quota_exceeded' }; actualiza();
}

// ---------- portadas ----------
// La ilustrada se dibuja sola; si la persona sube una foto de su edición, se usa en la lista, la ficha y el libro 3D.
const subidas = guarda.lee('portadas', {}), lienzos = {}, urls = new Map(); // subidas: solo en este navegador (ejemplos o sin cuenta)
const encoge = (i, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; };
const aLienzo = async src => { const i = new Image(); i.src = src; await i.decode(); return encoge(i, i.naturalWidth, i.naturalHeight, 1400); }; // la foto entera; el encuadre se aplica al dibujar
const copia = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };
const claveFoto = l => l.portadaId || (subidas[l.id] ? 'l:' + l.id : ''), rotas = new Set(), sinRed = new Set(); // sinRed: fotos que están en la nube y no se han podido bajar aún
const sinFoto = l => { const k = l && claveFoto(l); return !!k && !lienzos[k] && !rotas.has(k); };
// Con cientos de libros no caben todas las fotos en memoria: se quedan las últimas y el resto se relee al hacer falta.
const suelta = () => { const k = Object.keys(lienzos).filter(x => !x.startsWith('l:')); for (const x of k.slice(0, -24)) delete lienzos[x]; for (const x of [...recortes.keys()].slice(0, -10)) recortes.delete(x); };
async function asegura(l) {
  const k = claveFoto(l); if (!k || lienzos[k]) return; let u = '';
  try { if (k.startsWith('l:')) u = subidas[l.id]; else { const b = await almacen.foto(k); if (!b) throw 0; u = URL.createObjectURL(b); } lienzos[k] = await aLienzo(u); } catch (e) { rotas.add(k); if (e?.code === 'sin-red') sinRed.add(k); } finally { if (u.startsWith('blob:')) URL.revokeObjectURL(u); }
}
const originalDe = l => { const k = claveFoto(l); return (k && lienzos[k]) || null; }, recortes = new Map();
const claveRecorte = l => claveFoto(l) + '|' + JSON.stringify([l.encuadre, l.color]);
const lienzoDe = l => { const o = originalDe(l); if (!o) return null; const k = claveRecorte(l); if (recortes.get(k)?.o !== o) recortes.set(k, { o, c: recorta(o, l.encuadre, l.color) }); return recortes.get(k).c; };
const dibuja = (l, px = 640) => { const c = lienzoDe(l); if (c) { const d = document.createElement('canvas'); d.width = px; d.height = Math.round(px / 0.69); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); return d; } return portada(l, l.alto * 0.69, l.alto, px); };
// Sin encuadre propio, la lista enseña la foto guardada tal cual, sin redibujarla
const minis = []; let haciendoMinis = false;
async function pideMini(l, kf) {
  minis.push([l.id, l.portadaId, kf]); if (haciendoMinis) return; haciendoMinis = true; await null;
  await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let m; (m = minis.shift());) { const [id, foto, k] = m; if (!urls.has(k)) { const b = await almacen.foto(foto).catch(() => null); if (!b) continue; urls.set(k, URL.createObjectURL(b)); }
    const i = document.querySelector(`#lista [data-id="${id}"] img`); if (i) i.src = urls.get(k); if (abierto === id && fichaAbierta) $('dPortada').src = urls.get(k); } })); haciendoMinis = false;
}
const enBlanco = c => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="69" height="100"><rect width="69" height="100" fill="${c}"/></svg>`)}`; // mientras llega la foto
const urlPortada = l => { const kf = claveFoto(l) && 'f' + claveRecorte(l); if (kf && urls.has(kf)) return urls.get(kf); if (l.portadaId && !l.encuadre) { pideMini(l, kf); return enBlanco(l.color); } if (sinFoto(l)) return enBlanco(l.color); const f = lienzoDe(l), k = f ? kf : [l.titulo, l.autor, l.color, l.tinta, l.letra, l.motivo || l.id, l.estado === 'quiero'].join('|'); if (!urls.has(k)) urls.set(k, dibuja(l, LIBROS.length > 40 ? 300 : 480).toDataURL('image/jpeg', 0.88)); return urls.get(k); };
const puestas = new Map(); let cargando = false, repasar = false, entrando = true; // puestas: qué foto lleva ya cada libro
const hueco = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 160 }) : setTimeout(r, 30)); // con la estantería a la vista, de una en una y sin quitarle fotogramas
async function cargaFotos() { // al llegar cada foto se actualizan sus tres sitios
  if (entrando && !listaVista) return; if (cargando) { repasar = true; return; } cargando = true;
  do { repasar = false; const cola = LIBROS.filter(l => claveFoto(l) && !rotas.has(claveFoto(l)) && puestas.get(l.id) !== claveRecorte(l)).sort((a, b) => !!escena?.deCara(b.id) - !!escena?.deCara(a.id)); // primero las que están a la vista
    await Promise.all([1, 2, 3, 4].map(async () => { for (let l; (l = cola.shift());) { await asegura(l); const v = porId[l.id]; if (!v || !originalDe(v)) continue; puestas.set(v.id, claveRecorte(v)); refrescaPortada(v); suelta(); if (!listaVista && !fichaAbierta) await hueco(); } }));
  } while (repasar); cargando = false;
}
const quitaPuesta = l => { if (sinFoto(l) && puestas.delete(l.id)) queueMicrotask(cargaFotos); };
function refrescaPortada(l) { escena?.portada(l.id, dibuja(l, abierto === l.id ? 640 : escena.deCara(l.id) ? 512 : 256)); if (!listaVista && !fichaAbierta) return; const u = urlPortada(l), m = document.querySelector(`#lista [data-id="${l.id}"] img`); if (m) m.src = u; if (abierto === l.id && fichaAbierta) { $('dPortada').src = u; } }
const guardaLocal = (id, c) => { if (c) { subidas[id] = encoge(c, c.width, c.height, 900).toDataURL('image/jpeg', 0.82); lienzos['l:' + id] = c; } else { delete subidas[id]; delete lienzos['l:' + id]; } for (const m of [urls, recortes]) for (const k of [...m.keys()]) if (k.startsWith((m === urls ? 'fl:' : 'l:') + id + '|')) m.delete(k); return guarda.pon('portadas', subidas); };
// ---------- ficha del libro (desde la lista) ----------
const DIST = { mural: 'Mural', columna: 'Columna', una: 'Una a una' }, FOCO = { todo: 'Todo', frases: 'Frases', nota: 'Mi nota' };
const VIEJA = { vista: guarda.lee('vista', {}), orden: guarda.lee('ordenNotas', {}) }; // ajustes de la primera versión
const vista = { dist: 'mural', foco: 'todo' }; let fichaAbierta = false;
const buena = v => ({ dist: DIST[v?.dist] ? v.dist : 'mural', foco: FOCO[v?.foco] ? v.foco : 'todo' });
const general = () => buena(almacen.ajustes.vista || VIEJA.vista), suya = id => almacen.ajustes.vistas?.[id];
const distinta = () => { const g = general(); return g.dist !== vista.dist || g.foco !== vista.foco; };
const ajusta = c => almacen.guardarAjustes(c).catch(x => avisa(porque(x), true));
const guardaVista = () => { const v = { ...almacen.ajustes.vistas }; if (distinta()) v[abierto] = { ...vista }; else delete v[abierto]; ajusta({ vistas: v }); $('paraTodos').hidden = !distinta(); };
const ordenNotas = id => (almacen.ajustes.ordenNotas || VIEJA.orden)[id] || [];
function tonos(l) { // color de la cubierta, oscurecido lo justo para que el texto se lea
  for (let k = 1; k > 0.76; k -= 0.02) { const f = oscurece(l.color, k); if (contraste(f, l.tinta) >= 4.5) return [f, l.tinta]; }
  return [l.color, contraste(l.color, '#17171b') >= 4.5 ? '#17171b' : '#ffffff'];
}
const claveNota = n => n === 'apunte' ? n : n.id || n.texto;
function notasDe(l) { // orden elegido por la persona; el enfoque decide dónde va la nota propia
  const todas = [l.frases[0], 'apunte', ...l.frases.slice(1)].filter(Boolean), o = ordenNotas(l.id), p = n => { const i = o.indexOf(claveNota(n)); return i < 0 ? 999 : i; };
  const r = todas.map((n, i) => [n, i]).sort((a, b) => p(a[0]) - p(b[0]) || a[1] - b[1]).map(x => x[0]), f = r.filter(n => n !== 'apunte');
  return vista.foco === 'frases' ? [...f, 'apunte'] : vista.foco === 'nota' ? ['apunte', ...f] : r;
}
const largura = t => t.length < 45 ? 'corta' : t.length < 95 ? 'media' : 'larga';
const asa = `<button class="asa" aria-label="Mover esta nota. Arrástrala o usa las flechas"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 5v0M12.5 5v0M7.5 10v0M12.5 10v0M7.5 15v0M12.5 15v0"/></svg></button>`;
function pintaNotas(ver) {
  const l = porId[abierto], ns = notasDe(l), caja = $('notas'), previa = claveNota(ver || ns[0]); caja.className = `d-${vista.dist} f-${vista.foco}`;
  const grande = vista.foco !== 'todo', resto = ns.length - (grande ? 1 : 0);
  caja.innerHTML = ns.map((n, i) => { const ap = n === 'apunte', c = [ap ? 'apuntes' : 'cita', largura(ap ? l.apunte : n.texto)]; if (grande && !i) c.push('grande', 'ancha'); if (i === ns.length - 1 && resto % 2) c.push('ancha'); if (vista.dist === 'una' || (vista.dist === 'mural' && !i)) c.push('color');
    return `<section class="nota ${c.join(' ')}" data-k="${esc(claveNota(n))}">${ap ? `<h3>Mi nota</h3><p class="texto${l.apunte ? '' : ' hueca'}">${esc(l.apunte || 'Escribe aquí qué te llevas de este libro.')}</p>` : `<p class="texto">${esc(n.texto)}</p>`}<div class="pie">${ap ? `<span></span>${l.ejemplo ? '' : '<button class="edita">Editar</button>'}` : `<span>${n.pag ? 'Página ' + esc(n.pag) + ', ' : ''}${hace(n.guardada)}</span>${n.id ? '<button class="edita">Editar</button>' : ''}${n.tema ? `<button class="tema" data-tema="${esc(n.tema)}">${esc(n.tema)}</button>` : ''}`}${asa}</div></section>`; }).join('');
  $('pasos').hidden = vista.dist !== 'una'; caja.tabIndex = vista.dist === 'una' ? 0 : -1;
  if (vista.dist === 'una') { const e = [...caja.children].find(e => e.dataset.k === previa); caja.scrollLeft = e ? e.offsetLeft - caja.offsetLeft : 0; }
  cuenta();
}
const actual = () => Math.round($('notas').scrollLeft / ($('notas').clientWidth || 1));
function cuenta() { if (vista.dist !== 'una') return; const n = $('notas').children.length, i = actual(); $('nPaso').textContent = `${i + 1} de ${n}`; $('pAntes').disabled = !i; $('pDespues').disabled = i >= n - 1; }
function irA(d) { const c = $('notas'), i = Math.max(0, Math.min(c.children.length - 1, actual() + d)); c.scrollTo({ left: i * c.clientWidth, behavior: calma ? 'auto' : 'smooth' }); }
// Cada nota viaja desde donde estaba hasta su sitio nuevo
function conFlip(cambia) {
  const de = new Map([...document.querySelectorAll('.nota')].map(e => [e.dataset.k, e.getBoundingClientRect()])); cambia(); if (calma) return;
  [...document.querySelectorAll('.nota')].forEach((e, i) => { const a = de.get(e.dataset.k), b = e.getBoundingClientRect(), op = { duration: 520, delay: Math.min(i, 6) * 28, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' };
    if (vista.dist === 'una' && (b.right < 0 || b.left > innerWidth)) return;
    if (a) e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)`, opacity: 0.5 }, { transform: 'none', opacity: 1 }], op); else e.animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], op); });
}
const viaja = (img, r) => { if (calma || !img || !r?.width) return; const b = img.getBoundingClientRect(); if (!b.width) return; img.animate([{ transform: `translate(${r.left - b.left}px,${r.top - b.top}px) scale(${r.width / b.width})`, zIndex: 9 }, { transform: 'none', zIndex: 9 }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
const grupo = (id, nombre, ops, v) => `<div class="ajuste"><span id="${id}T">${nombre}</span><div class="grupo" id="${id}" role="group" aria-labelledby="${id}T">${Object.entries(ops).map(([k, t]) => `<button data-v="${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div></div>`;
function abrirFicha(id, frase, quieta) {
  const l = porId[id], mini = document.querySelector(`#lista:not([hidden]) [data-id="${id}"] img`), r = mini?.getBoundingClientRect(), d = $('detalle');
  abierto = id; fichaAbierta = true; document.body.classList.add('ficha'); $('resultados').hidden = true; $('etiqueta').classList.remove('si'); Object.assign(vista, buena(suya(id) || general())); if (frase) vista.dist = 'una'; // quien viene de buscar una frase la ve en grande
  const [fondo, tinta] = tonos(l); d.style.setProperty('--c', fondo); d.style.setProperty('--ct', tinta);
  d.innerHTML = `<div class="marco"><aside><button id="volver"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4L6.5 10l6 6"/></svg>${listaVista ? 'Volver a la lista' : 'Volver a la estantería'}</button>
    <img id="dPortada" src="${urlPortada(l)}" alt="Portada de ${esc(l.titulo)}"><div class="datosLibro"><h2 id="dTitulo">${esc(l.titulo)}</h2><p>${esc(l.autor)}</p><dl class="datos">${datos(l, true)}</dl>
    <div class="cambio">${l.ejemplo ? '<button id="adopta">Añadir a mi biblioteca</button>' : `${l.estado === 'quiero' ? '<button id="empieza">Empezar a leer</button>' : l.estado === 'leyendo' ? '<button id="termina">Lo he terminado</button>' : ''}<button id="editaLibro">Editar libro</button>`}<button id="cambiaPortada">Cambiar portada</button></div></div></aside>
    <div class="cuerpo"><button id="organiza" class="boton" aria-expanded="false" aria-controls="ajustes">Organizar notas</button><div class="ajustes" id="ajustes">${grupo('gDist', 'Distribución', DIST, vista.dist)}${grupo('gFoco', 'Enfoque', FOCO, vista.foco)}<button id="paraTodos"${distinta() && !frase ? '' : ' hidden'}>Usar en todos los libros</button></div><div id="notas"></div>
    <div id="pasos" hidden><button id="pAntes" aria-label="Nota anterior"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4L6.5 10l6 6"/></svg></button><span id="nPaso"></span><button id="pDespues" aria-label="Nota siguiente"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4l6 6-6 6"/></svg></button></div>
    <div class="meter"><button id="escanea" class="boton">Escanear subrayados</button><button id="anadir">Escribir una frase</button></div><div id="hueco"></div></div></div>`;
  d.hidden = false; d.scrollTop = 0; pintaNotas(frase); $('notas').addEventListener('scroll', cuenta, { passive: true }); if (quieta) return; d.focus({ preventScroll: true }); viaja($('dPortada'), r);
  if (!calma) { d.animate([{ backgroundColor: 'transparent' }, {}], { duration: 260 }); document.querySelectorAll('.nota,.ajustes,.datosLibro').forEach((e, i) => e.animate([{ transform: 'translateY(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: 90 + Math.min(i, 7) * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); }
  avisa(`${l.titulo}, de ${l.autor}.`);
}
function cerrarFicha() {
  const id = abierto, r = $('dPortada').getBoundingClientRect(); abierto = null; fichaAbierta = false; document.body.classList.remove('ficha'); $('detalle').hidden = true; $('detalle').replaceChildren();
  const f = document.querySelector(`#lista:not([hidden]) [data-id="${id}"]`); if (f) { viaja(f.querySelector('img'), r); f.focus({ preventScroll: true, focusVisible: false }); } else if (!listaVista) $('sala').focus({ preventScroll: true });
}
$('detalle').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v, g = b.parentElement;
  if (b.id === 'volver') cerrar(); if (b.id === 'organiza') b.setAttribute('aria-expanded', $('ajustes').classList.toggle('si'));
  if (g.id === 'gDist' || g.id === 'gFoco') { const k = g.id === 'gDist' ? 'dist' : 'foco'; if (vista[k] === v || sinGuardar()) return; vista[k] = v; guardaVista(); pulsa(g, v); conFlip(() => pintaNotas()); }
  if (b.id === 'paraTodos') { ajusta({ vista: { ...vista }, vistas: {} }); b.hidden = true; avisa('Todos los libros se verán así. Puedes cambiar cada uno por separado.', true); }
  if ((b.id === 'empieza' || b.id === 'termina') && !sinGuardar()) { const l = porId[abierto], fin = b.id === 'termina'; b.disabled = true; almacen.guardarLibro({ ...almacen.libros.get(l.id), ...(fin ? { estado: 'leido', leido: hoy(), leyendo: 0 } : { estado: 'leyendo', leyendo: 0.001 }) }).then(() => avisa(fin ? `${l.titulo} pasa a tus libros leídos.` : `Ahora estás leyendo ${l.titulo}.`, true)).catch(x => { b.disabled = false; avisa(porque(x), true); }); }
  if (b.id === 'editaLibro' && !sinGuardar()) edita(porId[abierto]); if (b.id === 'adopta') edita(null, porId[abierto]);
  if (b.classList.contains('edita') && !sinGuardar()) { const k = b.closest('.nota').dataset.k; if (document.querySelector('.enSitio')) pintaNotas(); editaNota(document.querySelector(`.nota[data-k="${CSS.escape(k)}"]`)); }
  if (b.id === 'escanea' && !sinGuardar()) escanea(porId[abierto]); if (b.id === 'miPagina' && !sinGuardar()) apuntaPagina(b);
  if (b.id === 'pAntes') irA(-1); if (b.id === 'pDespues') irA(1);
  if (b.id === 'anadir') { b.hidden = true; $('hueco').innerHTML = formulario(); $('nTexto').focus({ preventScroll: true }); $('hueco').scrollIntoView({ block: 'nearest', behavior: calma ? 'auto' : 'smooth' }); }
  if (b.id === 'cambiaPortada' && !sinGuardar()) edita(porId[abierto], null, true);
});
// Recolocar notas: arrastrando el asa o con las flechas
function mueve(k, destino) {
  const o = [...document.querySelectorAll('.nota')].map(e => e.dataset.k), i = o.indexOf(k); if (i < 0 || destino < 0 || destino >= o.length || i === destino) return false;
  o.splice(destino, 0, ...o.splice(i, 1)); ajusta({ ordenNotas: { ...(almacen.ajustes.ordenNotas || VIEJA.orden), [abierto]: o } });
  if (vista.foco !== 'todo' && k === 'apunte') { vista.foco = 'todo'; guardaVista(); pulsa($('gFoco'), 'todo'); }
  conFlip(() => pintaNotas()); return true;
}
$('detalle').addEventListener('keydown', e => { const a = e.target.closest('.asa'); if (!a) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault();
  const n = a.closest('.nota'), k = n.dataset.k; if (mueve(k, [...n.parentElement.children].indexOf(n) + d)) { const q = [...document.querySelectorAll('.nota')], i = q.findIndex(x => x.dataset.k === k); q[i].querySelector('.asa').focus(); avisa(`Nota en la posición ${i + 1} de ${q.length}.`); } });
$('detalle').addEventListener('pointerdown', e => {
  const a = e.target.closest('.asa'); if (!a || e.button) return; e.preventDefault(); a.focus({ focusVisible: false }); const n = a.closest('.nota'), x0 = e.clientX, y0 = e.clientY; let meta = null; a.setPointerCapture(e.pointerId); n.classList.add('arrastra');
  const mv = q => { n.style.transform = `translate(${q.clientX - x0}px,${q.clientY - y0}px)`; const s = document.elementsFromPoint(q.clientX, q.clientY).map(x => x.closest('.nota')).find(x => x && x !== n) || null; if (s !== meta) { meta?.classList.remove('meta'); s?.classList.add('meta'); meta = s; } };
  const fin = q => { a.removeEventListener('pointermove', mv); a.removeEventListener('pointerup', fin); a.removeEventListener('pointercancel', fin); const ok = q.type === 'pointerup' && meta && mueve(n.dataset.k, [...n.parentElement.children].indexOf(meta)); if (!ok) { n.classList.remove('arrastra'); meta?.classList.remove('meta'); n.style.transform = ''; } };
  a.addEventListener('pointermove', mv); a.addEventListener('pointerup', fin); a.addEventListener('pointercancel', fin);
});
addEventListener('resize', cuenta);
// Editar una frase o la nota propia en su sitio
function editaNota(caja) {
  const l = porId[abierto], k = caja.dataset.k, ap = k === 'apunte', f = l.frases.find(x => x.id === k); if (!ap && !f) return;
  caja.classList.add('editando'); caja.innerHTML = `<form class="enSitio" novalidate><label>${ap ? 'Mi nota' : 'Frase'}<textarea maxlength="${ap ? 4000 : 1200}" rows="5">${esc(ap ? l.apunte : f.texto)}</textarea></label>${ap ? '' : `<div class="dos"><label>Página<input name="pag" inputmode="numeric" maxlength="6" value="${esc(f.pag)}"></label><label>Tema<input name="tema" maxlength="30" value="${esc(f.tema)}"></label></div>`}<p class="falta" role="alert"></p><div class="acciones"><button>Guardar</button><button type="button" data-no>Cancelar</button>${ap ? '' : '<button type="button" data-borrar>Borrar frase</button>'}</div></form>`;
  const form = caja.firstChild, di = t => { form.querySelector('.falta').textContent = t; }; form.querySelector('textarea').focus();
  const manda = async tarea => { pendiente = true; form.querySelectorAll('button').forEach(b => b.disabled = true); try { await tarea(); pendiente = false; if (abierto === l.id && fichaAbierta) { conFlip(() => pintaNotas()); (document.querySelector(`.nota[data-k="${CSS.escape(k)}"] .edita`) || $('anadir')).focus({ preventScroll: true }); } } catch (x) { pendiente = false; di(porque(x)); form.querySelectorAll('button').forEach(b => b.disabled = false); } };
  form.onsubmit = e => { e.preventDefault(); e.stopPropagation(); const t = form.querySelector('textarea').value.trim(); if (ap) return manda(() => almacen.guardarLibro({ ...almacen.libros.get(l.id), apunte: t })); if (!t) return di('La frase no puede quedar vacía. Si ya no la quieres, bórrala.'); manda(() => guardaFrases(l, l.frases.map(x => x.id === k ? { ...x, texto: t, pag: form.pag.value.trim(), tema: form.tema.value.trim() } : x))); };
  form.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('no' in b.dataset) conFlip(() => pintaNotas()); if ('borrar' in b.dataset) { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Pulsa otra vez para borrar'; return; } manda(() => guardaFrases(l, l.frases.filter(x => x.id !== k))); } };
}

// ---------- subrayados y página ----------
async function escanea(l) {
  let m; try { m = await import('./escaner.js'); } catch { return avisa('No se ha podido abrir el escáner. Comprueba la conexión y vuelve a intentarlo.', true); }
  const orden = { leyendo: 0, leido: 1, abandonado: 2, quiero: 3 }, libros = [...LIBROS].sort((a, b) => orden[a.estado] - orden[b.estado] || (b.leido || '').localeCompare(a.leido || '') || b.creado - a.creado);
  m.abrirEscaner({ libro: l, libros, porque, alGuardar: async (id, nuevas) => {
    const l = porId[id], antes = l.frases, va = l.leyendo, t = Date.now().toString(36), f = nuevas.map((x, i) => ({ id: `f${t}${i}`, texto: x.texto, pag: x.pag, tema: '', guardada: hoy() })), todas = [...antes, ...f]; if (todas.length > 400) throw { code: 'muchas' };
    const lejos = Math.min(l.pags, Math.max(0, ...f.map(x => /^\d+$/.test(x.pag) ? +x.pag : 0))), avanza = !l.ejemplo && l.estado === 'leyendo' && lejos > miPag(l) ? lejos / l.pags : 0; // lo escaneado también dice por dónde se va
    if (l.ejemplo) await guardaFrases(l, todas); else await almacen.guardarLibro({ ...almacen.libros.get(id), frases: todas, ...(avanza && { leyendo: avanza }) });
    if (abierto === id && fichaAbierta) refrescaFicha(); else if (abierto === id) { paginas = arma(porId[id]); pliego = Math.min(pliego, paginas.length / 2 - 1); pintaPliego(); }
    const ids = new Set(f.map(x => x.id)); avisa(`${f.length === 1 ? 'Una frase guardada' : f.length + ' frases guardadas'} en ${l.titulo}.${avanza ? ` Vas por la página ${lejos}.` : ''}`, true, { Deshacer: async () => { const q = porId[id]; if (!q) return; const quedan = q.frases.filter(x => !ids.has(x.id)); try { if (q.ejemplo) await guardaFrases(q, quedan); else await almacen.guardarLibro({ ...almacen.libros.get(id), frases: quedan, ...(avanza && q.estado === 'leyendo' && { leyendo: va }) }); if (abierto === id && fichaAbierta) refrescaFicha(); avisa('Deshecho.', true); } catch (x) { avisa(porque(x), true); } } });
  } });
}
function apuntaPagina(b) {
  const l = porId[abierto], c = document.createElement('input'); let hecho = false; Object.assign(c, { id: 'miPagina', inputMode: 'numeric', maxLength: 5, value: miPag(l) || '' }); c.setAttribute('aria-label', `Página por la que vas, de ${l.pags}`); b.replaceWith(c); c.focus(); c.select();
  const fin = async guardar => { if (hecho) return; hecho = true; const n = Math.round(+c.value); if (!guardar || !c.value.trim() || !(n >= 0) || n === miPag(l) || porId[l.id] !== l) { if (abierto === l.id && fichaAbierta) refrescaFicha(); return; }
    const v = Math.min(l.pags, n); try { await almacen.guardarLibro({ ...almacen.libros.get(l.id), leyendo: v ? v / l.pags : 0.001 }); if (abierto === l.id && fichaAbierta) refrescaFicha();
      if (v === l.pags) avisa('Has llegado a la última página.', true, { 'Lo he terminado': () => almacen.guardarLibro({ ...almacen.libros.get(l.id), estado: 'leido', leido: hoy(), leyendo: 0 }).then(() => avisa(`${l.titulo} pasa a tus libros leídos.`, true), x => avisa(porque(x), true)) }); else avisa(`Vas por la página ${v} de ${l.pags}.`, true); } catch (x) { avisa(porque(x), true); if (abierto === l.id && fichaAbierta) refrescaFicha(); } };
  c.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fin(true); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); } }; c.onblur = () => fin(true);
}
// ---------- añadir y editar libros ----------
async function edita(libro, base, soloPortada) {
  for (const l of [libro, base]) if (l) await asegura(l);
  abrirEditor({ libro, base, soloPortada, almacen, originalDe,
    alEjemplo: (l, c) => { const cabe = guardaLocal(l.id, c); refrescaPortada(l); avisa(cabe ? 'Portada cambiada.' : 'La portada se ve ahora, pero no cabe en este navegador y se perderá al cerrar.', true); },
    aLienzo, categorias: [...almacen.libros.values()].map(l => l.cat), primero: !haEmpezado(), alImportar: trae, alEscanear: haEmpezado() && LIBROS.length ? () => escanea() : null,
    alGuardar: async (l, foto, base, rapido) => {
      const antes = haEmpezado(); if (foto && l.portadaId) { lienzos[l.portadaId] = foto; rotas.delete(l.portadaId); }
      await almacen.guardarLibro(l); const otros = antes ? 0 : await conservaEjemplos(base?.id); cola.corre();
      const nuevo = !libro; if (nuevo && fichaAbierta) cerrarFicha(); actualiza();
      if (nuevo) { avisa(`${l.titulo} ya está en tu biblioteca.${otros ? ` He conservado también ${otros === 1 ? 'otro libro' : 'otros ' + otros + ' libros'} donde habías escrito.` : ''}`, true, rapido && { Editar: () => porId[l.id] && edita(porId[l.id]), Deshacer: () => almacen.borrarLibro(l.id).then(() => trasBorrar(l), x => avisa(porque(x), true)) }); if (listaVista) document.querySelector(`#lista [data-id="${l.id}"]`)?.scrollIntoView({ block: 'center' }); else escena?.enfoca(l.id); } else { avisa('Cambios guardados.', true); if (fichaAbierta) refrescaFicha(); }
    },
    alBorrar: trasBorrar });
}
function trasBorrar(l) { puestas.delete(l.id); const q = { ...almacen.ajustes.vistas }, o = { ...almacen.ajustes.ordenNotas }; delete q[l.id]; delete o[l.id]; ajusta({ vistas: q, ordenNotas: o, empezada: true }); if (abierto) cerrar(); actualiza(); avisa(`${l.titulo} ya no está en tu biblioteca.`, true); $('nuevo').focus({ focusVisible: false });
}
// Al empezar la biblioteca propia, lo escrito en los libros de ejemplo no se pierde
async function conservaEjemplos(menos) {
  let otros = 0; for (const m of MUESTRA) { if (m.id === menos) continue; const fr = m.frases.filter(f => f.id); if (!fr.length && !subidas[m.id]) continue;
    try { await asegura(m); const c = lienzos['l:' + m.id]; await almacen.guardarLibro({ ...m, id: 'm-' + m.id, motivo: m.motivo || m.id, frases: fr, apunte: '', estado: 'leido', leido: null, nota: 0, leyendo: 0, creado: Date.now(), portadaId: c ? await almacen.subirPortada(c) : '' }); otros++; } catch { } }
  await ajusta({ empezada: true }); return otros;
}
// ---------- traer de Goodreads ----------
const cola = crearCola({ almacen, aLienzo, alAvance: () => estado() });
const trae = () => abrirTraer({ almacen, alTraer: async libros => { const antes = haEmpezado(); await almacen.guardarVarios(libros); if (!antes) await conservaEjemplos(); if (fichaAbierta) cerrarFicha(); actualiza(); avisa(`${libros.length === 1 ? 'Un libro ya está' : `${libros.length} libros ya están`} en tu biblioteca. Las portadas van llegando.`, true); cola.corre(); } });
// ---------- sincronización ----------
let faseNube = '', pideSalir = false; const nube = crearNube({ almacen, ocupada: () => $('editor').open || pendiente, alCambiar: st => {
  if (st.fase === 'al-dia' && sinRed.size) { for (const k of sinRed) rotas.delete(k); sinRed.clear(); cargaFotos(); }
  if (st.fase !== faseNube) { const antes = faseNube; faseNube = st.fase; if (antes === 'sincronizando' && st.fase === 'al-dia' && !nube.avisada) { nube.avisada = true; avisa('Biblioteca sincronizada.', true); } if (st.fase === 'sin-permiso') avisa('Esa cuenta no tiene permiso para usar esta biblioteca.', true); estado(); }
  const z = $('zonaNube'); if (z) z.innerHTML = zonaNube(); } });
const dicho = { entrando: 'Esperando a que elijas tu cuenta.', sincronizando: 'Sincronizando', 'sin-red': 'Sin conexión. Tus cambios están guardados aquí y se subirán en cuanto vuelva.', 'sin-permiso': 'Esa cuenta no tiene permiso para usar esta biblioteca. Sal y entra con otra.', fallo: 'No se ha podido sincronizar. Lo intentaré otra vez en un momento.' };
function zonaNube() {
  const c = nube.correo ? `<b>${esc(nube.correo)}</b>` : '';
  if (nube.fase === 'fuera' || nube.fase === 'entrando') return `<h2>En todos tus dispositivos</h2><p>Entra con tu cuenta de Google en el ordenador y en el móvil para tener la misma biblioteca en los dos. Tus libros, notas y portadas se guardarán también en tu base de datos de Firebase, un servicio de Google.</p><div class="cambio"><button class="boton" id="nEntra"${nube.fase === 'entrando' ? ' disabled' : ''}>Entrar con Google</button></div><p class="falta" id="nError" role="alert"></p>`;
  if (nube.fase === 'otra') return `<h2>Has entrado con otra cuenta</h2><p>Este navegador tiene libros que se sincronizaban con una cuenta distinta de ${c}. Si los quitas de aquí, se perderá lo que aún no se hubiera subido a la otra.</p><div class="cambio"><button class="boton" id="nSuma">Sumarlos a esta cuenta</button><button class="boton" id="nCambia">Quitarlos de aquí y usar los de esta cuenta</button><button class="boton" id="nFuera">Cancelar</button></div>`;
  if (pideSalir) return `<h2>Salir de ${c}</h2><p>${nube.faltan || nube.fase !== 'al-dia' ? 'Puede haber cambios que aún no se han subido. Si quitas los libros de aquí ahora, esos cambios se perderán.' : 'Tus libros seguirán en tu cuenta. ¿Los dejo también en este navegador?'}</p><div class="cambio"><button class="boton" id="nFuera">Dejarlos aquí</button><button class="boton" id="nQuita">Quitarlos de este navegador</button><button class="boton" id="nNo">No salir</button></div>`;
  return `<h2>En todos tus dispositivos</h2><p>Conectada con ${c}. <span role="status">${nube.fase === 'al-dia' ? 'Todo está al día.' : (dicho[nube.fase] || '') + (nube.fase === 'sincronizando' ? nube.faltan ? `. ${nube.faltan === 1 ? 'Falta un cambio' : `Faltan ${nube.faltan} cambios`} por subir.` : '.' : '')}</span></p><div class="cambio"><button class="boton" id="nAhora">Sincronizar ahora</button><button class="boton" id="nSale">Salir</button></div>`;
}
async function tocaNube(id) {
  const repinta = () => { const z = $('zonaNube'); if (z) z.innerHTML = zonaNube(); };
  if (id === 'nEntra') { const e = await nube.entrar(); if ($('nError')) $('nError').textContent = e; } if (id === 'nAhora') nube.ahora(); if (id === 'nSale') { pideSalir = true; repinta(); $('nNo')?.focus(); } if (id === 'nNo') { pideSalir = false; repinta(); }
  if (id === 'nSuma' || id === 'nCambia') await nube.cambia(id === 'nSuma'); if (id === 'nFuera' || id === 'nQuita') { pideSalir = false; await nube.salir(id === 'nQuita'); }
}
$('nuevo').onclick = () => edita();
// Con la ficha abierta, pegar o soltar una imagen la pone de portada, lista para encuadrar
const imagenDe = d => [...(d?.files || [])].some(f => f.type.startsWith('image/'));
const llega = (e, d) => { if ($('editor').open || !fichaAbierta || !imagenDe(d) || sinGuardar()) return; e.preventDefault(); const f = [...d.files].find(x => x.type.startsWith('image/')); edita(porId[abierto], null, true).then(() => $('editor').usa(f)); };
addEventListener('paste', e => llega(e, e.clipboardData)); addEventListener('drop', e => llega(e, e.dataTransfer));
// Una imagen soltada fuera de sitio no debe sacar a nadie de la página
for (const t of ['dragover', 'drop']) addEventListener(t, e => e.preventDefault());
const refrescaFicha = () => { const id = abierto, y = $('detalle').scrollTop; abrirFicha(id, null, true); $('detalle').scrollTop = y; };

// ---------- buscar ----------
const marca = (t, q) => { const a = liso(t), i = q ? a.indexOf(q) : -1; return i < 0 || a.length !== t.length ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };
let halladas = [];
function buscar() {
  const q = liso($('q').value.trim()), r = $('resultados'); r.hidden = false; document.body.classList.add('buscar');
  if (!q) {
    halladas = []; escena?.filtrar(null); if (listaVista) pintaLista(); const n = {}; for (const l of LIBROS) for (const f of l.frases) if (f.tema) n[f.tema] = (n[f.tema] || 0) + 1;
    r.innerHTML = `<p>Tus temas</p><div class="temas">${Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => `<button data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>`; return;
  }
  halladas = []; const ids = new Set();
  for (const l of LIBROS) { const libro = liso(l.titulo + ' ' + l.autor).includes(q); for (const f of l.frases) if (libro || liso(f.texto + ' ' + (f.tema || '')).includes(q)) { halladas.push([l, f]); ids.add(l.id); } if (libro) ids.add(l.id); }
  escena?.filtrar(ids); if (listaVista) pintaLista(ids);
  r.innerHTML = halladas.length ? `<p>${halladas.length} ${halladas.length === 1 ? 'frase' : 'frases'} en ${ids.size} ${ids.size === 1 ? 'libro' : 'libros'}</p>` + halladas.map(([l, f], i) => `<button class="res" data-i="${i}" style="--c:${l.color}"><i></i><span><b>${marca(f.texto, q)}</b>${marca(l.titulo, q)}${f.tema ? ', ' + marca(f.tema, q) : ''}</span></button>`).join('') : '<p>Ninguna frase ni libro coincide. Prueba con otra palabra o con un tema.</p>';
}
$('q').addEventListener('input', buscar); $('q').addEventListener('focus', buscar);
$('q').addEventListener('keydown', e => { if (e.key === 'Enter' && halladas[0]) { $('q').blur(); abrir(halladas[0][0].id, halladas[0][1]); } });
$('resultados').addEventListener('click', e => { const t = e.target.closest('[data-q]'), i = e.target.closest('[data-i]'); if (t) { $('q').value = t.dataset.q; $('q').focus(); buscar(); } if (i) abrir(halladas[i.dataset.i][0].id, halladas[i.dataset.i][1]); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#buscador')) { $('resultados').hidden = true; if (!$('q').value) document.body.classList.remove('buscar'); } if (!e.target.closest('#orden,#abreOrden')) verOrden(false); });
const limpiar = () => { const dentro = document.activeElement?.closest('#buscador'); document.body.classList.remove('buscar'); $('q').value = ''; halladas = []; $('resultados').hidden = true; $('q').blur(); escena?.filtrar(null); if (listaVista) pintaLista(); if (dentro && !fichaAbierta) $('abreBusca').focus({ focusVisible: false }); };
const abreBusca = () => { verOrden(false); document.body.classList.add('buscar'); $('q').focus(); }; $('abreBusca').onclick = abreBusca; $('cierraBusca').onclick = limpiar;

// ---------- frase que vuelve ----------
const dia = Math.floor(Date.now() / 864e5), deHoy = t => (dia * 7 + 6) % t.length;
const todas = () => LIBROS.flatMap(l => l.frases.filter(f => f.texto.length > (l.ejemplo ? 25 : 3)).map(f => ({ l, f })));
const paraPared = () => { const t = todas(), a = t.filter(x => Date.now() - Date.parse(x.f.guardada) > 60 * 864e5); return a.length ? a : t; };
function recordar(sig) { // sig: 1 la siguiente, -1 la anterior
  const seguir = recuerdo && !sig && porId[recuerdo.l.id]?.frases.find(f => claveNota(f) === claveNota(recuerdo.f));
  const pared = (antes, texto, obra, autor, id) => { const k = JSON.stringify([antes, texto, obra, id]); if (k !== enPared) { enPared = k; escena?.recordar({ antes, texto, obra, autor }, id); } };
  const lejos = almacen.modo === 'cargando';
  const t = paraPared();
  $('abrirFrase').hidden = !t.length; $('otraFrase').hidden = t.length < 2; $('pista').hidden = t.length < 2 || guarda.lee('pista', false); $('empezar').hidden = $('ejemplos').hidden = !vacia() || lejos;
  if (!t.length) { recuerdo = null; return lejos ? pared('Buscando tus libros', 'La estantería se llena en cuanto lleguen.', '', '', null) : vacia() ? pared('Tu biblioteca está vacía', 'Aquí volverán las frases que no quieras olvidar.', 'Añade tu primer libro', '', null) : pared('Todavía no hay frases', 'Abre un libro y guarda la primera en su última página.', '', '', null); }
  if (seguir) recuerdo = { l: porId[recuerdo.l.id], f: seguir };
  else { let i = recuerdo ? t.findIndex(x => x.f === recuerdo.f) : deHoy(t); if (sig) i += sig * (t.length > 11 ? 11 : 1); recuerdo = t[(i + t.length) % t.length]; }
  const { l, f } = recuerdo, a = hace(f.guardada); pared(`${a[0].toUpperCase() + a.slice(1)} guardaste esto`, f.texto, l.titulo, l.autor, l.id); if (sig) avisa(`${a}: ${f.texto} ${l.titulo}`);
}
let enPared = '';
const pasaFrase = d => { if ($('otraFrase').hidden) return; guarda.pon('pista', true); recordar(d); }; $('otraFrase').onclick = () => recordar(1); $('abrirFrase').onclick = () => abrir(recuerdo.l.id, recuerdo.f);
$('empezar').onclick = () => edita(); $('ejemplos').onclick = () => { verEjemplos = true; actualiza(); };

// ---------- orden, luz y lista ----------
const og = document.querySelector('#orden .ops'); og.innerHTML = Object.entries(ORDENES).map(([k, o]) => `<button data-v="${k}">${o.nombre}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg></button>`).join('');
const pulsa = (g, v) => g?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
function verOrden(si) { $('orden').hidden = !si; $('abreOrden').setAttribute('aria-expanded', si); }
$('abreOrden').onclick = () => { const si = $('orden').hidden; verOrden(si); if (si) og.querySelector('[aria-pressed=true]')?.focus({ focusVisible: tab }); };
function ordenar(k, ya) { orden = k; pulsa(og, k); guarda.pon('orden', k); escena?.ordenar(ORDENES[k].agrupa(LIBROS), ya); if (listaVista) pintaLista(); }
og.onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; verOrden(false); $('abreOrden').focus({ focusVisible: false }); if (v !== orden) ordenar(v); };
// La luz sigue la hora del día, salvo que se elija otra en el menú
const LUZ = { auto: 'Según la hora', manana: 'Mañana', tarde: 'Tarde', noche: 'Noche' }; let luzPuesta = guarda.lee('luz', 'auto'); if (!Object.hasOwn(LUZ, luzPuesta)) luzPuesta = 'auto';
const luzHora = () => { const h = new Date().getHours(); return h >= 7 && h < 16 ? 'manana' : h >= 16 && h < 20 ? 'tarde' : 'noche'; };
function luz(v) { if (raiz.dataset.luz !== v) raiz.dataset.luz = v; escena?.luz(v); }
const ponLuz = () => luz(luzPuesta === 'auto' ? luzHora() : luzPuesta); setInterval(() => { if (luzPuesta === 'auto' && raiz.dataset.luz !== luzHora()) ponLuz(); }, 3e5);
// Un libro por balda enseña la portada: el de la frase de hoy, el que se está leyendo o uno de los mejores, y va cambiando cada día
let caras = guarda.lee('caras', true) !== false, frHoy = ''; const puntos = l => { if (!porId[frHoy]) { const t = paraPared(); frHoy = t.length ? t[deHoy(t)].l.id : ''; }
  return (l.id === frHoy ? 100 : 0) + (l.estado === 'leyendo' ? 50 : l.estado === 'leido' ? 0 : -50) + (l.nota || 0) * 3 + (semilla(l.id) + dia * 31) % 97 / 14; };

// ---------- menú ----------
function pintaMenu() {
  const m = $('menu'), t = $('muestra').textContent;
  m.innerHTML = `<header><h2 id="menuT" tabindex="-1">Menú</h2><button id="cierraMenu" aria-label="Cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button></header><div class="menuCuerpo">${t ? `<p class="ayuda">${esc(t)}</p>` : ''}
    <section>${escena ? `<button class="boton" id="verLista">${listaVista ? 'Ver la estantería' : 'Ver como lista'}</button>` : ''}
      <div class="ajuste"><span id="luzT">Luz</span><div class="grupo" id="luz" role="group" aria-labelledby="luzT">${Object.entries(LUZ).map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === luzPuesta}">${n}</button>`).join('')}</div></div>
      ${escena ? `<label class="marca"><input type="checkbox" id="verCaras"${caras ? ' checked' : ''}> Enseñar una portada en cada balda</label>` : ''}</section>
    ${pieLista()}<p class="ayuda creditos">Los datos y las portadas de los libros vienen de <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>.</p></div>`;
}
const abreMenu = () => { verOrden(false); nube.prepara(); pintaMenu(); if (!$('menu').open) $('menu').showModal(); $('menuT').focus({ focusVisible: false }); }, cierraMenu = () => $('menu').open && $('menu').close();
$('abreMenu').onclick = () => { if (!sinGuardar()) abreMenu(); };
$('menu').onclick = e => {
  if (e.target === $('menu')) return cierraMenu(); const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cierraMenu') cierraMenu(); if (b.id === 'verLista') { cierraMenu(); lista(!listaVista); }
  if (b.parentElement.id === 'luz') { luzPuesta = b.dataset.v; guarda.pon('luz', luzPuesta); pulsa($('luz'), luzPuesta); ponLuz(); }
  if (b.id === 'guardaCopia') { cierraMenu(); exportar(); } if (b.id === 'traeGoodreads') { cierraMenu(); trae(); }
  if (b.closest('#zonaNube') && b.id) tocaNube(b.id); };
$('menu').onchange = e => { if (e.target.id === 'traeCopia' && e.target.files[0]) { cierraMenu(); importar(e.target.files[0]); e.target.value = ''; }
  if (e.target.id === 'verCaras') { caras = e.target.checked; guarda.pon('caras', caras); escena.portadas(caras, puntos); ordenar(orden); } };
function pintaLista(ids) {
  $('lista').innerHTML = `<div>${$('muestra').textContent ? `<p class="ayuda" id="avisoLista">${$('muestra').textContent}</p>` : ''}${nube.hay && !nube.correo && !almacen.libros.size && !ids ? '<button class="boton" id="nIr">Ya tengo una biblioteca</button>' : ''}` + ORDENES[orden].agrupa(LIBROS).map(g => { const ls = g.libros.filter(l => !ids || ids.has(l.id)); return ls.length ? `<h2>${esc(g.nombre)}</h2>` + ls.map(l => `<button class="fila" data-id="${l.id}" ><img src="${urlPortada(l)}" alt="" width="76" height="110" loading="lazy"><span><b>${esc(l.titulo)}</b><span>${esc(l.autor)}</span></span><em>${esc(l.frases[0]?.texto || '')}</em></button>`).join('') : ''; }).join('') + '</div>';
}
function pieLista() {
  const m = [...almacen.libros.values()], n = m.reduce((s, l) => s + l.frases.length, 0);
  return `${nube.hay ? `<section id="zonaNube">${zonaNube()}</section>` : ''}<section><h2>Copia de seguridad</h2><p>${m.length ? `Guarda en un archivo ${m.length === 1 ? 'tu libro' : `tus ${m.length} libros`}, ${n === 1 ? 'su frase' : n ? `sus ${n} frases` : 'sus notas'} y las portadas que hayas subido.` : 'Cuando tengas libros podrás guardarlos en un archivo. Si ya tienes una copia, recupérala aquí.'}</p><div class="cambio">${m.length ? '<button class="boton" id="guardaCopia">Guardar una copia</button>' : ''}<label class="boton">Recuperar una copia<input id="traeCopia" class="oculto" type="file" accept=".json,application/json"></label><button class="boton" id="traeGoodreads">Traer de Goodreads</button></div></section>`;
}
function lista(si) { if (fichaAbierta) cerrarFicha(); listaVista = si; $('lista').hidden = !si; document.body.classList.toggle('conLista', si); $('pieFrase').hidden = si; if (si) pintaLista(); }
$('lista').onclick = e => { const b = e.target.closest('[data-id]'); if (b) abrir(b.dataset.id); if (e.target.id === 'nIr') { abreMenu(); $('nEntra')?.focus({ focusVisible: false }); } };

// ---------- copia de seguridad ----------
async function exportar() {
  const libros = [...almacen.libros.values()], portadas = {}; for (const l of libros) if (l.portadaId) { const b = await almacen.foto(l.portadaId).catch(() => null); if (b) portadas[l.id] = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }
  const faltan = libros.filter(l => l.portadaId && !portadas[l.id]).length, data = JSON.stringify({ app: 'repisa', version: 1, fecha: hoy(), libros, ajustes: almacen.ajustes, portadas }), filename = `repisa-${hoy()}.json`;
  try {
    { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    ajusta({ copia: hoy() }).then(estado); avisa(`Copia lista: ${filename}.${faltan ? ` No incluye ${faltan === 1 ? 'una portada' : faltan + ' portadas'}, porque no se han podido leer.` : ''}`, true);
  } catch (x) { avisa('No se ha podido guardar la copia. Vuelve a intentarlo en un momento.', true); }
}
async function importar(archivo) { // solo añade lo que falta: nunca pisa un libro que ya está
  let d; try { d = JSON.parse(await archivo.text()); if (d.app !== 'repisa' || !Array.isArray(d.libros)) throw 0; } catch { return avisa('Ese archivo no es una copia de Repisa.', true); }
  let n = 0, ya = 0, mal = 0, motivo = ''; avisa('Recuperando la copia', true);
  for (const x of d.libros.slice(0, 3000)) {
    if (typeof x?.id !== 'string' || !/^[\w-]{1,80}$/.test(x.id)) { mal++; continue; } if (almacen.libros.has(x.id)) { ya++; continue; }
    let portadaId = ''; const f = d.portadas?.[x.id];
    if (typeof f === 'string' && f.startsWith('data:image/')) try { const c = await aLienzo(f); portadaId = await almacen.subirPortada(c); } catch { }
    try { await almacen.guardarLibro(limpio(x.id, { ...x, portadaId })); n++; } catch (e) { mal++; motivo = porque(e); if (e?.name === 'QuotaExceededError') break; }
  }
  cola.corre(); if (n) { const a = d.ajustes || {}, m = almacen.ajustes; await ajusta({ empezada: true, vistas: { ...a.vistas, ...m.vistas }, ordenNotas: { ...a.ordenNotas, ...m.ordenNotas } }); }
  avisa(`${n === 1 ? 'Un libro recuperado' : n + ' libros recuperados'}.${ya ? ` ${ya === 1 ? 'Uno ya estaba y no se ha tocado' : ya + ' ya estaban y no se han tocado'}.` : ''}${mal ? ` ${mal} no se han podido leer. ${motivo}` : ''}`, true);
}

// ---------- lo que llega del almacén ----------
const firmas = new Map(); let enMarcha = false;
function actualiza() {
  const fuente = conEjemplos() ? MUESTRA : [...almacen.libros.values()].sort((a, b) => a.creado - b.creado); let cambia = fuente.length !== LIBROS.length; const antes = porId, tocados = new Set();
  LIBROS = fuente.map(l => { const f = JSON.stringify(l), v = antes[l.id]; if (v && firmas.get(l.id) === f) return v; firmas.set(l.id, f); cambia = true; tocados.add(l.id); return l; });
  porId = Object.fromEntries(LIBROS.map(l => [l.id, l])); estado(); if (!enMarcha) return;
  if (cambia) {
    if (abierto && !porId[abierto] && fichaAbierta) { porId[abierto] = antes[abierto]; const id = abierto; cerrarFicha(); delete porId[id]; }
    escena?.sincroniza(LIBROS); escena?.ordenar(ORDENES[orden].agrupa(LIBROS)); if (listaVista) { const y = $('lista').scrollTop; pintaLista(); $('lista').scrollTop = y; } cargaFotos();
    if (abierto && tocados.has(abierto) && !pendiente) { // cambió en otro dispositivo: no se toca nada mientras se escribe
      if (fichaAbierta) { if (!document.querySelector('#detalle form')) refrescaFicha(); }
      else { paginas = arma(porId[abierto]); pliego = Math.min(pliego, paginas.length / 2 - 1); if (!document.querySelector('#lectura form')) pintaPliego(); } }
  }
  recordar();
}
function estado() {
  const dias = almacen.ajustes.copia ? (Date.now() - Date.parse(almacen.ajustes.copia)) / 864e5 : 99, conNube = nube.hay && nube.correo, sinCopia = almacen.libros.size > 4 && dias > 30 && !conNube;
  const t = almacen.modo === 'error' ? 'Este navegador no deja guardar datos. Prueba fuera del modo privado.' : almacen.modo === 'cargando' ? '' : cola.activa ? `Buscando portadas, ${Math.min(cola.hechas, cola.total)} de ${cola.total}` : cola.sinRed ? 'Faltan portadas. Seguiré buscándolas cuando haya conexión.' : conEjemplos() ? 'Libros de ejemplo. Añade el primero y la estantería será tuya.' : nube.fase === 'sin-permiso' ? 'La cuenta con la que has entrado no tiene permiso para sincronizar.' : nube.fase === 'otra' ? 'Has entrado con otra cuenta. Elige en el menú qué hacer con estos libros.' : sinCopia ? `Tus libros están solo en este navegador. ${nube.hay ? 'Entra con tu cuenta o guarda' : 'Guarda'} una copia desde el menú.` : '';
  if ($('muestra').textContent !== t) { $('muestra').textContent = t; const al = $('avisoLista'); if (al) al.textContent = t; if (almacen.modo === 'error') avisa(t, true); }
}

// ---------- teclado ----------
let tab = false; addEventListener('keydown', e => { tab = e.key === 'Tab'; }, true); addEventListener('pointerdown', () => { tab = false; }, true);
$('sala').addEventListener('focus', () => { if (tab && escena && !abierto && !escena.focoId()) { const l = escena.mover(1, 0); if (l) avisa(`${l.titulo}, ${l.autor}`); } });
addEventListener('keydown', e => {
  if ($('editor').open || $('menu').open) return; const escribe = /INPUT|TEXTAREA/.test(e.target.tagName);
  if (e.key === 'Escape') { if (!$('orden').hidden) { verOrden(false); $('abreOrden').focus(); } else if (abierto) cerrar(); else limpiar(); return; }
  if (escribe) return;
  if (fichaAbierta) { if (vista.dist === 'una' && !e.target.closest('.asa,.grupo')) { if (e.key === 'ArrowRight') irA(1); if (e.key === 'ArrowLeft') irA(-1); } return; }
  if (abierto) { if (e.key === 'ArrowRight') pasar(1); if (e.key === 'ArrowLeft') pasar(-1); return; }
  if (e.key === '/') { e.preventDefault(); abreBusca(); return; }
  if (e.target !== $('sala') || !escena) return;
  const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
  if (d) { e.preventDefault(); const l = escena.mover(...d); if (l) avisa(`${l.titulo}, ${l.autor}`); } else if (e.key === 'Enter' && escena.focoId()) abrir(escena.focoId());
});

// ---------- arranque ----------
almacen.conecta().catch(() => { almacen.modo = 'error'; actualiza(); });
const trayendo = import('./escena.js'); trayendo.catch(() => { }); // se descarga a la vez que las letras y los libros
const letras = Promise.race([Promise.all(['400 40px Anton', '600 40px Literata', '500 40px Literata', '700 40px "Bodoni Moda"', '700 40px Archivo', '500 40px Archivo', '600 40px Archivo'].map(f => document.fonts.load(f))).catch(() => { }), espera(3500)]);
await Promise.race([almacen.listo, espera(4000)]); actualiza();
try {
  await letras; const { crearEscena } = await trayendo;
  const et = $('etiqueta');
  escena = crearEscena($('sala'), {
    calma, portadaDe: (l, px) => { const v = porId[l.id] || l; quitaPuesta(v); if (sinFoto(v)) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 4; g.fillStyle = v.color; g.fillRect(0, 0, 4, 4); return c; } return dibuja(v, px); },
    onBaldas: (n, f) => { balda = f; $('baldas').hidden = n < 3; $('bSube').disabled = f < 0.05; $('bBaja').disabled = f > n - 2.05; },
    onFlotar: l => { et.classList.toggle('si', !!l); if (l) { et.innerHTML = `<b>${esc(l.titulo)}</b>${esc(l.autor)}. ${l.frases.length} ${l.frases.length === 1 ? 'frase' : 'frases'}`; } },
    onElegir: id => id === null ? cerrar() : id === 'frase' ? recuerdo ? abrir(recuerdo.l.id, recuerdo.f) : vacia() && edita() : abrir(id),
    onAbierto: (id, r, solo) => { if (id !== abierto) return; encaja(r); if (!solo) { muestra(true); if (!document.activeElement?.closest('#lectura')) $('cerrar').focus({ preventScroll: true, focusVisible: false }); } },
    onCerrando: alCerrar, onDeslizar: pasaFrase,
  });
  const conFoto = LIBROS.filter(claveFoto); if (conFoto.length <= 24) await Promise.race([Promise.all(conFoto.map(asegura)), espera(900)]); // en bibliotecas pequeñas, las fotos ya entran puestas
  for (let i = 6; i < LIBROS.length; i += 6) { escena.sincroniza(LIBROS.slice(0, i)); await espera(0); } // a trozos: la página responde mientras se montan
  enMarcha = true; escena.portadas(caras, puntos); escena.sincroniza(LIBROS); for (const l of LIBROS) if (originalDe(l)) puestas.set(l.id, claveRecorte(l)); ponLuz(); ordenar(orden, true); recordar(); escena.tapada = () => listaVista || fichaAbierta; await escena.preparar(); document.body.classList.add('entrando'); escena.arrancar(); // sin gastar gráfica cuando no se ve
  Promise.race([escena.entrado, espera(9000)]).then(async () => { entrando = false; document.body.classList.remove('entrando'); await escena.preparaLectura().catch(() => { }); cargaFotos(); nube.arranca(); almacen.listo.then(() => cola.corre()); }); // lo demás, cuando los libros ya están en su sitio
  $('bSube').onclick = () => escena.baldas(Math.ceil(balda - 0.05) - 1); $('bBaja').onclick = () => escena.baldas(Math.floor(balda + 0.05) + 1); document.body.classList.add('listo');
  const pf = $('pieFrase').style;
  const sigueEtiquetas = () => { requestAnimationFrame(sigueEtiquetas); const e = escena.etiqueta, p = escena.pieFrase; if (e) et.style.transform = `translate(${Math.round(Math.min(innerWidth - et.offsetWidth - 8, Math.max(8, e.x - et.offsetWidth / 2)))}px,${Math.round(e.y - et.offsetHeight - 8)}px)`; if (p) { pf.transform = `translate(${p.x}px,${p.y}px)`; pf.opacity = p.o; } };
  sigueEtiquetas();
  window.repisa = { abrir, cerrar, ordenar, luz, pasar };
} catch (err) { // sin WebGL: la biblioteca sigue siendo usable como lista
  console.error(err); enMarcha = true; entrando = false; cargaFotos(); nube.arranca(); almacen.listo.then(() => cola.corre()); ponLuz(); ordenar(orden, true); document.body.classList.add('listo'); lista(true);
}
