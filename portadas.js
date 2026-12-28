// Dibuja en canvas la portada y el lomo de cada libro.
import { vestido } from './colores.js';
const F = {
  literata: (p, w = 600) => `${w} ${p}px Literata, Georgia, serif`,
  bodoni: (p, w = 700) => `${w} ${p}px "Bodoni Moda", Didot, serif`,
  anton: p => `400 ${p}px Anton, Impact, sans-serif`,
  archivo: (p, w = 700) => `${w} ${p}px Archivo, Arial, sans-serif`,
};
const TAU = Math.PI * 2;
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Un motivo por libro. g: contexto con el origen en el centro y unidad ~ 100 = media anchura. a: tinta, b: fondo.
const disco = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const aro = (g, x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const poli = (g, ...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const linea = (g, w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const golondrina = (g, x, y, s, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(30, -34, 74, -30); g.quadraticCurveTo(34, -14, 12, 10); g.lineTo(26, 52); g.lineTo(2, 24); g.lineTo(-18, 54); g.lineTo(-10, 10); g.quadraticCurveTo(-34, -10, -72, -14); g.quadraticCurveTo(-30, -30, 0, -8); g.fill(); g.restore(); };

export const MOTIVOS = {
  quijote(g, a) { poli(g, [-26, 110], [26, 110], [17, 0], [-17, 0]); disco(g, 0, 0, 20); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + 0.35); g.fillRect(-2.5, 0, 5, 92); for (let k = 0; k < 6; k++) g.fillRect(4, 24 + k * 12, 24, 8); g.restore(); } },
  orgullo(g, a, b) { g.beginPath(); g.arc(-8, 0, 78, Math.PI / 2, -Math.PI / 2); g.fill(); g.beginPath(); g.arc(8, 0, 78, -Math.PI / 2, Math.PI / 2); g.fill(); g.fillStyle = b; disco(g, -8, -26, 20); disco(g, 8, 26, 20); },
  moby(g, a, b) { g.beginPath(); g.moveTo(0, 100); g.quadraticCurveTo(-14, 20, -8, -10); g.quadraticCurveTo(-30, -46, -92, -56); g.quadraticCurveTo(-66, -4, -6, 4); g.lineTo(6, 4); g.quadraticCurveTo(66, -4, 92, -56); g.quadraticCurveTo(30, -46, 8, -10); g.quadraticCurveTo(14, 20, 26, 100); g.fill(); g.fillStyle = b; for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = -110; x <= 110; x += 4) g.lineTo(x, 66 + i * 16 + Math.sin(x / 11 + i) * 4); for (let x = 110; x >= -110; x -= 4) g.lineTo(x, 72 + i * 16 + Math.sin(x / 11 + i) * 4); g.fill(); } },
  crimen(g) { for (let i = 0; i < 9; i++) g.fillRect(-90 + i * 20, 100 - i * 24, 20, 24 * i + 6); },
  karenina(g) { for (let i = 0; i < 12; i++) { const t = i / 11, y = -100 + 205 * t * t, w = 12 + 78 * t * t; g.fillRect(-w, y, w * 2, 2 + 9 * t); } poli(g, [-5, -102], [-2, -102], [-52, 112], [-66, 112]); poli(g, [5, -102], [2, -102], [52, 112], [66, 112]); },
  cumbres(g) { for (let i = 0; i < 13; i++) { g.lineWidth = 4; g.beginPath(); for (let x = -110; x <= 110; x += 3) { const y = -70 + i * 14 - 46 * Math.exp(-((x - 20 + i * 5) ** 2) / 1500) * (1 - i / 16); g.lineTo(x, y); } g.stroke(); } },
  swann(g) { for (let i = -6; i <= 6; i++) { g.save(); g.translate(0, 78); g.rotate(i * 0.2); g.beginPath(); g.moveTo(-2, 0); g.lineTo(-13, -130); g.arc(0, -130, 13, Math.PI, 0); g.lineTo(2, 0); g.fill(); g.restore(); } g.beginPath(); g.ellipse(0, 82, 26, 12, 0, 0, TAU); g.fill(); },
  frankenstein(g) { g.lineWidth = 9; g.beginPath(); g.moveTo(-60, -100); g.bezierCurveTo(40, -50, -50, 30, 56, 100); g.stroke(); for (let i = 0; i < 7; i++) { const t = i / 6, x = -60 * (1 - t) ** 3 + 120 * t * (1 - t) ** 2 - 150 * t * t * (1 - t) + 56 * t ** 3, y = -100 * (1 - t) ** 3 - 150 * t * (1 - t) ** 2 + 90 * t * t * (1 - t) + 100 * t ** 3; g.save(); g.translate(x, y); g.rotate(-0.5); g.fillRect(-26, -4, 52, 8); disco(g, -26, 0, 7); disco(g, 26, 0, 7); g.restore(); } },
  metamorfosis(g) { g.beginPath(); g.ellipse(0, 4, 32, 66, 0, 0, TAU); g.fill(); disco(g, 0, -70, 17); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) linea(g, 7, [s * 22, -26 + i * 30], [s * 66, -48 + i * 40], [s * 86, -12 + i * 48]); linea(g, 5, [s * 6, -82], [s * 30, -112]); } },
  dorian(g, a, b) { g.fillRect(-72, -98, 144, 196); g.fillStyle = b; g.fillRect(-58, -84, 116, 168); g.fillStyle = a; g.beginPath(); g.ellipse(0, -14, 32, 42, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 84, 54, 52, 0, Math.PI, 0); g.fill(); g.fillStyle = b; for (let i = 0; i < 8; i++) poli(g, [-60, -70 + i * 22], [62, -92 + i * 22], [62, -86 + i * 22], [-60, -68 + i * 22]); },
  alicia(g, a, b) { g.beginPath(); g.ellipse(0, 0, 64, 100, 0, 0, TAU); g.fill(); g.fillStyle = b; disco(g, 0, -22, 26); poli(g, [-11, -8], [11, -8], [24, 58], [-24, 58]); },
  dracula(g, a, b) { disco(g, 0, -6, 84); g.fillStyle = b; g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(-8, -10, -12, -20); g.lineTo(-20, 2); g.quadraticCurveTo(-60, -34, -112, -10); g.quadraticCurveTo(-84, 4, -78, 30); g.quadraticCurveTo(-52, 14, -36, 40); g.quadraticCurveTo(-14, 26, 0, 56); g.quadraticCurveTo(14, 26, 36, 40); g.quadraticCurveTo(52, 14, 78, 30); g.quadraticCurveTo(84, 4, 112, -10); g.quadraticCurveTo(60, -34, 20, 2); g.lineTo(12, -20); g.quadraticCurveTo(8, -10, 0, 10); g.fill(); },
  leguas(g, a, b) { aro(g, 0, 0, 82, 16); for (let i = 0; i < 12; i++) disco(g, Math.cos(i * TAU / 12) * 104, Math.sin(i * TAU / 12) * 104, 5); g.save(); g.beginPath(); g.arc(0, 0, 66, 0, TAU); g.clip(); for (let i = 0; i < 5; i++) { g.lineWidth = 7; g.beginPath(); for (let x = -80; x <= 80; x += 3) g.lineTo(x, -4 + i * 17 + Math.sin(x / 12 + i * 1.3) * 6); g.stroke(); } disco(g, 22, -34, 13); g.restore(); },
  meditaciones(g) { g.fillRect(-60, -98, 120, 14); g.fillRect(-50, -80, 100, 10); for (let i = 0; i < 5; i++) g.fillRect(-42 + i * 18, -64, 11, 136); g.fillRect(-50, 78, 100, 10); g.fillRect(-60, 92, 120, 14); },
  seneca(g, a, b) { g.fillRect(-58, -104, 116, 10); g.fillRect(-58, 94, 116, 10); g.lineWidth = 7; g.beginPath(); g.moveTo(-46, -94); g.bezierCurveTo(-46, -20, -6, -20, -6, 0); g.bezierCurveTo(-6, 20, -46, 20, -46, 94); g.moveTo(46, -94); g.bezierCurveTo(46, -20, 6, -20, 6, 0); g.bezierCurveTo(6, 20, 46, 20, 46, 94); g.stroke(); poli(g, [-34, -46], [34, -46], [3, -8], [-3, -8]); poli(g, [-40, 90], [40, 90], [0, 38]); g.fillRect(-1.5, -10, 3, 60); },
  zaratustra(g) { for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * TAU / 16); const l = i % 2 ? 62 : 106; poli(g, [-9, -18], [9, -18], [0, -l]); g.restore(); } disco(g, 0, 0, 24); },
  ensayos(g) { for (let i = 0; i < 6; i++) { g.lineWidth = 7; g.beginPath(); const o = i * 1.9; g.arc(0, 0, 18 + i * 15.5, o + 0.42, o + TAU - 0.12); g.stroke(); } disco(g, 0, 0, 7); },
  etica(g) { g.fillRect(-90, -4, 180, 8); g.fillRect(-90, -40, 8, 80); g.fillRect(82, -40, 8, 80); disco(g, 0, 0, 24); g.fillRect(-3, 34, 6, 70); poli(g, [-30, 104], [30, 104], [0, 70]); },
  guerra(g) { disco(g, 0, -30, 52); for (let i = 0; i < 7; i++) { g.fillRect(-88 + i * 27, 40, 13, 64); poli(g, [-88 + i * 27, 42], [-75 + i * 27, 42], [-81.5 + i * 27, 22]); } },
  machado(g) { g.lineCap = 'butt'; g.beginPath(); g.moveTo(-60, 108); g.bezierCurveTo(140, 64, -120, 24, 12, -30); g.lineTo(18, -30); g.bezierCurveTo(-76, 26, 190, 60, 10, 108); g.fill(); disco(g, 44, -72, 22); g.fillRect(-100, -33, 200, 5); },
  becquer(g) { golondrina(g, -14, -46, 0.95, -0.2); golondrina(g, 46, 34, 0.55, 0.15); golondrina(g, -46, 66, 0.4, -0.3); },
  lorca(g, a, b) { disco(g, 0, -20, 66); g.fillStyle = b; disco(g, 26, -34, 56); g.fillStyle = a; for (let i = 0; i < 9; i++) { g.save(); g.translate(-80 + i * 20, 108); g.rotate((i - 4) * 0.05); g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-8, -30, 0, -54 - (i % 3) * 12); g.quadraticCurveTo(8, -30, 5, 0); g.fill(); g.restore(); } },
  whitman(g) { const r = azar(77); for (let i = 0; i < 26; i++) { const x = -92 + i * 7.4, h = 90 + r() * 110, d = (r() - 0.5) * 60; g.beginPath(); g.moveTo(x - 4, 108); g.quadraticCurveTo(x, 108 - h * 0.6, x + d, 108 - h); g.quadraticCurveTo(x + 6, 108 - h * 0.5, x + 4, 108); g.fill(); } },
  sueno(g, a, b) { g.lineWidth = 9; g.beginPath(); g.arc(0, -46, 92, 0.42, Math.PI - 0.42); g.stroke(); for (let i = 0; i < 7; i++) { const t = 0.62 + i * (Math.PI - 1.24) / 6; linea(g, 7, [Math.cos(t) * 96, -46 + Math.sin(t) * 96], [Math.cos(t) * 126, -46 + Math.sin(t) * 126]); } disco(g, 0, -58, 26); g.fillStyle = b; disco(g, 11, -64, 22); },
  walden(g) { for (let i = 0; i < 6; i++) { g.lineWidth = 5; g.beginPath(); g.ellipse(0, 46, 16 + i * 17, 6 + i * 8, 0, 0, TAU); g.stroke(); } for (const [x, s] of [[-52, 0.8], [0, 1.15], [48, 0.9]]) { g.save(); g.translate(x, -14); g.scale(s, s); poli(g, [-22, 0], [22, 0], [0, -46]); poli(g, [-17, -26], [17, -26], [0, -64]); poli(g, [-11, -48], [11, -48], [0, -80]); g.restore(); } },
  woolf(g, a, b) { g.fillRect(-62, -100, 124, 208); g.fillStyle = b; poli(g, [-50, -88], [22, -70], [22, 90], [-50, 108]); g.fillStyle = a; disco(g, 10, 12, 5); },
  darwin(g) { const r = (x, y, l, an, n) => { const x2 = x + Math.sin(an) * l, y2 = y - Math.cos(an) * l; g.lineWidth = 1.4 + n * 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (!n) return disco(g, x2, y2, 4); r(x2, y2, l * 0.76, an - 0.42, n - 1); r(x2, y2, l * 0.7, an + 0.38, n - 1); }; r(0, 108, 58, 0, 5); },
};

