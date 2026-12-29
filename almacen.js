// Los libros viven en este navegador (IndexedDB): fichas, ajustes y fotos de portada.
import { MOTIVOS, F } from './portadas.js';

const CLAVE = 'repisa.';
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(CLAVE + k)) ?? d; } catch { return d; } };
const pon = (k, v) => { try { localStorage.setItem(CLAVE + k, JSON.stringify(v)); return true; } catch { return false; } };
export const local = { lee, pon };

const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
const dia = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
const color = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
export const semilla = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const ESTADOS = { leido: 'Leído', leyendo: 'Leyendo ahora', quiero: 'Quiero leer', abandonado: 'Abandonado' };
export const media = n => Math.min(5, Math.max(0, Math.round((+n || 0) * 2) / 2)); // valoraciones de media en media estrella
// Lo guardado se trata como datos ajenos: tipos y límites comprobados al leer.
export function limpio(id, d) {
  const pags = Math.min(5000, Math.max(1, Math.round(+d.pags) || 250)), h = semilla(id), va = d.leyendo > 0 ? Math.min(1, +d.leyendo) : 0;
  const estado = Object.hasOwn(ESTADOS, d.estado || '') ? d.estado : va && !dia(d.leido) ? 'leyendo' : 'leido'; // las copias antiguas no traen estado
  return { id, titulo: txt(d.titulo, 160) || 'Sin título', autor: txt(d.autor, 120), cat: txt(d.cat, 40) || 'Sin categoría', pags, alto: 1.94 + (h % 45) / 100, estado,
    color: color(d.color, '#1f4e79'), tinta: color(d.tinta, '#f3f1ea'), letra: Object.hasOwn(F, d.letra || '') ? d.letra : 'literata', motivo: Object.hasOwn(MOTIVOS, d.motivo || '') ? d.motivo : 'ensayos',
    leido: estado === 'leido' ? dia(d.leido) : null, nota: estado === 'leido' || estado === 'abandonado' ? media(d.nota) : 0, leyendo: estado === 'leyendo' ? va || 0.001 : estado === 'abandonado' ? va : 0, apunte: txt(d.apunte, 4000),
    isbn: /^[\dX]{10,13}$/.test(d.isbn || '') ? d.isbn : '', pide: /^(buscar|(id|fijo):\d{1,12})$/.test(d.pide || '') ? d.pide : '', // pide: portada que falta por traer
    encuadre: d.encuadre && ['x', 'y', 'z'].every(k => Number.isFinite(d.encuadre[k])) ? { x: d.encuadre.x, y: d.encuadre.y, z: Math.min(5, Math.max(0.05, d.encuadre.z)) } : null, portadaId: /^[\w-]{1,80}$/.test(d.portadaId || '') ? d.portadaId : '', creado: +d.creado || 0,
    frases: (Array.isArray(d.frases) ? d.frases : []).slice(0, 400).map((f, i) => ({ id: txt(f?.id, 40) || 'x' + i, texto: txt(f?.texto, 1200), pag: txt(f?.pag, 6), tema: txt(f?.tema, 30), guardada: dia(f?.guardada) || '2026-01-01' })).filter(f => f.texto) };
}
export const paraGuardar = ({ alto, ...l }) => JSON.parse(JSON.stringify(l));
const lleno = e => e?.name === 'QuotaExceededError' || e?.code === 'quota_exceeded';
export const porque = e => e?.code === 'muchas' ? 'Cada libro guarda hasta 400 frases. Quita alguna antes de añadir más.' : lleno(e) ? 'No queda espacio en este navegador. Borra algún libro o alguna portada y vuelve a intentarlo.' : e?.code === 'sin-almacen' ? 'Este navegador no deja guardar datos. Prueba fuera del modo privado.' : 'No se ha podido guardar. Vuelve a intentarlo en un momento.';

