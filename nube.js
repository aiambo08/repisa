// Sincronización opcional. Este navegador manda siempre; la nube solo intercambia cambios entre dispositivos.
import { limpio, paraGuardar, local } from './almacen.js';
import { canon, mezcla } from './mezcla.js';
import CONFIG from './nube-config.js';

const AJ = '#ajustes', DE_TODOS = ['empezada', 'vista', 'vistas', 'ordenNotas'], espera = ms => new Promise(r => setTimeout(r, ms));
const azar = () => crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '');
const deRed = e => /unavailable|network|deadline|failed-to-fetch|unknown|internal/.test(e?.code || '') || e instanceof TypeError || !navigator.onLine;

// Qué se sincronizó por última vez (base) y qué fotos ya están arriba
const abrirBase = () => new Promise((si, no) => { const r = indexedDB.open('repisa-sinc', 1); r.onupgradeneeded = () => r.result.createObjectStore('base'); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });

export function crearNube({ almacen, alCambiar, ocupada = () => false }) {
  // fase: 'nada' | 'fuera' | 'entrando' | 'otra' | 'sincronizando' | 'al-dia' | 'sin-red' | 'sin-permiso' | 'fallo'
  const st = { hay: !!CONFIG, fase: CONFIG ? 'fuera' : 'nada', correo: '', ultima: 0, faltan: 0 }; let F, auth, db, yo = null, bd, reloj = 0, trabajando = null, otraVez = false, intentos = 0;
  const pon = c => { Object.assign(st, c); alCambiar(st); };
  const trato = (modo, f) => new Promise((si, no) => { let v; const t = bd.transaction('base', modo); t.oncomplete = () => si(v?.result ?? v); t.onerror = t.onabort = () => no(t.error); v = f(t.objectStore('base')); });
  const leeBase = async () => { const [ks, vs] = await Promise.all([trato('readonly', a => a.getAllKeys()), trato('readonly', a => a.getAll())]); return new Map(ks.map((k, i) => [k, vs[i]])); };
  const guardaBase = cambios => trato('readwrite', a => { for (const [k, v] of cambios) v == null ? a.delete(k) : a.put(v, k); });
  const texto = l => canon(paraGuardar(l)), deTodos = () => canon(Object.fromEntries(DE_TODOS.filter(k => almacen.ajustes[k] !== undefined).map(k => [k, almacen.ajustes[k]])));
  const ref = (tipo, id) => F.doc(db, 'usuarios', yo.uid, tipo, id);

  let cargando = null;
  const carga = () => cargando ||= (async () => {
    [F, bd] = await Promise.all([import('./vendor/firebase.js'), abrirBase()]); const { emulador, ...c } = CONFIG, app = F.initializeApp(c);
    auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver }); auth.languageCode = 'es'; db = F.getFirestore(app);
    if (emulador) { F.connectAuthEmulator(auth, emulador.auth, { disableWarnings: true }); F.connectFirestoreEmulator(db, ...emulador.db); }
    await new Promise(r => { let ya = false; F.onAuthStateChanged(auth, async u => { yo = u; if (u) { local.pon('nube', true); await entra(); } else if (st.fase !== 'fuera') pon({ fase: 'fuera', correo: '', faltan: 0 }); if (!ya) { ya = true; r(); } }); });
  })().catch(e => { cargando = null; throw e; });

  async function entra() {
    st.correo = yo.email || ''; await almacen.listo; const cuenta = (await trato('readonly', a => a.get('#cuenta'))), base = await leeBase();
    if (cuenta && !almacen.ajustes.sincro && base.size) await trato('readwrite', a => { a.clear(); }); // se borraron los datos de este navegador: se empieza de cero, sin tomarlo por un borrado de libros
    else if (typeof cuenta === 'string' && cuenta !== yo.uid && almacen.libros.size) return pon({ fase: 'otra' });
    await empieza();
  }
  async function empieza() { await trato('readwrite', a => { a.put(yo.uid, '#cuenta'); }); await almacen.guardarAjustes({ sincro: yo.uid }); pon({ fase: 'sincronizando' }); programa(0); }

  // ---------- bajar ----------
  async function baja(base) {
    const m = base.get('#marca') || { t: 0, vista: 0 }, repasa = m.t && !m.repasada; let desde = m.t ? m.t - (repasa ? 10000 : 0) : 0, max = m.t, ultimo = null, hubo = false;
    for (;;) {
      const q = [F.where('cambiado', '>', F.Timestamp.fromMillis(desde)), F.orderBy('cambiado'), F.limit(300)]; if (ultimo) q.push(F.startAfter(ultimo));
      const s = await F.getDocs(F.query(F.collection(db, 'usuarios', yo.uid, 'libros'), ...q)); await recibe(s.docs, base); for (const d of s.docs) { const t = d.data().cambiado?.toMillis() || 0; if (t > max) { max = t; hubo = true; } } if (s.docs.length < 300) break; ultimo = s.docs.at(-1);
    }
    const marca = hubo ? { t: max, vista: Date.now() } : { ...m, repasada: m.repasada || Date.now() - m.vista > 30000 }; base.set('#marca', marca); await guardaBase([['#marca', marca]]); // un repaso corto por si algo llegó con la hora cruzada
    const a = await F.getDoc(ref('otros', 'ajustes')), b = base.get(AJ);
    if (a.exists() && a.data().rev !== b?.rev) { const r = JSON.parse(a.data().d), v = { j: canon(r), rev: a.data().rev }; const n = mezcla(b ? JSON.parse(b.j) : null, JSON.parse(deTodos()), r); await almacen.aplicar([], [], n, DE_TODOS); base.set(AJ, v); await guardaBase([[AJ, v]]); }
  }
  async function recibe(docs, base) {
    const ponen = [], quitan = [], nb = [];
    for (const s of docs) {
      const { d, rev, borrado, cambiado } = s.data(), id = s.id, b = base.get(id); if (b?.rev === rev || !/^[\w-]{1,80}$/.test(id)) continue;
      const l = almacen.libros.get(id), lt = l && texto(l);
      if (borrado) { if (!l || b?.j === lt) { if (l) quitan.push(id); nb.push([id, null]); } else nb.push([id, { j: null, rev }]); continue; } // borrado allí pero cambiado aquí: se conserva
      let r; try { r = limpio(id, JSON.parse(d)); } catch { continue; } const rt = texto(r); nb.push([id, { j: rt, rev }]);
      if (r.portadaId) nb.push(['f:' + r.portadaId, 1]); if (r.pide && Date.now() - (cambiado?.toMillis() || 0) < 36e5) almacen.ajenos.set(id, Date.now() + 6e5); // el otro dispositivo ya le está buscando portada
      if (!l) { if (!b?.j || b.j !== rt) ponen.push(r); continue; }
      const n = limpio(id, mezcla(b?.j ? JSON.parse(b.j) : null, JSON.parse(lt), JSON.parse(rt))); if (n.portadaId) n.pide = ''; if (texto(n) !== lt) ponen.push(n);
    }
    if (ponen.length || quitan.length) await almacen.aplicar(ponen, quitan); for (const [k, v] of nb) v == null ? base.delete(k) : base.set(k, v); if (nb.length) await guardaBase(nb);
  }

  // ---------- subir ----------
  async function enLotes(ls, n, f) { const q = [...ls]; await Promise.all(Array.from({ length: n }, async () => { for (let x; (x = q.shift());) await f(x); })); }
  async function subeFoto(id, base) {
    if (!id || base.has('f:' + id)) return; let b = await almacen.fotoLocal(id); if (!b) return;
    if (b.size > 260000) { const i = await createImageBitmap(b), k = Math.min(1, 1000 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); const p = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.84)); if (p && p.size < b.size) b = p; }
    if (b.size > 1000000) return; await F.setDoc(ref('fotos', id), { b: F.Bytes.fromUint8Array(new Uint8Array(await b.arrayBuffer())), cambiado: F.serverTimestamp() }); base.set('f:' + id, 1); await guardaBase([['f:' + id, 1]]);
  }
  // Escribe solo si nadie ha escrito desde la última vez que lo vimos
  const escribe = (r, datos, rev) => F.runTransaction(db, async t => { const a = await t.get(r); if (a.exists() && a.data().rev !== rev) return false; t.set(r, datos); return true; });
  async function sube(base) {
    const nuevos = [], cambian = [], borran = []; let choques = 0;
    for (const l of almacen.libros.values()) { const j = texto(l), b = base.get(l.id); if (!b) nuevos.push([l, j]); else if (b.j !== j) cambian.push([l, j]); }
    for (const [id, b] of base) if (id[0] !== '#' && !id.startsWith('f:') && b.j && !almacen.libros.has(id)) borran.push(id);
    let quedan = nuevos.length + cambian.length + borran.length; if (quedan) pon({ faltan: quedan }); const hecho = async (id, v, n = 1) => { base.set(id, v); if (v == null) base.delete(id); await guardaBase([[id, v]]); quedan -= n; pon({ faltan: quedan }); };
    const quitaFoto = async id => { if (id && base.has('f:' + id)) { await F.deleteDoc(ref('fotos', id)); base.delete('f:' + id); await guardaBase([['f:' + id, null]]); } };
    for (let i = 0; i < nuevos.length; i += 100) {
      const t = nuevos.slice(i, i + 100), w = F.writeBatch(db), nb = []; await enLotes(t, 4, ([l]) => subeFoto(l.portadaId, base));
      for (const [l, j] of t) { const rev = azar(); w.set(ref('libros', l.id), { d: j, rev, borrado: false, cambiado: F.serverTimestamp() }); nb.push([l.id, { j, rev }]); } await w.commit(); for (const [k, v] of nb) base.set(k, v); await guardaBase(nb); quedan -= t.length; pon({ faltan: quedan });
    }
    await enLotes(cambian, 5, async ([l, j]) => { await subeFoto(l.portadaId, base); const b = base.get(l.id), rev = azar(), vieja = b.j && JSON.parse(b.j).portadaId;
      if (await escribe(ref('libros', l.id), { d: j, rev, borrado: false, cambiado: F.serverTimestamp() }, b.rev)) { await hecho(l.id, { j, rev }); if (vieja && vieja !== l.portadaId) await quitaFoto(vieja); } else choques++; });
    await enLotes(borran, 5, async id => { const b = base.get(id); if (await escribe(ref('libros', id), { d: '', rev: azar(), borrado: true, cambiado: F.serverTimestamp() }, b.rev)) { await hecho(id, null); await quitaFoto(JSON.parse(b.j).portadaId); } else choques++; });
    const j = deTodos(), b = base.get(AJ); if (b?.j !== j) { const rev = azar(); if (await escribe(ref('otros', 'ajustes'), { d: j, rev, cambiado: F.serverTimestamp() }, b?.rev)) await hecho(AJ, { j, rev }, 0); else choques++; }
    return choques;
  }

  // ---------- turno ----------
  async function turno() {
    if (!yo || ['otra', 'fuera', 'entrando'].includes(st.fase)) return; if (ocupada()) return programa(4000);
    if (trabajando) { otraVez = true; return trabajando; }
    const conTurno = navigator.locks ? f => navigator.locks.request('repisa-sinc', f) : f => f(); // si hay dos pestañas, de una en una
    const uid = yo.uid; trabajando = conTurno(async () => { let base = await leeBase(); for (let i = 0; i < 4; i++) { await baja(base); if (yo?.uid !== uid || !await sube(base)) return; await espera(200 + Math.random() * 400); } });
    if (st.fase !== 'al-dia') pon({ fase: 'sincronizando' });
    try { await trabajando; if (yo) { intentos = 0; pon({ fase: 'al-dia', ultima: Date.now(), faltan: 0 }); } }
    catch (e) { if (!yo) return; const sinPermiso = e?.code === 'permission-denied'; pon({ fase: sinPermiso ? 'sin-permiso' : deRed(e) ? 'sin-red' : 'fallo' }); if (!sinPermiso) programa(Math.min(3e5, 5000 * 2 ** intentos++)); }
    finally { trabajando = null; if (otraVez) { otraVez = false; programa(300); } }
  }
  function programa(ms = 1500) { clearTimeout(reloj); reloj = setTimeout(turno, ms); }
  almacen.alTocar = () => { if (yo) programa(); }; almacen.remota = async id => { if (!yo) return null; try { const s = await F.getDoc(ref('fotos', id)); return s.exists() ? new Blob([s.data().b.toUint8Array()], { type: 'image/jpeg' }) : null; } catch (e) { throw { code: 'sin-red' }; } };
  document.addEventListener('visibilitychange', () => { if (yo) document.hidden ? (trabajando || turno()) : programa(200); }); addEventListener('online', () => { if (yo) { intentos = 0; programa(200); } });
  setInterval(() => { if (yo && !document.hidden && st.fase === 'al-dia') turno(); }, 60000);

  return Object.assign(st, {
    prepara: () => CONFIG ? carga().catch(() => { }) : null, // al abrir la lista, para que la ventana de Google salga al momento
    arranca: () => { if (CONFIG && local.lee('nube', false)) carga().catch(() => pon({ fase: 'sin-red' })); },
    ahora: () => yo ? turno() : null,
    async entrar(credencial) {
      const antes = st.fase; try { await carga(); pon({ fase: 'entrando' }); if (credencial) await F.signInWithCredential(auth, F.GoogleAuthProvider.credential(credencial)); else { const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await F.signInWithPopup(auth, p); } return ''; }
      catch (e) { if (!yo) pon({ fase: antes === 'entrando' ? 'fuera' : antes }); const c = e?.code || ''; return /popup-closed|cancelled-popup/.test(c) ? '' : /popup-blocked/.test(c) ? 'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes de esta página y vuelve a intentarlo.' : /operation-not-allowed|configuration-not-found/.test(c) ? 'Falta activar el acceso con Google en Firebase, en Authentication, Sign-in method.': /unauthorized-domain/.test(c) ? 'Falta autorizar esta página en Firebase, en Authentication, Settings, Authorized domains.' : /network|TypeError/.test(c) || !navigator.onLine ? 'No hay conexión. Vuelve a intentarlo en un momento.' : 'No se ha podido entrar. Vuelve a intentarlo.'; }
    },
    async cambia(sumar) { if (sumar) await trato('readwrite', a => { a.clear(); }); else { await almacen.vacia(); await trato('readwrite', a => { a.clear(); }); } await empieza(); },
    async salir(quitar) { clearTimeout(reloj); if (trabajando) await trabajando.catch(() => { }); const u = yo; yo = null; local.pon('nube', false); if (u) await F.signOut(auth); if (quitar) { await almacen.vacia(); await trato('readwrite', a => { a.clear(); }); } pon({ fase: 'fuera', correo: '', faltan: 0 }); },
  });
}