const partir = (g, t, max) => { const out = []; let l = ''; for (const p of t.split(' ')) { const n = l ? l + ' ' + p : p; if (g.measureText(n).width > max && l) { out.push(l); l = p; } else l = n; } out.push(l); return out; };
const grano = (g, w, h, f = 0.05) => { // desgaste ligero de tela
  const r = azar(9), n = w * h / 260; for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${f})` : `rgba(0,0,0,${f})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
};
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

export function portada(libro, ancho, alto, px = 640) {
  const l = vestido(libro);
  const W = 640, H = Math.round(W * alto / ancho), [c, g] = lienzo(px, Math.round(H * px / W)); g.scale(px / W, px / W);
  g.fillStyle = l.color; g.fillRect(0, 0, W, H);
  g.fillStyle = g.strokeStyle = l.tinta;
  g.textBaseline = 'alphabetic';
  let p = l.letra === 'anton' ? 104 : 80, ls;
  const texto = l.letra === 'anton' ? l.titulo.toUpperCase() : l.titulo;
  do { g.font = F[l.letra](p); ls = partir(g, texto, W - 116); p -= 4; }
  while (p > 34 && (ls.length > 3 || ls.some(x => g.measureText(x).width > W - 116)));
  const il = (p + 4) * (l.letra === 'anton' ? 1.13 : 1.06), y0 = 60 + (p + 4) * 0.8;
  ls.forEach((t, i) => g.fillText(t, 58, y0 + i * il));
  const fin = y0 + (ls.length - 1) * il + 34, pie = H - 104, s = Math.min((W - 130) / 220, (pie - fin) / 226);
  g.save(); g.translate(W / 2, (fin + pie) / 2); g.scale(s, s); MOTIVOS[l.motivo || l.id]?.(g, l.tinta, l.color); g.restore();
  g.fillStyle = l.tinta; g.font = F.archivo(28, 500); g.fillText(l.autor, 58, H - 50);
  grano(g, W, H);
  return c;
}

