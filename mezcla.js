// Mezcla de tres vías: b es lo último que se sincronizó, l lo de este dispositivo y r lo de la nube.
const orden = v => Array.isArray(v) ? v.map(orden) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, orden(v[k])])) : v;
export const canon = v => JSON.stringify(orden(v));
const igual = (a, b) => canon(a ?? null) === canon(b ?? null), objeto = v => !!v && typeof v === 'object' && !Array.isArray(v);
const vacio = v => v == null || v === '' || v === 0 || v === 'Sin categoría';

function frases(b, l, r) { // una frase solo desaparece si se borró en un lado y en el otro no se tocó
  const B = new Map(b.map(f => [f.id, f])), L = new Map(l.map(f => [f.id, f])), R = new Map(r.map(f => [f.id, f])), sale = [];
  for (const f of l) { const o = R.get(f.id), a = B.get(f.id);
    if (!o) { if (!a || !igual(a, f)) sale.push(f); continue; }
    sale.push(igual(f, a) ? o : f);
    if (!igual(f, a) && !igual(o, a) && f.texto !== o.texto) sale.push({ ...o, id: (o.id + 'b').slice(0, 40) }); } // cambiada en los dos: se guardan las dos
  for (const f of r) if (!L.has(f.id)) { const a = B.get(f.id); if (!a || !igual(a, f)) sale.push(f); }
  return sale;
}
export function mezcla(b, l, r, k = '', nuevo = b == null) { // nuevo: los dos lados se ven por primera vez; manda la nube salvo donde esté vacía
  if (igual(l, r)) return l; if (!nuevo && igual(l, b)) return r; if (!nuevo && igual(r, b)) return l;
  if (k === 'frases') return frases(b || [], l || [], r || []);
  if (k === 'apunte' && l && r) return l.includes(r) ? l : r.includes(l) ? r : `${l}\n\n${r}`; // nunca se pierde una nota escrita
  if (objeto(l) && objeto(r) && k !== 'encuadre') { const o = {}; for (const c of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = mezcla(b?.[c], l[c], r[c], c, nuevo); if (v !== undefined) o[c] = v; } return o; }
  return nuevo ? (vacio(r) ? l : r) : l;
}
