// Cuentas de color: contraste y colores sacados de una portada.
export const lumi = c => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const [x, y] = [lumi(a), lumi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const oscurece = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const hex = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');

// Los libros por leer van forrados en papel, con el título en su color.
export const PAPEL = '#e9dec8';
export function vestido(l) {
  if (l.estado !== 'quiero') return l;
  let k = 1; while (k > 0.1 && contraste(oscurece(l.color, k), PAPEL) < 4.5) k -= 0.05;
  return { ...l, color: PAPEL, tinta: oscurece(l.color, k) };
}

// El lomo sigue a la portada: su color dominante, con más peso para el borde que toca el lomo,
// y como tinta otro color de la misma portada si se lee bien encima.
export function colorDe(foto) {
  const W = 40, H = 60, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(foto, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, cubos = new Map(); let total = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, r = d[i], v = d[i + 1], a = d[i + 2], M = Math.max(r, v, a), sat = M ? (M - Math.min(r, v, a)) / M : 0;
    const palido = sat < 0.16 && M > 90, p = (x < 6 ? 2 : 1) * (palido ? 0.3 : 0.7 + 1.6 * sat * M / 255), // los grises claros se pierden sobre la estantería blanca
      k = (r >> 5) << 6 | (v >> 5) << 3 | a >> 5, q = cubos.get(k) || [0, 0, 0, 0];
    q[0] += p; q[1] += r * p; q[2] += v * p; q[3] += a * p; cubos.set(k, q); total += p;
  }
  const orden = [...cubos.values()].sort((a, b) => b[0] - a[0]).map(q => ({ p: q[0] / total, c: hex([q[1] / q[0], q[2] / q[0], q[3] / q[0]]) }));
  const color = orden[0].c, otra = orden.find(o => o.p > 0.025 && contraste(o.c, color) >= 4.5);
  return { color, tinta: otra ? otra.c : contraste(color, '#f7f3ea') >= contraste(color, '#17171b') ? '#f7f3ea' : '#17171b' };
}