export function lomo(libro, grueso, alto, q = 1) {
  const l = vestido(libro);
  const H = 1024, W = Math.max(48, Math.round(H * grueso / alto)), [c, g] = lienzo(Math.round(W * q), Math.round(H * q)); g.scale(q, q);
  g.fillStyle = l.color; g.fillRect(0, 0, W, H);
  g.fillStyle = g.strokeStyle = l.tinta;
  // En la tradición española el lomo se lee de abajo arriba.
  const caja = W * 0.62, largo = H - 330, texto = l.letra === 'anton' ? l.titulo.toUpperCase() : l.titulo;
  let p = Math.min(104, caja * (l.letra === 'anton' ? 0.98 : 0.9)); g.font = F[l.letra](p);
  let ls = [texto];
  while (p > 20 && g.measureText(texto).width > largo) { p -= 2; g.font = F[l.letra](p); }
  if (p < caja * 0.45) { p = caja * 0.45; do { g.font = F[l.letra](p); ls = partir(g, texto, largo); p -= 1; } while (p > 18 && ls.length > 2); }
  g.save(); g.translate(W / 2, H - 74); g.rotate(-Math.PI / 2); g.textBaseline = 'middle';
  ls.forEach((t, i) => g.fillText(t, 0, (i - (ls.length - 1) / 2) * p * 1.12 + (l.letra === 'anton' ? p * 0.04 : 0)));
  g.restore();
  g.fillRect(0, 34, W, 5); g.fillRect(0, H - 39, W, 5);
  const s = Math.min(W * 0.66, 120) / 220; g.save(); g.translate(W / 2, 128); g.scale(s, s); MOTIVOS[l.motivo || l.id]?.(g, l.tinta, l.color); g.restore();
  grano(g, W, H);
  return c;
}

