// Prepara la foto de una página: iguala la luz, aplana la curva del papel y separa el lápiz de la letra impresa.
const lim = (x, a, b) => x < a ? a : x > b ? b : x;
// gris (Uint8) -> tinta 0..255 según el papel que la rodea
export function tinta(g, w, h) {
  const T = Math.max(16, Math.round(w / 45)), c = Math.ceil(w / T), f = Math.ceil(h / T), bg = new Float32Array(c * f);
  for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { const H = new Uint32Array(256); let n = 0;
    for (let y = j * T; y < Math.min(h, (j + 1) * T); y += 2) for (let x = i * T; x < Math.min(w, (i + 1) * T); x += 2) { H[g[y * w + x]]++; n++; }
    let q = n * 0.12, v = 255; while (v > 0 && (q -= H[v]) > 0) v--; bg[j * c + i] = v; }
  let b = bg; for (let k = 0; k < 2; k++) { const o = new Float32Array(c * f);
    for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { let s = 0, n = 0; for (let a = -1; a < 2; a++) for (let d = -1; d < 2; d++) { const y = j + a, x = i + d; if (y >= 0 && x >= 0 && y < f && x < c) { s += b[y * c + x]; n++; } } o[j * c + i] = s / n; } b = o; }
  const r = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const v = lim(y / T - 0.5, 0, f - 1.001), j = v | 0, t = v - j; const j1 = Math.min(f - 1, j + 1);
    for (let x = 0; x < w; x++) { const u = lim(x / T - 0.5, 0, c - 1.001), i = u | 0, s = u - i, i1 = Math.min(c - 1, i + 1);
      const p = (b[j * c + i] * (1 - s) + b[j * c + i1] * s) * (1 - t) + (b[j1 * c + i] * (1 - s) + b[j1 * c + i1] * s) * t; r[y * w + x] = lim(255 * (1 - g[y * w + x] / Math.max(20, p)), 0, 255); } }
  return r;
}
// inclinación local de los renglones, en una rejilla; con «previa» solo busca cerca de lo ya sabido
export function inclinacion(t, w, h, previa) {
  const P = 48, c = Math.ceil(w / P), f = Math.ceil(h / P), S = new Float32Array(c * f), C = new Float32Array(c * f), M = previa ? 5 : 15, dp = 0.02, ax = previa ? 84 : 66, ay = 70, acu = new Float32Array(400), pes = new Float32Array(ax * 2 + 1);
  for (let x = 0; x <= ax * 2; x++) pes[x] = 0.5 - 0.5 * Math.cos(Math.PI * (x + 0.5) / (ax + 0.5)); // sin bordes bruscos no se confunde un renglón con el siguiente
  for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { const cx = i * P + P / 2, cy = j * P + P / 2, pun = [], base = previa ? previa.S[j * c + i] : 0; const x0 = Math.max(0, cx - ax), x1 = Math.min(w, cx + ax), y0 = Math.max(0, cy - ay - 30), y1 = Math.min(h, cy + ay + 30);
    for (let k = -M; k <= M; k++) { const m = base + k * dp; acu.fill(0); for (let x = x0; x < x1; x += 3) { const d = 200 - cy - m * (x - cx), z = pes[x - cx + ax]; for (let y = y0; y < y1; y += 2) { const v = t[y * w + x]; if (v > 30) acu[Math.round(y + d)] += (v > 130 ? 130 : v) * z; } }
      let e = 0, tot = 1; for (let q = 200 - ay; q < 200 + ay; q++) { const v = acu[q - 1] + acu[q] + acu[q + 1], u = acu[q + 3] + acu[q + 4] + acu[q + 5]; e += (v - u) ** 2; tot += v; } pun.push(e / tot / 1000 * (previa ? 1 : Math.exp(-m * m * 6))); }
    let b = 0; for (let k = 1; k < pun.length; k++) if (pun[k] > pun[b]) b = k; const med = [...pun].sort((x, y) => x - y)[pun.length >> 2];
    let d = 0; if (b > 0 && b < pun.length - 1) { const q = pun[b - 1] - 2 * pun[b] + pun[b + 1]; if (q < 0) d = (pun[b - 1] - pun[b + 1]) / (2 * q); }
    S[j * c + i] = base + (b - M + d) * dp; C[j * c + i] = b === 0 || b === pun.length - 1 || !pun[b] ? 0 : (1 - med / pun[b]) ** 2 * Math.min(1, pun[b] * 4); }
  return { S, C, c, f, P };
}
// mediana y media ponderadas por confianza con los vecinos
export function suaviza({ S, C, c, f, P }) {
  const md = new Float32Array(c * f), cf = new Float32Array(c * f);
  for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { const v = []; let tw = 0; for (let a = -3; a <= 3; a++) for (let b = -1; b <= 1; b++) { const y = j + a, x = i + b; if (x < 0 || y < 0 || x >= c || y >= f) continue; const p = C[y * c + x]; if (p > 0) { v.push([S[y * c + x], p]); tw += p; } }
    v.sort((x, y) => x[0] - y[0]); let q = tw / 2, m = 0; for (const [s, p] of v) { q -= p; if (q <= 0) { m = s; break; } } md[j * c + i] = m; cf[j * c + i] = tw; }
  const o = new Float32Array(c * f); for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { let s = 0, n = 1e-9; for (let a = -4; a <= 4; a++) for (let b = -2; b <= 2; b++) { const y = j + a, x = i + b; if (x < 0 || y < 0 || x >= c || y >= f) continue; const p = cf[y * c + x] * Math.exp(-a * a / 8 - b * b / 1.6); s += md[y * c + x] * p; n += p; } o[j * c + i] = s / n; }
  return { S: o, C: cf, c, f, P };
}
// endereza: cada columna se desplaza siguiendo la inclinación desde el centro
export function aplana(t, w, h, { S, C, c, f, P }) {
  let sx = 0, sw = 0; for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { sx += i * C[j * c + i]; sw += C[j * c + i]; } const xc = Math.round((sx / (sw || 1) + 0.5) * P / 4) * 4;
  const en = (x, y) => { const u = lim(x / P - 0.5, 0, c - 1.001), v = lim(y / P - 0.5, 0, f - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; return (S[j * c + i] * (1 - a) + S[j * c + i + 1] * a) * (1 - b) + (S[(j + 1) * c + i] * (1 - a) + S[(j + 1) * c + i + 1] * a) * b; };
  const p = 4, W = Math.floor(w / p) + 1, H = Math.floor(h / p) + 1, Y = new Float32Array(W * H), k = Math.min(W - 1, xc / p);
  for (let v = 0; v < H; v++) { Y[v * W + k] = v * p; let y = v * p; for (let i = k; i < W - 1; i++) { y += p * en(i * p + 2, y); Y[v * W + i + 1] = y; } y = v * p; for (let i = k; i > 0; i--) { y -= p * en(i * p - 2, y); Y[v * W + i - 1] = y; } }
  const o = new Uint8Array(w * h); for (let v = 0; v < h; v++) { const j = Math.min(H - 2, v / p | 0), b = v / p - j; for (let x = 0; x < w; x++) { const i = Math.min(W - 2, x / p | 0), a = x / p - i;
    const y = (Y[j * W + i] * (1 - a) + Y[j * W + i + 1] * a) * (1 - b) + (Y[(j + 1) * W + i] * (1 - a) + Y[(j + 1) * W + i + 1] * a) * b; if (y < 0 || y >= h - 1) continue; const q = y | 0, z = y - q; o[v * w + x] = t[q * w + x] * (1 - z) + t[(q + 1) * w + x] * z; } }
  return o;
}

export function campo(t, w, h) { return suaviza(inclinacion(t, w, h, suaviza(inclinacion(t, w, h)))); }
// separación entre renglones
export function paso(o, w, h) {
  const n = 12, bw = w / n, tot = new Float32Array(90);
  for (let b = 2; b < n - 2; b++) { const p = new Float32Array(h); for (let y = 0; y < h; y++) { let s = 0; for (let x = b * bw | 0; x < (b + 1) * bw; x += 2) s += Math.min(130, o[y * w + x]); p[y] = s; }
    const q = new Float32Array(h); let m = 0; for (let y = 1; y < h; y++) { q[y] = Math.max(-900, Math.min(900, p[y] - p[y - 1])); m += q[y] ** 2; } for (let d = 14; d < 90; d++) { let s = 0; for (let y = d; y < h; y++) s += q[y] * q[y - d] + 0.5 * (q[y] * q[y - d + 1] + q[y] * q[y - d - 1] || 0); tot[d] += s / (m + 1); } }
  let k = 14; for (let d = 14; d < 90; d++) if (tot[d] > tot[k]) k = d; for (const v of [2, 3]) { const e = Math.round(k / v); for (let d = e - 1; d <= e + 1; d++) if (d >= 14 && tot[d] > tot[k] * 0.8) { k = d; break; } } return k;
}
// trazos largos, finos y casi horizontales: subrayados. Devuelve [{x0, x1, y:[...]}]
export function trazos(o, w, h, pitch) {
  const L = Math.round(pitch * 0.55), U = 38, pre = new Uint16Array(w + 1), sum = new Uint8Array(w * h); // cuántos de L píxeles seguidos tienen tinta
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) pre[x + 1] = pre[x] + (o[y * w + x] > U); for (let x = 0; x + L <= w; x++) sum[y * w + x] = pre[x + L] - pre[x]; }
  const cand = new Uint8Array(w * h), e = Math.max(5, Math.round(pitch * 0.17)), lleno = 3 * L;
  for (let y = e + 3; y < h - e - 3; y++) for (let x = L; x < w - 2 * L; x++) { let b = 0; const v = sum[y * w + x]; if (v < L * 0.85) continue;
    for (let d = -2; d <= 2; d++) { const s = sum[(y - d) * w + x - L] + v + sum[(y + d) * w + x + L]; if (s > b) b = s; } if (b < lleno * 0.9) continue;
    const ab = sum[(y + e) * w + x - L] + sum[(y + e) * w + x] + sum[(y + e) * w + x + L], ar = sum[(y - e) * w + x - L] + sum[(y - e) * w + x] + sum[(y - e) * w + x + L];
    if (ab > lleno * 0.62 || ar > lleno * 0.85) continue; cand[y * w + x + (L >> 1)] = 1; }
  // une los puntos en trazos siguiendo de izquierda a derecha
  const vivos = [], hechos = []; for (let x = 0; x < w; x++) { const ys = []; for (let y = 1; y < h; y++) if (cand[y * w + x]) { let a = y; while (y < h && cand[y * w + x]) y++; ys.push((a + y - 1) / 2); }
    for (const y of ys) { let m = null; for (const v of vivos) { const d = Math.abs(v.u - y); if (d <= 3.5 && v.x1 < x && (!m || d < Math.abs(m.u - y))) m = v; } if (m) { while (m.y.length < x - m.x0) m.y.push(m.u); m.y.push(y); m.u = m.u * 0.7 + y * 0.3; m.x1 = x; } else vivos.push({ x0: x, x1: x, y: [y], u: y }); }
    for (let i = vivos.length - 1; i >= 0; i--) if (x - vivos[i].x1 > pitch * 0.9) hechos.push(...vivos.splice(i, 1)); }
  hechos.push(...vivos); const r = [];
  for (const t of hechos) { if (t.x1 - t.x0 < pitch * 0.35) continue; const k = Math.round(L * 1.35), y0 = t.y[0], y1 = t.y[t.y.length - 1]; // la ventana se come los extremos: se alargan mientras haya tinta
    let a = t.x0, b = t.x1, u = y0, v = y1; const hay = (x, y) => { for (let d of [0, -1, 1, -2, 2]) if (o[(Math.round(y) + d) * w + x] > U) return Math.round(y) + d; return null; };
    const izq = [], der = []; for (let i = 0, f = 0; i < k * 1.3 && a > 0 && f < 3; i++) { const q = hay(a - 1, u); if (q === null) f++; else { f = 0; u = u * 0.8 + q * 0.2; } a--; izq.unshift(u); } for (let i = 0, f = 0; i < k * 1.3 && b < w - 1 && f < 3; i++) { const q = hay(b + 1, v); if (q === null) f++; else { f = 0; v = v * 0.8 + q * 0.2; } b++; der.push(v); }
    const ys = [...izq, ...t.y, ...der], N = ys.length, alto = pitch * 0.3, bajo = Math.round(pitch * 0.16); let pega = 0, libre = 0; // en la base de una palabra suben muchos trazos; en una raya de lápiz, casi ninguno
    for (let i = 0; i < N; i++) { const x = a + i, y = Math.round(ys[i]); let q = 0; while (q < alto && y - q > 0 && o[(y - q) * w + x] > 45) q++; if (q >= alto - 1) pega++; if (y + bajo < h && o[(y + bajo) * w + x] < 30) libre++; }
    if (N < pitch * 5 && (pega > N * 0.17 || libre < N * 0.46)) continue;
    r.push({ x0: a, x1: b, y: ys }); }
  return r;
}
// quita los trazos sin llevarse las letras que los cruzan: el grosor y el centro se miden donde la raya va sola
export function borra(o, w, h, ts, pitch) {
  const r = o.slice(), g = Math.max(3, Math.round(pitch * 0.1)), U = 26;
  for (const t of ts) { const n = t.y.length, A = new Int16Array(n), B = new Int16Array(n), solo = new Uint8Array(n), gr = [];
    for (let i = 0; i < n; i++) { const x = t.x0 + i, y = Math.round(t.y[i]); let a = y, b = y; if (x < 0 || x >= w) continue; while (a > y - g - 2 && a > 0 && o[(a - 1) * w + x] > U) a--; while (b < y + g + 2 && b < h - 1 && o[(b + 1) * w + x] > U) b++; A[i] = a; B[i] = b; if (a > y - g - 1 && b < y + g + 1) { solo[i] = 1; gr.push(b - a + 1); } }
    gr.sort((a, b) => a - b); const med = (gr[gr.length >> 1] || g) / 2; const cen = new Float32Array(n); let u = -1;
    for (let i = 0; i <= n; i++) if (i === n || solo[i] && B[i] - A[i] + 1 <= med * 3) { const c = i < n ? (A[i] + B[i]) / 2 : 0; for (let k = u + 1; k < Math.min(i, n); k++) cen[k] = i === n ? (u < 0 ? t.y[k] : cen[u]) : u < 0 ? c : cen[u] + (c - cen[u]) * (k - u) / (i - u); if (i < n) { cen[i] = c; u = i; } }
    for (let i = 0; i < n; i++) { const x = t.x0 + i; if (x < 0 || x >= w) continue; const y = Math.round(t.y[i]), sube = A[i] <= y - g - 1, baja = B[i] >= y + g + 1; if (sube && baja) continue;
      const a = sube ? Math.ceil(cen[i] - med * 0.6) : A[i] - 1, b = baja ? Math.floor(cen[i] + med * 0.6) : B[i] + 1; for (let q = Math.max(0, a); q <= b && q < h; q++) r[q * w + x] = 0; } }
  return r;
}
// límites de la página principal: rectas izquierda y derecha del bloque de texto
export function bloque(o, w, h, pitch) {
  const izq = [], der = [], m = Math.round(pitch * 0.5), gap = pitch * 0.62;
  for (let y = m; y < h - m; y += m) { let ini = -1, fin = -1, mejor = null; const cierra = () => { if (ini >= 0 && (!mejor || fin - ini > mejor[1] - mejor[0])) mejor = [ini, fin]; };
    for (let x = 0; x < w; x++) { let n = 0; for (let q = y; q < y + m; q++) if (o[q * w + x] > 70) n++; if (n > 1 && n < m) { if (ini < 0 || x - fin > gap) { cierra(); ini = x; } fin = x; } } cierra(); if (mejor && mejor[1] - mejor[0] > w * 0.3) { izq.push([y, mejor[0]]); der.push([y, mejor[1]]); } }
  const recta = P => { let b = [0, 0, -1]; for (let i = 0; i < P.length; i++) for (let j = i + 4; j < P.length; j += 3) { const s = (P[j][1] - P[i][1]) / (P[j][0] - P[i][0]); if (Math.abs(s) > 0.25) continue; let n = 0; for (const p of P) { const d = Math.abs(p[1] - P[i][1] - s * (p[0] - P[i][0])); n += d < 5 ? 2 : d < 12 ? 1 : 0; } if (n > b[2]) b = [s, P[i][1] - s * P[i][0], n]; } return b; };
  if (izq.length < 6) return null; return { izq: recta(izq), der: recta(der), n: izq.length };
}
export function lee(g, w, h) { const t = tinta(g, w, h), o = aplana(t, w, h, campo(t, w, h)), p = paso(o, w, h), ts = trazos(o, w, h, p); let l = borra(o, w, h, ts, p); const mas = trazos(l, w, h, p); l = borra(l, w, h, mas, p); ts.push(...mas);
  const b = bloque(l, w, h, p); if (b) { const k = p * 0.45; for (let y = 0; y < h; y++) { const a = b.izq[0] * y + b.izq[1] - k, z = b.der[0] * y + b.der[1] + k; for (let x = 0; x < w; x++) if (x < a || x > z) l[y * w + x] = 0; } }
  return { plana: o, limpia: l, paso: p, trazos: ts, bloque: b }; }
