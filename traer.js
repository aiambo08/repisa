// Traer una biblioteca de Goodreads, y completar después las portadas que faltan sin parar la página.
import { ESTADOS, media, semilla } from './almacen.js';
import * as catalogo from './catalogo.js';
import { colorDe } from './colores.js';
import { MUESTRA } from './datos.js';
import { ajustaCubierta } from './portadas.js';

export function leeCSV(t) {
  const filas = []; let fila = [], campo = '', dentro = false; t = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (dentro) { if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else dentro = false; } else campo += c; }
    else if (c === '"') dentro = true; else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; fila.push(campo); campo = ''; if (fila.length > 1 || fila[0]) filas.push(fila); fila = []; } else campo += c; }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); } return filas;
}
const deHTML = h => new DOMParser().parseFromString(String(h || '').replace(/<br\s*\/?>|<\/p>/gi, '\n'), 'text/html').body.textContent.replace(/\n{3,}/g, '\n\n').trim();
const diaDe = t => { const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(String(t || '').trim()); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null; };
const EST = { read: 'leido', 'currently-reading': 'leyendo', 'to-read': 'quiero' }, DEJADO = /^(did-?not-?finish(ed)?|dnf|abandoned|abandonad[oa]s?|unfinished|gave-up)$/i;
const NOGENERO = /^(favou?rites?|favorit[oa]s?|owned|my-books|kindle|e-?books?|audio-?books?|audible|library|wish-?list|re-?read|\d{4}.*|.*challenge.*|.*reto.*|to-.*|read-.*)$/i;
export const claveLibro = l => catalogo.liso(l.titulo.replace(/\s*\(.*\)$/, '')) + '|' + catalogo.liso(l.autor).split(' ').at(-1);

export function deGoodreads(texto) {
  const [cab, ...filas] = leeCSV(texto); if (!cab || !['Title', 'Author', 'Exclusive Shelf'].every(c => cab.includes(c))) return null;
  const col = Object.fromEntries(cab.map((c, i) => [c.trim(), i])), ahora = Date.now();
  return filas.map((f, i) => {
    const v = c => (f[col[c]] ?? '').trim(), titulo = v('Title').replace(/\s*\([^()]*#[^()]*\)$/, '').trim(); if (!titulo) return null;
    const baldas = v('Bookshelves').split(',').map(s => s.trim()).filter(Boolean), ex = v('Exclusive Shelf');
    const estado = [ex, ...baldas].some(b => DEJADO.test(b)) ? 'abandonado' : EST[ex] || (diaDe(v('Date Read')) || +v('Read Count') > 0 ? 'leido' : 'quiero');
    const g = baldas.find(b => !(b in EST) && !DEJADO.test(b) && !NOGENERO.test(b)), isbn = catalogo.isbnDe(v('ISBN13')) || catalogo.isbnDe(v('ISBN')), privadas = deHTML(v('Private Notes'));
    const n = /^\d+$/.test(v('Book Id')) ? v('Book Id') : semilla(titulo + v('Author')).toString(36), m = MUESTRA[semilla(titulo) % MUESTRA.length];
    return { id: 'g' + n, titulo, autor: v('Author').replace(/\s+/g, ' '), cat: g ? (g[0].toUpperCase() + g.slice(1)).replace(/[-_]+/g, ' ') : '', pags: +v('Number of Pages') || 0, estado, leido: diaDe(v('Date Read')), nota: media(v('My Rating')),
      leyendo: 0, apunte: [deHTML(v('My Review')), privadas].filter(Boolean).join('\n\n'), isbn, pide: 'buscar', creado: (Date.parse(diaDe(v('Date Added')) || '') || ahora) + i, color: m.color, tinta: m.tinta, letra: m.letra, motivo: MUESTRA[semilla(titulo + 'm') % MUESTRA.length].id, frases: [] };
  }).filter(Boolean);
}

const n = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
export function abrirTraer({ almacen, alTraer }) {
  const d = document.getElementById('editor'), $ = i => document.getElementById(i); let libros = null, ocupado = false;
  d.className = 'traer'; d.recibe = null; d.oncancel = d.oninput = null; d.salir = () => { if (!ocupado) d.close(); };
  d.innerHTML = `<form method="dialog" novalidate><header><h2 id="edT" tabindex="-1">Traer tu biblioteca de Goodreads</h2><button type="button" id="edX" aria-label="Cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button></header>
  <div class="trCuerpo"><ol><li>En un ordenador, abre <a href="https://www.goodreads.com/review/import" target="_blank" rel="noopener">la página de exportación de Goodreads</a> y pulsa Export Library.</li><li>Cuando esté lista, descarga el archivo.</li><li>Elígelo aquí o suéltalo en esta ventana.</li></ol>
  <label class="boton" id="trElige">Elegir el archivo<input id="trArchivo" class="oculto" type="file" accept=".csv,text/csv"></label><div id="trResumen" role="status"></div></div>
  <footer><p class="ayuda">El archivo se lee en tu navegador. Para las portadas, se consulta cada libro en Open Library.</p><p class="falta" id="edError" role="alert"></p><button id="edGuarda" hidden>Traer libros</button></footer></form>`;
  const cuantos = () => { const quiero = $('trQuiero')?.checked ?? true, ls = libros.filter(l => quiero || l.estado !== 'quiero'); $('edGuarda').textContent = `Traer ${n(ls.length, 'libro', 'libros')}`; $('edGuarda').disabled = !ls.length; return ls; };
  const lee = async archivo => {
    $('edError').textContent = ''; $('trResumen').replaceChildren(); $('edGuarda').hidden = true; let ls = null; try { ls = deGoodreads(await archivo.text()); } catch { }
    if (!ls) { $('edError').textContent = 'Ese archivo no es una exportación de Goodreads. Suele llamarse goodreads_library_export.csv.'; return; }
    const ya = new Set([...almacen.libros.values()].map(claveLibro)), vistos = new Set(); libros = ls.filter(l => { const k = claveLibro(l); if (almacen.libros.has(l.id) || ya.has(k) || vistos.has(k)) return false; vistos.add(k); return true; });
    const c = e => libros.filter(l => l.estado === e).length, rep = ls.length - libros.length;
    $('trResumen').innerHTML = `<p class="grandeTxt">${libros.length ? `Hay ${n(libros.length, 'libro nuevo', 'libros nuevos')}` : 'No hay libros nuevos'}</p><ul>${Object.keys(ESTADOS).filter(c).map(e => `<li><b>${c(e)}</b> ${{ leido: c(e) === 1 ? 'leído' : 'leídos', leyendo: 'a medias', quiero: 'por leer', abandonado: c(e) === 1 ? 'abandonado' : 'abandonados' }[e]}</li>`).join('')}</ul>${rep ? `<p class="ayuda">${rep === 1 ? 'Uno ya estaba o se repite, y no se toca.' : `${rep} ya estaban o se repiten, y no se tocan.`}</p>` : ''}${c('quiero') && c('quiero') < libros.length ? `<label class="marca"><input type="checkbox" id="trQuiero" checked> ${c('quiero') === 1 ? 'Traer también el que está por leer' : `Traer también los ${c('quiero')} por leer`}</label>` : ''}`;
    if (libros.length) { $('edGuarda').hidden = false; cuantos(); $('edGuarda').focus({ focusVisible: false }); }
  };
  d.onchange = e => { if (e.target.id === 'trArchivo' && e.target.files[0]) { lee(e.target.files[0]); e.target.value = ''; } if (e.target.id === 'trQuiero') cuantos(); };
  d.ondrop = e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) lee(f); };
  d.onclick = e => { if (e.target === d || e.target.closest('#edX')) d.salir(); };
  d.onsubmit = async e => { e.preventDefault(); if (!libros || ocupado) return; ocupado = true; const b = $('edGuarda'), ls = cuantos(); b.disabled = true; b.textContent = 'Colocando los libros';
    try { await alTraer(ls); d.close(); } catch (x) { $('edError').textContent = x?.name === 'QuotaExceededError' ? 'No caben todos en este navegador.' : 'No se han podido guardar. Vuelve a intentarlo.'; cuantos(); } ocupado = false; };
  if (!d.open) d.showModal(); $('edT').focus();
}

