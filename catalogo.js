// Open Library: búsqueda de libros, ediciones y portadas. Solo sale de aquí el texto que se busca.
const OL = 'https://openlibrary.org', CAMPOS = 'key,title,author_name,cover_i,number_of_pages_median,edition_count,subject_key,editions,editions.key,editions.title,editions.language,editions.cover_i,editions.isbn,editions.publisher,editions.publish_date';
const espera = ms => new Promise(r => setTimeout(r, ms));
export const liso = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// El catálogo corta conexiones de vez en cuando: se reintenta con pausas crecientes.
// Con prisa, si la primera petición se atasca se lanza otra en paralelo y gana la que llegue antes.
function pide(url, op = {}) {
  if (!op.prisa) return intenta(url, op); const c = new AbortController(), corta = () => c.abort(); if (op.senal?.aborted) corta(); op.senal?.addEventListener('abort', corta);
  return new Promise((si, no) => { let vivas = 1, reloj = 0; const mal = e => { if (!--vivas) { clearTimeout(reloj); no(op.senal?.aborted ? { code: 'anulada' } : e); } }, una = () => intenta(url, { ...op, senal: c.signal }).then(r => { clearTimeout(reloj); si(r); corta(); }, mal);
    una(); reloj = setTimeout(() => { if (!c.signal.aborted) { vivas++; una(); } }, 3000); });
}
async function intenta(url, { senal, ms = 12000, intentos = 3, como = 'json' } = {}) {
  for (let i = 0; ; i++) {
    const c = new AbortController(), corta = () => c.abort(), reloj = setTimeout(corta, ms); senal?.addEventListener('abort', corta);
    try {
      const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (r.status === 404) return null; if (!r.ok) throw new Error('estado ' + r.status); return await r[como]();
    } catch (e) {
      if (senal?.aborted) throw Object.assign(new Error('anulada'), { code: 'anulada' });
      if (i + 1 >= intentos) throw Object.assign(new Error('Open Library no responde'), { code: 'catalogo' });
    } finally { clearTimeout(reloj); senal?.removeEventListener('abort', corta); }
    await espera(500 * 2 ** i);
  }
}

export const isbnDe = t => { const s = String(t || '').replace(/[^0-9Xx]/g, '').toUpperCase(); return /^(97[89]\d{10}|\d{9}[\dX])$/.test(s) ? s : ''; };
export const urlPortadaOL = (id, tam = 'M') => `https://covers.openlibrary.org/b/id/${+id}-${tam}.jpg`;
const anio = t => (String(t || '').match(/\b(1[5-9]|20)\d\d\b/) || [''])[0];
const bonito = t => { const s = String(t || '').replace(/\s+/g, ' ').replace(/[\s.:;/]+$/, '').trim(); return s.length > 4 && s === s.toUpperCase() && /\p{L}{3}/u.test(s) ? s[0] + s.slice(1).toLowerCase() : s; };
const VACIAS = new Set('el la los las un una de del y en a the of and'.split(' '));

const libroDe = d => {
  const e = d.editions?.docs?.[0] || {}, es = (e.language || []).includes('spa');
  return { obra: d.key, titulo: bonito(es && e.title || d.title), autor: d.author_name?.[0] || '', pags: +d.number_of_pages_median || 0, cover: Math.max(0, e.cover_i || 0) || Math.max(0, d.cover_i || 0), es,
    isbn: (e.isbn || []).find(x => x.length === 13) || e.isbn?.[0] || '', editorial: e.publisher?.[0] || '', anio: anio(e.publish_date?.[0]), temas: d.subject_key || [], ediciones: +d.edition_count || 1 };
};