const fin = /[.!?…;:]["»”’)]*$/u, ruido = p => !/[\p{L}\p{N}—–…?!]/u.test(p.t);
// renglones: [[{t, x0, y0, x1, y1, base, c}]] -> quita manchas y marca las palabras subrayadas
export function subraya(renglones, trazos, pitch) {
  const R = renglones.map(r => r.filter(p => !ruido(p)).map(p => ({ ...p, t: p.t.replace(/^[|_~"“'‘*]+(?=\p{L})|(?<=[\p{L}\-.,;:])[|_~*'‘]+$/gu, '') }))).filter(r => r.length), medio = r => { const v = r.map(p => p.base).sort((a, b) => a - b); return v[v.length >> 1]; };
  R.forEach((r, k) => r.forEach(p => p.r = k));
  for (const r of R) for (const p of r) { const cub = new Uint8Array(Math.max(1, p.x1 - p.x0 + 1)); for (const t of trazos) { const a = Math.max(t.x0, p.x0), b = Math.min(t.x1, p.x1); for (let x = a; x <= b; x++) { const d = t.y[x - t.x0] - p.base; if (d > -pitch * 0.14 && d < pitch * 0.5) cub[x - p.x0] = 1; } } let n = 0; for (const v of cub) n += v; p.sub = n > cub.length * 0.5; }
  const L = R.flat(), sigue = (a, b) => b.r === a.r || medio(R[b.r]) - medio(R[a.r]) < pitch * 1.6; // la lectura no se corta al cambiar de renglón
  const tapa = (a, b) => { for (let i = a; i < b; i++) L[i].sub = true; };
  for (let i = 0, u = -1; i < L.length; i++) if (L[i].sub) { if (u >= 0 && i - u > 1 && i - u <= 6) { let ok = true, corta = 0; for (let j = u; j < i; j++) { if (!sigue(L[j], L[j + 1])) ok = false; if (/[.!?]["»”)]*$/.test(L[j].t)) corta++; } if (ok && !corta && (i - u <= 4 || L[i].r !== L[u].r)) tapa(u + 1, i); } u = i; }
  // redondea hasta el principio o el final de la oración si está a un paso
  for (let i = 0; i < L.length; i++) { if (L[i].sub && !L[i - 1]?.sub) for (let k = 1; k <= 3 && i - k >= 0 && !fin.test(L[i - 1].t); k++) { if (L[i - k].sub || !sigue(L[i - k], L[i])) break; if (i - k === 0 || fin.test(L[i - k - 1].t)) { tapa(i - k, i); break; } } }
  for (let i = L.length - 1; i >= 0; i--) if (L[i].sub && !L[i + 1]?.sub && !fin.test(L[i].t)) for (let k = 1; k <= 3 && i + k < L.length; k++) { if (L[i + k].sub || !sigue(L[i], L[i + k])) break; if (fin.test(L[i + k].t)) { tapa(i + 1, i + k + 1); break; } }
  return R;
}
export function frases(R) { const o = []; let a = []; for (const p of R.flat()) if (p.sub) a.push(p); else if (a.length) { o.push(a); a = []; } if (a.length) o.push(a); return o.filter(f => f.length > 1); }
export const une = ps => ps.map((p, i) => { const s = ps[i + 1], corta = s && s.r !== p.r && (/\p{L}-$/u.test(p.t) || /\p{L}\.$/u.test(p.t) && /^\p{Ll}/u.test(s.t)); return corta ? p.t.slice(0, -1) : p.t + ' '; }).join('').replace(/(\p{L})[\][|](?=\p{L})/gu, '$1 ').trim(); // une las palabras partidas al final del renglón
