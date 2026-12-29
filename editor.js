// Ventana para añadir o editar un libro: se busca, se elige la edición y la cubierta se dibuja en directo.
import { MOTIVOS, portada, lomo, motivo, recorta, ajusta, ajustaCubierta, entera, ENC } from './portadas.js';
import { MUESTRA, CATS } from './datos.js';
import { local, limpio, semilla, porque, media, ESTADOS } from './almacen.js';
import * as catalogo from './catalogo.js';
import { colorDe } from './colores.js';
import { claveLibro } from './traer.js';

const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LETRAS = { literata: 'Clásica', bodoni: 'Elegante', anton: 'Rotunda', archivo: 'Moderna' };
const DIBUJOS = { quijote: 'Molino', moby: 'Cola de ballena', crimen: 'Escalera', karenina: 'Vías', cumbres: 'Colinas', swann: 'Concha', orgullo: 'Dos mitades', frankenstein: 'Costura', metamorfosis: 'Insecto', dorian: 'Retrato', alicia: 'Cerradura', dracula: 'Murciélago', leguas: 'Ojo de buey', meditaciones: 'Columna', seneca: 'Reloj de arena', zaratustra: 'Estrella', ensayos: 'Laberinto', etica: 'Balanza', guerra: 'Estandartes', machado: 'Camino', becquer: 'Golondrinas', lorca: 'Luna', whitman: 'Hierba', sueno: 'Ojo cerrado', walden: 'Lago', woolf: 'Puerta', darwin: 'Árbol' };
const COLORES = { '#d9452b': 'Bermellón', '#7c1f31': 'Burdeos', '#eda7b1': 'Rosa', '#ef7f2f': 'Naranja', '#c96a2c': 'Teja', '#e3a828': 'Mostaza', '#f0c531': 'Amarillo', '#9fb053': 'Hierba', '#2f6b4f': 'Verde', '#245b46': 'Pino', '#7fa6a0': 'Salvia', '#167a82': 'Petróleo', '#8ec3dc': 'Celeste', '#1f4e79': 'Marino', '#2a4fa3': 'Cobalto', '#a99bd3': 'Lila', '#4f2d55': 'Ciruela', '#1d1d21': 'Negro', '#5d6d72': 'Pizarra', '#ece3d0': 'Crudo' };
const TINTAS = Object.fromEntries(MUESTRA.map(l => [l.color, l.tinta]));
const hoy = () => { const h = new Date(); return [h.getFullYear(), h.getMonth() + 1, h.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const nuevoId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function abrirEditor({ libro, base, categorias, almacen, originalDe, aLienzo, alGuardar, alBorrar, alEjemplo, alImportar, alEscanear, primero, soloPortada }) {
  const d = $('editor'), edita = !!libro, borr = !edita && !base ? local.lee('borradorLibro', null) : null;
  const v = { titulo: '', autor: '', cat: '', pags: '', estado: 'leido', leido: hoy(), nota: 0, va: '', apunte: '', color: '', tinta: '', letra: '', motivo: '', isbn: '', cover: 0, obra: '', ...(borr || {}) };
  const src = libro || base; if (src) Object.assign(v, { titulo: src.titulo, autor: src.autor, cat: src.cat, pags: src.pags, color: src.color, tinta: src.tinta, letra: src.letra, motivo: src.motivo || src.id, isbn: src.isbn || '' });
  if (libro) Object.assign(v, { estado: libro.estado, leido: libro.leido || '', nota: libro.nota, va: libro.leyendo > 0.001 ? Math.round(libro.leyendo * libro.pags) : '', apunte: libro.apunte });
  let enc = { ...ENC, ...(src?.encuadre || {}) }, foto = src ? originalDe(src) : null, fotoNueva = !!base && !!foto, ocupado = false, quitada = false, colorMano = false, eds = [], buscando = !libro && !base && !borr?.titulo;
  const fin = new AbortController(); let turno = 0; // lo que llegue tarde de una búsqueda anterior se ignora
  const auto = { color: !v.color, letra: !v.letra, motivo: !v.motivo };
  const azar = h => { const c = Object.keys(COLORES), l = Object.keys(LETRAS), m = Object.keys(DIBUJOS); if (auto.color) { v.color = c[h % c.length]; v.tinta = TINTAS[v.color] || '#f3f1ea'; } if (auto.letra) v.letra = l[(h >>> 5) % 4]; if (auto.motivo) v.motivo = m[(h >>> 8) % m.length]; };

  d.innerHTML = `<form method="dialog" novalidate><header><h2 id="edT" tabindex="-1">${soloPortada ? 'Cambiar portada' : edita ? 'Editar libro' : 'Añadir un libro'}</h2>${edita || base ? '' : '<button type="button" id="edOtro">Buscar otro</button>'}<button type="button" id="edX" aria-label="Cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button></header>
  <section id="edBuscar"><label for="bq">Título, autor o ISBN</label><input id="bq" type="search" maxlength="160" autocomplete="off" enterkeyhint="search"><p class="ayuda" id="bEstado" role="status">Escribe unas palabras y toca tu libro para colocarlo en la estantería.</p>${primero ? '<p class="ayuda">Con tu primer libro, los de ejemplo desaparecen.</p>' : ''}<div class="grupo" id="bEstados" role="group" aria-label="Añadirlo como">${['leido', 'leyendo', 'quiero'].map(k => `<button type="button" data-como="${k}" aria-pressed="${k === 'leido'}">${ESTADOS[k]}</button>`).join('')}</div><div id="bRes"></div>
    ${alEscanear ? '<div class="bEscanea"><p>¿Has subrayado algo en papel?</p><button type="button" id="bEscanea">Escanear subrayados</button></div>' : ''}<div class="bPie"><button type="button" id="bMano">Añadirlo a mano</button><button type="button" id="bTraer">Traer mi biblioteca de Goodreads</button></div><p class="ayuda creditos">Datos y portadas de <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>.</p></section>
  <div class="edCuerpo"><div class="edVista"><div class="edLibro"><canvas id="edLomo"></canvas><canvas id="edCara" role="img" aria-label="Vista previa de la cubierta"></canvas></div>
    <div id="edAjuste" hidden><p class="ayuda">Arrastra la foto para colocarla.</p><label for="eZoom">Tamaño</label><input id="eZoom" type="range" min="0" max="100" step="0.5"><div class="cambio"><button type="button" id="edLlena">Rellenar</button><button type="button" id="edEntera">Foto entera</button></div></div>
    <div id="edFotos"><div class="cambio"><label class="boton"><span id="edFotoT">Usar una foto</span><input id="eFoto" class="oculto" type="file" accept="image/*"></label><button type="button" id="edSinFoto">Quitar la foto</button></div>
    <button type="button" id="edBusca">Buscar la portada original</button><p class="ayuda" id="edFotoE" role="status"></p><p class="ayuda">También puedes pegar una imagen con Ctrl+V (Cmd+V en Mac).</p></div>
    <button type="button" id="edAzar">Probar otra cubierta</button></div>
  <div class="edCampos">
    <div class="campo" id="edEds" hidden><span id="edEdsT">Elige la portada de tu edición</span><div class="tira" role="group" aria-labelledby="edEdsT"></div></div>
    <div class="campo"><label for="eTitulo">Título</label><div class="conBoton"><input id="eTitulo" maxlength="160" autocomplete="off" value="${esc(v.titulo)}"></div><p class="falta" id="edFalta" role="alert" hidden>Escribe el título del libro.</p></div>
    <div class="campo"><label for="eAutor">Autor o autora</label><input id="eAutor" maxlength="120" autocomplete="off" value="${esc(v.autor)}"></div>
    <div class="dos"><div class="campo"><label for="eCat">Categoría</label><input id="eCat" maxlength="40" list="edCats" autocomplete="off" value="${esc(v.cat)}"><datalist id="edCats">${[...new Set([...CATS, ...categorias])].map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div class="campo"><label for="ePags">Páginas</label><input id="ePags" inputmode="numeric" maxlength="4" value="${esc(v.pags)}"></div></div>
    <div class="campo"><span id="edEst">Estado</span><div class="grupo" id="eEstado" role="group" aria-labelledby="edEst">${Object.entries(ESTADOS).map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join('')}</div></div>
    <div class="dos" id="edLeido"><div class="campo" id="edFecha"><label for="eLeido">Lo terminé el</label><input id="eLeido" type="date" value="${esc(v.leido)}"></div>
      <div class="campo" id="edLeyendo"><label for="eVa" id="edVaT"></label><input id="eVa" inputmode="numeric" maxlength="4" value="${esc(v.va)}"></div>
      <div class="campo" id="edValora"><label for="eNota">Valoración</label><div class="estrellas"><input id="eNota" type="range" min="0" max="5" step="0.5" value="${v.nota}"><span id="eNotaT" aria-hidden="true"></span></div></div></div>
    <div class="campo"><label for="eApunte">Mi nota</label><textarea id="eApunte" maxlength="4000" rows="3">${esc(v.apunte)}</textarea></div>
    <fieldset id="edDiseno"><legend>Cubierta</legend>
      <div class="colores" role="group" aria-label="Color">${Object.entries(COLORES).map(([c, n]) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
      <div class="dibujos" role="group" aria-label="Ilustración">${Object.entries(DIBUJOS).map(([k, n]) => `<button type="button" data-m="${k}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
      <div class="grupo" id="eLetra" role="group" aria-label="Letra">${Object.entries(LETRAS).map(([k, n]) => `<button type="button" data-v="${k}">${n}</button>`).join('')}</div></fieldset>
  </div></div>
  <footer>${edita && !soloPortada ? '<div id="edZona"><button type="button" id="edBorra">Borrar libro</button></div>' : `<p class="ayuda">${primero && !soloPortada ? 'Al guardar tu primer libro, los de ejemplo desaparecen.' : ''}</p>`}<p class="falta" id="edError" role="alert"></p><button id="edGuarda">${edita ? 'Guardar cambios' : 'Guardar libro'}</button></footer></form>`;

  const pinta = () => {
    const l = { ...v, estado: v.estado, titulo: v.titulo.trim() || 'Título', autor: v.autor.trim() || (v.titulo ? '' : 'Autor o autora') }, t = limpio(libro?.id || base?.id || 'x', { ...v, pags: v.pags || 250 }), th = 0.17 + t.pags / 1250 * 0.5 + 0.09;
    const c = foto ? recorta(foto, enc, v.color) : portada(l, 0.69, 1), o = lomo(l, th, 2.15), A = $('edCara'), B = $('edLomo'); A.width = c.width; A.height = c.height; A.getContext('2d').drawImage(c, 0, 0); B.width = o.width; B.height = o.height; B.getContext('2d').drawImage(o, 0, 0); B.style.width = th / 2.15 * 100 / (th / 2.15 + 0.69) + '%'; A.style.width = 69 / (th / 2.15 + 0.69) + '%';
    const p = (s, f) => d.querySelectorAll(s).forEach(b => b.setAttribute('aria-pressed', f(b))); p('[data-c]', b => b.dataset.c === v.color); p('[data-m]', b => b.dataset.m === v.motivo); p('#eLetra button', b => b.dataset.v === v.letra); p('#eEstado button', b => b.dataset.v === v.estado); p('.tira button', b => eds[b.dataset.e]?.cover === v.cover);
    $('edFecha').hidden = v.estado !== 'leido'; $('edLeyendo').hidden = v.estado !== 'leyendo' && v.estado !== 'abandonado'; $('edValora').hidden = v.estado !== 'leido' && v.estado !== 'abandonado'; $('edLeido').hidden = v.estado === 'quiero'; $('edVaT').textContent = v.estado === 'leyendo' ? 'Voy por la página' : 'Lo dejé en la página';
    const nt = v.nota ? String(v.nota).replace('.', ',') + ' de 5' : 'Sin valorar'; $('eNota').value = v.nota; $('eNota').style.setProperty('--n', v.nota / 5); $('eNota').setAttribute('aria-valuetext', nt); $('eNotaT').textContent = nt; $('edSinFoto').hidden = !foto; $('edAzar').hidden = !!foto || !!libro?.ejemplo; $('edAjuste').hidden = !foto; $('edFotoT').textContent = foto ? 'Cambiar la foto' : 'Usar una foto';
    $('edCara').classList.toggle('mueve', !!foto); $('edCara').tabIndex = foto ? 0 : -1; $('edCara').setAttribute('aria-label', foto ? 'Cubierta con tu foto. Usa las flechas para moverla.' : 'Vista previa de la cubierta');
    if (foto) { const m = entera(foto); $('eZoom').value = Math.log(enc.z / m) / Math.log(5 / m) * 100; }
    d.classList.toggle('buscando', buscando); $('edBusca').hidden = eds.length > 0;
  };
  let tintaPrevia = ''; const dibujos = () => { const k = v.color + v.tinta; if (k === tintaPrevia) return; tintaPrevia = k; d.querySelectorAll('[data-m]').forEach(b => b.replaceChildren(motivo(b.dataset.m, v.tinta, v.color))); };
  const todo = () => { if (auto.color || auto.letra || auto.motivo) azar(semilla(v.titulo.trim().toLowerCase() || 'repisa')); dibujos(); pinta(); };
  const lee = () => { v.titulo = $('eTitulo').value; v.autor = $('eAutor').value; v.cat = $('eCat').value; v.pags = $('ePags').value.replace(/\D/g, ''); v.leido = $('eLeido').value; v.va = $('eVa').value.replace(/\D/g, ''); v.apunte = $('eApunte').value; };
  const borrador = () => { if (!edita && !base) local.pon('borradorLibro', { ...v, ...(auto.color && { color: '' }), ...(auto.letra && { letra: '' }), ...(auto.motivo && { motivo: '' }) }); };
  const error = t => { $('edError').textContent = t; };

  const huella = () => JSON.stringify([{ ...v, obra: '' }, enc, !!foto, fotoNueva]);
  const pon = f => { foto = f; fotoNueva = true; quitada = false; enc = { ...ENC }; error(''); if (!colorMano) { Object.assign(v, colorDe(f)); auto.color = false; } dibujos(); pinta(); };
  const lienzoDe = async archivo => { const u = URL.createObjectURL(archivo); try { return await aLienzo(u); } finally { URL.revokeObjectURL(u); } };
  const usa = async archivo => { const mio = ++turno; try { const f = await lienzoDe(archivo); if (mio !== turno || !d.open) return; v.cover = 0; $('edFotoE').textContent = ''; pon(f); $('edAjuste').scrollIntoView({ block: 'nearest' }); } catch { error('Ese archivo no se puede abrir como imagen. Prueba con un JPG o un PNG.'); } };
  d.usa = usa;
  // Portada de Open Library. Si se guarda antes de que llegue, la cola de portadas la termina de traer.
  const usaCover = async id => {
    const mio = ++turno; v.cover = id; $('edFotoE').textContent = 'Trayendo la portada'; pinta();
    try { const b = await catalogo.imagen(id, fin.signal); if (mio !== turno || !d.open) return; if (!b) throw 0; const f = ajustaCubierta(await lienzoDe(b)); if (mio !== turno || !d.open) return; pon(f); $('edFotoE').textContent = ''; borrador(); }
    catch (x) { if (x?.code === 'anulada' || mio !== turno || !d.open) return; $('edFotoE').textContent = x?.code === 'catalogo' ? 'La portada no ha llegado. Puedes guardar igualmente y la traeré después.' : 'Esa portada no se puede usar. Prueba con otra.'; if (x?.code !== 'catalogo') { v.cover = 0; pinta(); } }
  };
  const ponEds = lista => { const vistas = new Set(eds.map(e => e.cover)); for (const e of lista) if (e.cover && !vistas.has(e.cover)) { vistas.add(e.cover); eds.push(e); } eds = eds.slice(0, 24); if (!$('edEds')) return; $('edEds').hidden = eds.length < (soloPortada || edita ? 1 : 2);
    d.querySelector('.tira').innerHTML = eds.map((e, i) => { const t = [e.editorial, e.anio, e.pags && e.pags + ' páginas'].filter(Boolean).join(', ') || 'Otra edición'; return `<button type="button" data-e="${i}" aria-label="${esc(t)}" title="${esc(t)}"><img src="${catalogo.urlPortadaOL(e.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`; }).join(''); pinta(); };
  d.addEventListener('error', e => { const b = e.target.closest?.('.tira button,.bLibro'); if (b && e.target.tagName === 'IMG') if (b.matches('.tira button')) b.remove(); else if (!e.target.dataset.mal) { e.target.dataset.mal = 1; e.target.src = dibujada(hallados[b.dataset.r]); } }, { capture: true, signal: fin.signal });
  const masEds = async obra => { try { ponEds(await catalogo.ediciones(obra, fin.signal)); } catch { } };
  async function buscaPortada() { // para un libro que ya tiene título
    lee(); if (!v.titulo.trim()) { $('edFalta').hidden = false; return $('eTitulo').focus(); } const b = $('edBusca'); b.disabled = true; b.textContent = 'Buscando';
    try { const rs = (await catalogo.buscar(`${v.titulo} ${v.autor}`, fin.signal)).filter(r => r.cover); ponEds(rs.filter(r => r.cubre > 0.7)); if (!eds.length) $('edFotoE').textContent = 'No he encontrado su portada. Puedes pegar una imagen o usar una foto.'; else if (rs[0]) masEds(rs[0].obra); }
    catch (x) { if (x?.code === 'anulada') return; $('edFotoE').textContent = 'Open Library no responde ahora. Vuelve a intentarlo en un momento.'; }
    if ($('edBusca')) { b.disabled = false; b.textContent = 'Buscar la portada original'; }
  }
  const mueve = (dx, dy) => { const k = Math.max(640 / foto.width, 928 / foto.height) * enc.z; enc = ajusta(foto, { x: enc.x - dx * 640 / (foto.width * k), y: enc.y - dy * 928 / (foto.height * k), z: enc.z }); pinta(); };
  d.recibe = (datos, e, soltada) => { if (!almacen.puedeSubir() && !libro?.ejemplo) return; const f = [...datos.files].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); usa(f); } else if (soltada) error('El navegador no ha dejado pasar esa imagen. Cópiala y pégala aquí.'); };
  d.ondrop = e => { e.preventDefault(); d.recibe(e.dataTransfer, e, true); };
  // ---------- buscar el libro ----------
  let hallados = [], reloj = 0, busca = null;
  const dibujada = l => { const h = semilla(l.titulo.trim().toLowerCase()), color = Object.keys(COLORES)[h % 20]; return portada({ ...l, color, tinta: TINTAS[color] || '#f3f1ea', letra: Object.keys(LETRAS)[(h >>> 5) % 4], motivo: Object.keys(DIBUJOS)[(h >>> 8) % Object.keys(DIBUJOS).length] }, 0.69, 1, 320).toDataURL('image/jpeg', 0.85); };
  const diBusca = t => { $('bEstado').textContent = t; };
  async function buscarLibros() {
    const q = $('bq').value.trim(); busca?.abort(); if (q.length < 3) { hallados = []; $('bRes').replaceChildren(); return diBusca('Escribe unas palabras y toca tu libro para colocarlo en la estantería.'); }
    const mia = busca = new AbortController(); fin.signal.addEventListener('abort', () => mia.abort()); diBusca('Buscando'); $('bRes').classList.add('espera'); if (!hallados.length) $('bRes').innerHTML = '<span class="hueco"></span>'.repeat(4);
    try { const r = await catalogo.buscar(q, mia.signal); if (mia !== busca || !$('bRes')) return; hallados = r;
      $('bRes').innerHTML = r.map((l, i) => `<button type="button" class="bLibro" data-r="${i}"><span class="bCara"><img src="${l.cover ? catalogo.urlPortadaOL(l.cover) : dibujada(l)}" alt="" referrerpolicy="no-referrer"></span><b>${esc(l.titulo)}</b><span>${esc(l.autor || 'Autor desconocido')}</span></button>`).join('');
      diBusca(r.length ? '' : 'No lo encuentro. Prueba con menos palabras o añádelo a mano.'); }
    catch (x) { if (x?.code === 'anulada' || !$('bRes')) return; $('bRes').replaceChildren(); diBusca('Open Library no responde ahora. Vuelve a intentarlo o añade el libro a mano.'); }
    if (mia === busca) $('bRes')?.classList.remove('espera');
  }
  const pasaA = b => { buscando = b; todo(); d.querySelector('.edCuerpo').scrollTop = 0; $(b ? 'bq' : 'eTitulo').focus(); };
  // Un toque y a la balda: la portada llega después y los detalles se editan cuando se quiera
  let como = 'leido';
  async function coloca(l) {
    if (ocupado) return; if ([...almacen.libros.values()].some(x => claveLibro(x) === claveLibro(l))) return diBusca(`Ya tienes ${l.titulo}. Si es otra edición, añádela a mano.`);
    ocupado = true; const id = nuevoId(); Object.assign(auto, { color: true, letra: true, motivo: true }); azar(semilla(l.titulo.trim().toLowerCase()));
    try { await alGuardar(limpio(id, { titulo: l.titulo.slice(0, 160), autor: l.autor.slice(0, 120), cat: catalogo.categoria(l.temas), pags: l.pags || 250, color: v.color, tinta: v.tinta, letra: v.letra, motivo: v.motivo, apunte: '', estado: como, leido: null, nota: 0, leyendo: como === 'leyendo' ? 0.001 : 0, isbn: l.isbn, pide: l.cover ? 'id:' + l.cover : '', portadaId: '', frases: [], creado: Date.now() }), null, null, true); d.close(); }
    catch (x) { diBusca(porque(x)); } ocupado = false;
  }
  const estrella = $('eNota'); // medias estrellas: media por cada mitad pulsada, y repetir la misma la quita
  const valor = e => { const r = estrella.getBoundingClientRect(); return media(Math.max(0.5, Math.ceil((e.clientX - r.left) / r.width * 10) / 2)); }; let previa = null;
  estrella.onpointerdown = e => { e.preventDefault(); estrella.focus({ focusVisible: false }); previa = v.nota; v.nota = valor(e); if (v.nota === previa) v.nota = 0; estrella.setPointerCapture(e.pointerId); pinta(); borrador(); };
  estrella.onpointermove = e => { if (previa !== null && e.buttons && valor(e) !== v.nota && Math.abs(e.movementX) > 0) { v.nota = valor(e); pinta(); borrador(); } }; estrella.onpointerup = estrella.onpointercancel = () => { previa = null; };
  const cara = $('edCara'); let punto = null;
  cara.onpointerdown = e => { if (foto) { punto = [e.clientX, e.clientY]; cara.setPointerCapture(e.pointerId); } };
  cara.onpointermove = e => { if (!punto) return; const r = cara.getBoundingClientRect(); mueve((e.clientX - punto[0]) / r.width, (e.clientY - punto[1]) / r.height); punto = [e.clientX, e.clientY]; };
  cara.onpointerup = cara.onpointercancel = () => { punto = null; };
  cara.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m && foto) { e.preventDefault(); mueve(m[0] * 0.02, m[1] * 0.02); } };

  d.oninput = e => { if (e.target.id === 'eFoto') return; if (e.target.id === 'bq') { clearTimeout(reloj); reloj = setTimeout(buscarLibros, 350); return; } if (e.target.id === 'eNota') { v.nota = media(e.target.value); pinta(); return borrador(); } if (e.target.id === 'eZoom') { const m = entera(foto); enc = ajusta(foto, { ...enc, z: m * (5 / m) ** (e.target.value / 100) }); return pinta(); } lee(); $('edFalta').hidden = true; todo(); borrador(); };
  d.onchange = async e => { if (e.target.id !== 'eFoto' || !e.target.files[0]) return; const f = e.target.files[0]; await usa(f); e.target.value = ''; };
  d.onclick = async e => {
    if (e.target === d) return d.salir(); const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'edX') return d.salir();
    if (b.dataset.r) return coloca(hallados[b.dataset.r]); if (b.dataset.como) { como = b.dataset.como; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    if (b.id === 'bMano') { if (!$('eTitulo').value) { $('eTitulo').value = catalogo.isbnDe($('bq').value) ? '' : $('bq').value.trim(); lee(); } return pasaA(false); }
    if (b.id === 'bEscanea') { d.close(); return alEscanear(); }
    if (b.id === 'bTraer') { d.close(); return alImportar(); }
    if (b.id === 'edOtro') return pasaA(true);
    if (b.id === 'edBusca') return buscaPortada();
    if (b.dataset.e) { const e = eds[b.dataset.e]; if (e.pags && !soloPortada) $('ePags').value = e.pags; if (e.isbn) v.isbn = e.isbn; lee(); usaCover(e.cover); return borrador(); }
    if (b.dataset.c) { v.color = b.dataset.c; v.tinta = TINTAS[v.color] || '#f3f1ea'; auto.color = false; colorMano = true; }
    if (b.dataset.m) { v.motivo = b.dataset.m; auto.motivo = false; }
    if (b.parentElement.id === 'eLetra') { v.letra = b.dataset.v; auto.letra = false; }
    if (b.parentElement.id === 'eEstado') v.estado = b.dataset.v;
    if (b.id === 'edAzar') { auto.color = auto.letra = auto.motivo = true; azar(Math.random() * 2 ** 31 | 0); auto.color = auto.letra = auto.motivo = false; }
    if (b.id === 'edLlena') { enc = { ...ENC }; return pinta(); }
    if (b.id === 'edEntera') { enc = { ...ENC, z: entera(foto) }; return pinta(); }
    if (b.id === 'edSinFoto') { foto = null; fotoNueva = false; quitada = true; v.cover = 0; turno++; $('edFotoE').textContent = ''; }
    if (b.id === 'edBorra') { $('edZona').innerHTML = `<span>¿Borrar el libro y ${libro.frases.length === 1 ? 'su frase' : 'sus ' + libro.frases.length + ' frases'}?</span><button type="button" id="edSi">Sí, borrar</button><button type="button" id="edNo">Cancelar</button>`; $('edNo').focus(); return; }
    if (b.id === 'edNo') { $('edZona').innerHTML = '<button type="button" id="edBorra">Borrar libro</button>'; return; }
    if (b.id === 'edSi') { if (ocupado) return; ocupado = true; try { await almacen.borrarLibro(libro.id); d.close(); alBorrar(libro); } catch (x) { error(porque(x)); } ocupado = false; return; }
    if (b.type === 'button') { todo(); borrador(); }
  };
  d.onsubmit = async e => {
    e.preventDefault(); if (buscando) { clearTimeout(reloj); return hallados.length && !$('bRes').classList.contains('espera') ? d.querySelector('.bLibro').focus() : buscarLibros(); } lee(); if (ocupado) return; if (!v.titulo.trim()) { $('edFalta').hidden = false; return $('eTitulo').focus(); }
    if (libro?.ejemplo) { alEjemplo(libro, foto && recorta(foto, enc, libro.color)); return d.close(); }
    ocupado = true; error(''); $('edGuarda').disabled = true; $('edGuarda').textContent = 'Guardando'; const id = libro?.id || nuevoId(), pags = +v.pags || 250;
    try {
      const vieja = libro?.portadaId || ''; let portadaId = quitada ? '' : vieja; // si la foto aún no ha cargado, se conserva
      if (fotoNueva && foto) portadaId = await almacen.subirPortada(foto);
      const pideC = v.cover && !fotoNueva ? (colorMano ? 'fijo:' : 'id:') + v.cover : fotoNueva || quitada ? '' : libro?.pide || '';
      const nuevo = limpio(id, { ...(libro || { frases: base?.frases.filter(f => f.id) || [], creado: Date.now() }), titulo: v.titulo.trim(), autor: v.autor.trim(), cat: v.cat.trim(), pags, color: v.color, tinta: v.tinta, letra: v.letra, motivo: v.motivo, apunte: v.apunte.trim(), estado: v.estado, leido: v.leido, nota: v.nota, leyendo: +v.va ? Math.min(1, +v.va / pags) : 0, isbn: v.isbn, pide: pideC, portadaId, encuadre: foto ? (enc.x === 0.5 && enc.y === 0.5 && enc.z === 1 ? null : enc) : portadaId ? libro.encuadre : null });
      await alGuardar(nuevo, foto, base); if (vieja && vieja !== portadaId) almacen.borrarPortada(vieja);
      if (!edita && !base) local.pon('borradorLibro', null); d.close();
    } catch (x) { error(porque(x)); }
    ocupado = false; if ($('edGuarda')) { $('edGuarda').disabled = false; $('edGuarda').textContent = edita ? 'Guardar cambios' : 'Guardar libro'; }
  };

  todo(); d.classList.toggle('soloPortada', !!soloPortada); d.classList.toggle('deEjemplo', !!libro?.ejemplo); d.classList.remove('traer'); d.showModal(); if (soloPortada) { $('edT').focus(); if (v.titulo) buscaPortada(); } else $(buscando ? 'bq' : 'eTitulo').focus();
  if (!edita && !base && v.cover) { usaCover(v.cover); if (v.obra) masEds(v.obra); } d.addEventListener('close', () => { fin.abort(); clearTimeout(reloj); }, { once: true });
  lee(); const inicio = huella(); d.oncancel = e => { if (e.target === d && !puedeSalir()) e.preventDefault(); };
  let avisado = false; function puedeSalir() { // un libro nuevo guarda borrador; los cambios en uno existente, no
    lee(); if (!libro && !base || avisado || huella() === inicio) return true; avisado = true; error('Tienes cambios sin guardar. Cierra otra vez para descartarlos.'); return false; }
  d.salir = () => { if (puedeSalir()) d.close(); };
}

addEventListener('paste', e => { const d = $('editor'); if (d.open) d.recibe?.(e.clipboardData, e); });