export async function buscar(texto, senal, extra) {
  const isbn = isbnDe(texto), q = isbn ? 'isbn:' + isbn : liso(texto); if (!q) return [];
  const r = await pide(`${OL}/search.json?${new URLSearchParams({ q, lang: 'es', limit: 14, fields: CAMPOS })}`, { senal, prisa: true, ...extra }), pal = q.split(' ').filter(p => !VACIAS.has(p)), vistos = new Set();
  return (r?.docs || []).map((d, i) => {
    const l = libroDe(d), t = liso(l.titulo), todo = t + ' ' + liso(l.autor) + ' ' + liso(d.title), cubre = isbn || !pal.length ? 1 : pal.filter(p => todo.includes(p)).length / pal.length;
    return { ...l, cubre, puntos: Math.log2(1 + l.ediciones) + (l.cover ? 3 : 0) + (l.es ? 2 : 0) - (l.autor ? 0 : 4) + (t === q ? 4 : t.startsWith(q) || q.startsWith(t) ? 2 : 0) + cubre * 8 - i * 0.35 };
  }).filter(l => l.cubre > 0.45).sort((a, b) => b.puntos - a.puntos)
    .filter(l => { const k = liso(l.titulo) + '|' + liso(l.autor).split(' ').at(-1); return !vistos.has(k) && vistos.add(k); }).slice(0, 8);
}

// Para bibliotecas importadas: solo vale si coinciden título y autor.
export async function encuentra(titulo, autor) {
  const ap = liso(autor).split(' ').at(-1), t = liso(titulo), rs = await buscar(titulo.split(':')[0] + ' ' + autor, null);
  return rs.find(r => r.cover && (!ap || liso(r.autor).includes(ap)) && (liso(r.titulo).startsWith(t.slice(0, 12)) || t.startsWith(liso(r.titulo)))) || null;
}

export async function ediciones(obra, senal) {
  if (!/^\/works\/OL\d+W$/.test(obra)) return [];
  const r = await pide(`${OL}${obra}/editions.json?limit=200`, { senal, prisa: true, ms: 15000 });
  return (r?.entries || []).filter(e => e.covers?.[0] > 0).map(e => ({ cover: e.covers[0], pags: +e.number_of_pages || 0, isbn: e.isbn_13?.[0] || e.isbn_10?.[0] || '', editorial: e.publishers?.[0] || '', anio: anio(e.publish_date), es: (e.languages || []).some(l => l.key === '/languages/spa') }))
    .sort((a, b) => b.es - a.es || b.anio - a.anio);
}

export async function porIsbn(lista) { // hasta 40 de una vez
  if (!lista.length) return {};
  const r = await pide(`${OL}/api/books?${new URLSearchParams({ bibkeys: lista.map(i => 'ISBN:' + i).join(','), format: 'json', jscmd: 'data' })}`, { ms: 20000 }), s = {};
  for (const [k, d] of Object.entries(r || {})) s[k.slice(5)] = { cover: +(d.cover?.medium?.match(/\/id\/(\d+)-/)?.[1] || 0), pags: +d.number_of_pages || 0, temas: (d.subjects || []).map(t => t.name) };
  return s;
}

export async function imagen(id, senal) { // la grande; si no está, la mediana
  let fallo = null; for (const t of ['L', 'M']) try { const b = await pide(urlPortadaOL(id, t), { senal, ms: 12000, intentos: 2, como: 'blob' }); if (b && b.size > 900 && b.type.startsWith('image/')) return b; } catch (e) { if (e.code === 'anulada') throw e; fallo = e; }
  if (fallo) throw fallo; return null;
}

const GENEROS = [['Fantástica', /fantasy|science.fiction|ciencia.ficci|dystopi|fantas[ií]a/i, 1.6], ['Poesía y teatro', /poetry|poes[ií]a|poems|drama|teatro|plays/i, 1.6], ['Filosofía', /philosoph|filosof|stoic|ethics|[ée]tica/i, 1.6], ['Novela', /fiction|novel|ficci[oó]n|literary/i, 1], ['Ensayo', /essay|ensayo|history|historia|psycholog|psicolog|self.help|success|science|econom|politic|biograph|habit/i, 0.8]];
export function categoria(temas) {
  const p = GENEROS.map(([n, re, k]) => [temas.filter(t => re.test(t)).length * k, n]).sort((a, b) => b[0] - a[0])[0]; return p[0] ? p[1] : '';
}