export function crearAlmacen(alCambiar) {
  // modo: 'cargando' | 'propia' | 'error'
  // alTocar: avisa a la sincronización; remota: pide a la nube una foto que aquí falta; ajenos: libros cuya portada ya busca otro dispositivo
  const st = { modo: 'cargando', libros: new Map(), ajustes: {}, alTocar: null, remota: null, ajenos: new Map() }; let bd = null, abre, guardadoFirme = false; const listo = new Promise(r => { abre = r; });
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('repisa') : null; // otra pestaña abierta con la misma biblioteca
  const abrirBD = () => new Promise((si, no) => { const r = indexedDB.open('repisa', 1); r.onupgradeneeded = () => { r.result.createObjectStore('libros', { keyPath: 'id' }); r.result.createObjectStore('fotos'); r.result.createObjectStore('otros'); }; r.onsuccess = () => si(r.result); r.onerror = r.onblocked = () => no(r.error); });
  const trato = (almacenes, modo, f) => new Promise((si, no) => { if (!bd) return no({ code: 'sin-almacen' }); let v; const t = bd.transaction(almacenes, modo); t.oncomplete = () => si(v?.result ?? v); t.onerror = t.onabort = () => no(t.error || { code: 'desconocido' }); v = f(...[].concat(almacenes).map(a => t.objectStore(a))); });
  const cambio = () => { canal?.postMessage(1); alCambiar(); };
  async function relee() { const [ls, aj] = await Promise.all([trato('libros', 'readonly', a => a.getAll()), trato('otros', 'readonly', a => a.get('ajustes'))]); st.libros = new Map(ls.map(l => [l.id, limpio(l.id, l)])); st.ajustes = aj && typeof aj === 'object' && !(aj instanceof IDBRequest) ? aj : {}; }
  async function conecta() {
    try { bd = await abrirBD(); bd.onversionchange = () => bd.close(); await relee(); st.modo = 'propia'; if (canal) canal.onmessage = () => relee().then(alCambiar).catch(() => { }); } catch { st.modo = 'error'; }
    abre(); alCambiar();
  }
  async function guardarVarios(libros) {
    await listo; const ls = libros.map(l => limpio(l.id, l)); await trato('libros', 'readwrite', a => { for (const l of ls) a.put(paraGuardar(l)); });
    if (!guardadoFirme) { guardadoFirme = true; navigator.storage?.persist?.().catch(() => { }); } // que el navegador no lo borre para hacer sitio
    for (const l of ls) st.libros.set(l.id, l); cambio(); st.alTocar?.();
  }
  async function borrarLibro(id) { await listo; const p = st.libros.get(id)?.portadaId; await trato(['libros', 'fotos'], 'readwrite', (a, f) => { a.delete(id); if (p) f.delete(p); }); st.libros.delete(id); cambio(); st.alTocar?.(); }
  async function aplicar(ponen, quitan, ajustes, claves) { // lo que llega de otro dispositivo
    for (const l of ponen) st.libros.set(l.id, l); const fotos = quitan.map(id => st.libros.get(id)?.portadaId).filter(Boolean); for (const id of quitan) st.libros.delete(id);
    if (ajustes) { for (const k of claves) delete st.ajustes[k]; Object.assign(st.ajustes, ajustes); }
    await trato(['libros', 'fotos', 'otros'], 'readwrite', (a, f, o) => { for (const l of ponen) a.put(paraGuardar(l)); for (const id of quitan) a.delete(id); for (const p of fotos) f.delete(p); if (ajustes) o.put(JSON.parse(JSON.stringify(st.ajustes)), 'ajustes'); }); cambio();
  }
  async function vacia() { await trato(['libros', 'fotos', 'otros'], 'readwrite', (a, f, o) => { a.clear(); f.clear(); o.clear(); }); st.libros.clear(); st.ajustes = {}; cambio(); }
  async function guardarAjustes(c) { await listo; Object.assign(st.ajustes, c); await trato('otros', 'readwrite', a => { a.put(JSON.parse(JSON.stringify(st.ajustes)), 'ajustes'); }); canal?.postMessage(1); st.alTocar?.(); }
  async function subirPortada(lienzo) { await listo; const b = await new Promise(r => lienzo.toBlob(r, 'image/jpeg', 0.9)), id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9); await trato('fotos', 'readwrite', a => { a.put(b, id); }); return id; }
  const fotoLocal = async id => { const b = await trato('fotos', 'readonly', a => a.get(id)); return b instanceof Blob ? b : null; };
  const foto = async id => { let b = await fotoLocal(id); if (!b && st.remota && (b = await st.remota(id))) await trato('fotos', 'readwrite', a => { a.put(b, id); }).catch(() => { }); return b; };
  return Object.assign(st, { listo, conecta, guardarVarios, guardarLibro: l => guardarVarios([l]), borrarLibro, guardarAjustes, subirPortada, foto, fotoLocal, aplicar, vacia, borrarPortada: id => id && trato('fotos', 'readwrite', a => { a.delete(id); }).catch(() => { }) });
}