// Cola de portadas: trabaja de fondo, por tandas, y sigue donde lo dejó al volver a abrir la página.
export function crearCola({ almacen, aLienzo, alAvance }) {
  const st = { total: 0, hechas: 0, activa: false, sinRed: false }, saltados = new Set();
  const faltan = () => [...almacen.libros.values()].filter(l => l.pide && !saltados.has(l.id) && !(almacen.ajenos.get(l.id) > Date.now()));
  async function una(l, datos) {
    const fijo = l.pide.startsWith('fijo:'), cambio = { pide: '' }; let c = +l.pide.split(':')[1] || datos?.cover || 0;
    if (!c && l.pide === 'buscar') { const h = await catalogo.encuentra(l.titulo, l.autor); if (h) { c = h.cover; datos = { pags: h.pags, ...datos, temas: datos?.temas?.length ? datos.temas : h.temas }; } }
    if (datos?.temas?.length && l.cat === 'Sin categoría') cambio.cat = catalogo.categoria(datos.temas) || l.cat;
    if (datos?.pags && l.pags === 250) cambio.pags = datos.pags;
    const b = c && await catalogo.imagen(c); if (b) { const u = URL.createObjectURL(b); try { const f = ajustaCubierta(await aLienzo(u)); cambio.foto = f; if (!fijo) Object.assign(cambio, colorDe(f)); } catch { } finally { URL.revokeObjectURL(u); } }
    return cambio;
  }
  async function corre() {
    if (st.activa || almacen.modo !== 'propia') return; let ls = faltan(); if (!ls.length) return; st.activa = true; st.sinRed = false; st.total = ls.length; st.hechas = 0; alAvance(st);
    while ((ls = faltan()).length) {
      const tanda = ls.slice(0, 12), cambios = new Map(); let fallos = 0, isbn = {};
      try { isbn = await catalogo.porIsbn(tanda.filter(l => l.pide === 'buscar' && l.isbn).map(l => l.isbn)); } catch { fallos++; }
      const cola = [...tanda]; await Promise.all([1, 2, 3].map(async () => { for (let l; (l = cola.shift());) { try { cambios.set(l.id, await una(l, isbn[l.isbn])); } catch { fallos++; saltados.add(l.id); } } }));
      const nuevos = []; for (const [id, { foto, ...c }] of cambios) { const a = almacen.libros.get(id); if (!a?.pide) continue; // se borró o se le puso otra portada mientras tanto
        if (foto) try { c.portadaId = await almacen.subirPortada(foto); } catch { fallos++; saltados.add(id); continue; } nuevos.push({ ...a, ...c }); }
      if (nuevos.length) try { await almacen.guardarVarios(nuevos); } catch { nuevos.forEach(l => saltados.add(l.id)); }
      st.hechas += tanda.length; st.total = Math.max(st.total, st.hechas + faltan().length); alAvance(st);
      if (fallos >= tanda.length) { st.sinRed = true; break; } // no hay conexión: se deja para luego
    }
    st.activa = false; alAvance(st);
  }
  addEventListener('online', () => { saltados.clear(); corre(); });
  return Object.assign(st, { corre });
}