export function motivo(id, tinta, fondo, px = 96) { const [c, g] = lienzo(px, px); g.fillStyle = fondo; g.fillRect(0, 0, px, px); g.fillStyle = g.strokeStyle = tinta; g.translate(px / 2, px / 2); g.scale(px / 270, px / 270); MOTIVOS[id](g, tinta, fondo); return c; }

// Trama de tela, canto de páginas y luz de ventana
export function tela() { const [c, g] = lienzo(256, 256), r = azar(3); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2) { const v = 128 + ((x / 2 + y / 2) % 2 ? 34 : -34) + (r() - 0.5) * 56; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); } return c; }
export function canto() { const [c, g] = lienzo(256, 8), r = azar(5); for (let x = 0; x < 256; x++) { const v = 206 + r() * 44; g.fillStyle = `rgb(${v},${v - 5},${v - 17})`; g.fillRect(x, 0, 1, 8); } return c; }
export { F, partir, lienzo, azar };

// Foto de la portada: x, y son el punto de la foto que queda en el centro (0 a 1); z, el tamaño (1 = llena justo la cubierta).
export const ENC = { x: 0.5, y: 0.5, z: 1 };
export const entera = f => { const a = 640 / f.width, b = 928 / f.height; return Math.min(a, b) / Math.max(a, b); };
export function ajusta(f, e) { // sin huecos por un lado si la foto da para taparlos
  const z = Math.min(5, Math.max(entera(f), e.z)), k = Math.max(640 / f.width, 928 / f.height) * z, eje = (v, foto, caja) => { const m = caja / 2 / (foto * k); return Math.min(Math.max(m, 1 - m), Math.max(Math.min(m, 1 - m), v)); };
  return { x: eje(e.x, f.width, 640), y: eje(e.y, f.height, 928), z };
}
export function recorta(f, enc, fondo) {
  const e = ajusta(f, enc || ENC), k = Math.max(640 / f.width, 928 / f.height) * e.z, [c, g] = lienzo(640, 928); g.fillStyle = fondo; g.fillRect(0, 0, 640, 928); g.imageSmoothingQuality = 'high';
  g.drawImage(f, 320 - e.x * f.width * k, 464 - e.y * f.height * k, f.width * k, f.height * k); return c;
}
// Las cubiertas reales suelen ser algo más estrechas que estos libros: se ensanchan un poco antes que cortarles el título.
export function ajustaCubierta(f) {
  const r = f.width / f.height, k = Math.min(1.13, Math.max(0.9, 640 / 928 / r)); if (r < 0.5 || r > 0.9 || Math.abs(k - 1) < 0.01) return f;
  const [c, g] = lienzo(Math.round(f.width * k), f.height); g.imageSmoothingQuality = 'high'; g.drawImage(f, 0, 0, c.width, c.height); return c;
}
