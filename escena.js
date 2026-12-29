// Sala blanca, estantería, luz y coreografía de los libros.
import * as THREE from 'three';
import { Libro } from './libro.js';
import { tela, canto, lienzo, partir, F, azar } from './portadas.js';

const E = { W: 11, H: 2.92, T: 0.24, D: 1.98, filas: 2 };           // estantería
const PASO = E.H + E.T, ALTO = 2 * PASO + E.T;   // la balda de arriba es fija; las nuevas crecen hacia abajo
const T_ABRIR = 1.35, T_CERRAR = 0.95, T_VUELO = 1.15, FOV = 30;
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const suave = t => t * t * (3 - 2 * t);
const sale = t => 1 - (1 - t) ** 3;
const io = t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const rebote = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const sigue = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

const LUCES = {
  manana: { sol: '#fffaf2', solI: 3.5, cielo: '#ffffff', suelo: '#f5f3f1', amb: 2.05, lampara: 0, velo: '#ffffff', tinta: '#17171b', brillo: 0, pos: [-10, 8.5, 17] },
  tarde: { sol: '#ffd2a3', solI: 3.5, cielo: '#eef0fb', suelo: '#f8ebe1', amb: 1.85, lampara: 0.12, velo: '#fff8f0', tinta: '#2a1a16', brillo: 0, pos: [-13, 5.4, 13] },
  noche: { sol: '#7f9bd8', solI: 0.75, cielo: '#4a5a88', suelo: '#2b2a35', amb: 0.62, lampara: 1, velo: '#11131d', tinta: '#fff0d8', brillo: 0.85, pos: [-9, 10, 16] },
};

export function crearEscena(canvas, { calma = false, portadaDe, onFlotar, onElegir, onAbierto, onCerrando, onBaldas, onDeslizar }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.VSMShadowMap; R.autoClear = false;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const sala = new THREE.Group(); escena.add(sala);
  const aniso = Math.min(8, R.capabilities.getMaxAnisotropy());
  const lum = { ...LUCES.manana }, C = c => new THREE.Color(c);

  // ---------- luz ----------
  const cielo = new THREE.HemisphereLight('#fff', '#fff', 1.7); escena.add(cielo);
  const sol = new THREE.SpotLight('#fff', 4, 0, 0.42, 0, 0); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 3.5; sol.shadow.blurSamples = 14; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  sol.shadow.camera.near = 6; sol.shadow.camera.far = 40; escena.add(sol, sol.target);
  const flexo = new THREE.DirectionalLight('#fffdf9', 0); escena.add(flexo, flexo.target); // luz de lectura, solo para el libro abierto
  const lamparas = [];
  for (let f = 0; f < E.filas; f++) for (const x of [-3.9, 0, 3.9]) { const p = new THREE.PointLight('#ffc98a', 0, 5.6, 1.4); p.position.set(x, 0, E.D + 1.25); p.userData.y = f * PASO + E.T + E.H * 0.86; lamparas.push(p); }

  // Ventana y ramas proyectadas: una textura difuminada que se redibuja a baja resolución
  const [gc, g] = lienzo(512, 512), gobo = new THREE.CanvasTexture(gc); gobo.colorSpace = THREE.SRGBColorSpace;
  const [rc, r] = lienzo(420, 420); { // rama desenfocada
    const z = azar(21); r.filter = 'blur(5px)'; r.strokeStyle = r.fillStyle = '#4b4b52'; r.lineCap = 'round';
    const rama = (x, y, a, l, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; r.lineWidth = 1 + n * 1.6; r.beginPath(); r.moveTo(x, y); r.lineTo(x2, y2); r.stroke();
      for (let i = 0; i < 4; i++) { const t = 0.2 + i * 0.25, b = a + (i % 2 ? 1 : -1) * (0.7 + z() * 0.4); r.save(); r.translate(x + (x2 - x) * t, y + (y2 - y) * t); r.rotate(b); r.beginPath(); r.ellipse(17, 0, 18, 7, 0, 0, 7); r.fill(); r.restore(); }
      if (n) { rama(x2, y2, a - 0.4 + z() * 0.2, l * 0.8, n - 1); rama(x2, y2, a + 0.45, l * 0.62, n - 1); } };
    rama(415, 60, Math.PI * 0.86, 105, 3); }
  const [vc, v] = lienzo(512, 512); { v.fillStyle = '#77777e'; v.fillRect(0, 0, 512, 512); v.filter = 'blur(4px)'; v.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) v.fillRect(92 + i * 84, 118 + j * 98, 73, 87); }
  const pintaGobo = t => { g.globalCompositeOperation = 'source-over'; g.drawImage(vc, 0, 0); g.globalCompositeOperation = 'multiply';
    for (const [x, y, s, w, o] of [[440, 96, 0.74, 0.035, 0], [456, 250, 0.6, 0.05, 2]]) { g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.6 + o) * w + Math.sin(t * 1.37 + o * 2) * w * 0.4); g.scale(s, s); g.drawImage(rc, -415, -60); g.restore(); }
    gobo.needsUpdate = true; };
  pintaGobo(0); sol.map = gobo;

  // ---------- sala ----------
  const uLamp = { value: 0 };
  const blanco = o => new THREE.MeshStandardMaterial({ color: '#f1f0ee', roughness: 0.92, ...o });
  const pared = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), blanco()); pared.receiveShadow = true; pared.position.y = 10; sala.add(pared);
  const SUELO = -1.75, base0 = new THREE.Group(); sala.add(base0);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), blanco({ color: '#e4e1dc', roughness: 0.7 })); suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, SUELO, 20); suelo.receiveShadow = true; base0.add(suelo);
  { const [c, q] = lienzo(8, 128), gr = q.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(60,55,60,0)'); gr.addColorStop(1, 'rgba(60,55,60,.34)'); q.fillStyle = gr; q.fillRect(0, 0, 8, 128);
    const m = () => new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
    const a = new THREE.Mesh(new THREE.PlaneGeometry(70, 1.1), m()); a.position.set(0, SUELO + 0.55, 0.005);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(70, 1.6), m()); b.rotation.x = -Math.PI / 2; b.rotation.z = 0; b.position.set(0, SUELO + 0.005, 0.8); b.scale.y = 1; b.material.map = b.material.map.clone(); b.material.map.flipY = true; base0.add(a, b); }

  const mueble = new THREE.Group(); sala.add(mueble); lamparas.forEach(p => mueble.add(p));
  const sombraT = (() => { const [c, q] = lienzo(512, 320); q.filter = 'blur(26px)'; q.fillStyle = 'rgba(50,46,56,.62)'; q.fillRect(62, 60, 388, 214); return new THREE.CanvasTexture(c); })();

  const tabla = (w, h, d) => { // canto redondeado para que atrape la luz
    const e = 0.025, s = new THREE.Shape(); s.moveTo(-w / 2 + e, -h / 2 + e); s.lineTo(w / 2 - e, -h / 2 + e); s.lineTo(w / 2 - e, h / 2 - e); s.lineTo(-w / 2 + e, h / 2 - e); s.closePath();
    const k = new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelSize: e, bevelThickness: e, bevelSegments: 3 }); k.translate(0, 0, -d / 2 + e); return k; };
  const laca = blanco({ color: '#f6f5f3', roughness: 0.5 });
  laca.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = position.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= 1. - .42 * exp(-(vZ + ${(E.D / 2).toFixed(2)}) / .5);`); };
  const pieza = (w, h, x, y, en) => { const m = new THREE.Mesh(tabla(w, h, E.D), laca); m.position.set(x, y, E.D / 2 + 0.01); m.castShadow = m.receiveShadow = true; en.add(m); return m; };
  const yFila = f => (1 - f) * PASO + E.T;            // fila 0 arriba
  const seps = [], uSeps = []; let N = 0, arq = null;
  const sep = () => { const s = { m: pieza(0.09, E.H, E.W, 0, mueble), x: E.W / 2, tx: E.W / 2, k: 0, tk: 0, f: 0 }; seps.push(s); return s; };
  function construir(n) { // baldas, laterales y fondos para n filas
    if (n === N) return; N = n; canvas.style.touchAction = n > 2 ? 'none' : 'pan-y pinch-zoom';
    if (arq) { arq.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== laca) o.material.dispose(); }); mueble.remove(arq); }
    arq = new THREE.Group(); mueble.add(arq); uSeps.length = 0; const abajo = yFila(n - 1) - E.T, alto = ALTO - abajo, medio = (ALTO + abajo) / 2; base0.position.y = abajo;
    const som = new THREE.Mesh(new THREE.PlaneGeometry(E.W * 512 / 388, alto * 320 / 214), new THREE.MeshBasicMaterial({ map: sombraT, transparent: true, depthWrite: false })); som.position.set(0, medio - 0.25, 0.006); arq.add(som);
    for (let i = 0; i <= n; i++) pieza(E.W + 0.24, E.T, 0, ALTO - E.T / 2 - i * PASO, arq);
    for (const s of [-1, 1]) pieza(0.12, alto - 0.02, s * (E.W / 2 + 0.06), medio, arq);
    for (let f = 0; f < n; f++) { // fondo de cada fila, con oclusión calculada desde sus bordes y separadores
      const m = blanco({ color: '#eeedeb' }), u = { value: Array.from({ length: 6 }, () => new THREE.Vector2(99, 0)) }; uSeps.push(u.value);
      m.onBeforeCompile = s => { s.uniforms.uSep = u; s.uniforms.uLamp = uLamp;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP; uniform vec2 uSep[6]; uniform float uLamp;
          float oc(float d){ return 1. - .4 * exp(-max(d,0.) / .38); }`)
          .replace('#include <color_fragment>', `#include <color_fragment>
          float ao = oc(${(E.W / 2).toFixed(2)} - abs(vP.x)) * oc(${(E.H / 2).toFixed(2)} - vP.y) * mix(oc(vP.y + ${(E.H / 2).toFixed(2)}), 1., .3);
          for (int i = 0; i < 6; i++) ao *= mix(1., oc(abs(vP.x - uSep[i].x) - .045), uSep[i].y);
          diffuseColor.rgb *= mix(ao, 1., uLamp * .5) * .94;`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(1., .6, .28) * uLamp * (.75 * exp(-(${(E.H / 2).toFixed(2)} - vP.y) / .8) + .05);`); };
      m.customProgramCacheKey = () => 'fondo';
      const p = new THREE.Mesh(new THREE.PlaneGeometry(E.W, E.H), m); p.position.set(0, yFila(f) + E.H / 2, 0.02); p.receiveShadow = true; arq.add(p);
      const led = new THREE.Mesh(new THREE.BoxGeometry(E.W - 0.1, 0.025, 0.05), ledM); led.position.set(0, yFila(f) + E.H - 0.014, 0.16); arq.add(led);
    }
    desT = Math.min(desT, tope()); onBaldas?.(N, desT / PASO);
  }
  let des = 0, desT = 0; const tope = () => Math.max(0, N - 2) * PASO; // desplazamiento vertical por la estantería
  const ledM = new THREE.MeshBasicMaterial({ color: '#ffd9a3', transparent: true, opacity: 0 });
  ledM.dispose = () => { }; // compartido entre reconstrucciones

  // ---------- adornos de yeso ----------
  const yeso = blanco({ color: '#f4f2ee', roughness: 1 });
  const adornos = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  { const add = (i, geo, y, x = 0, m = yeso) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, 0); k.castShadow = k.receiveShadow = true; adornos[i].add(k); return k; };
    const arco = (R1, R0, d) => { const s = new THREE.Shape(); s.moveTo(-R1, 0); s.lineTo(-R1, 0.55); s.absarc(0, 0.55, R1, Math.PI, 0, true); s.lineTo(R1, 0); s.lineTo(R0, 0); s.lineTo(R0, 0.55); s.absarc(0, 0.55, R0, 0, Math.PI, false); s.lineTo(-R0, 0); const k = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 32 }); k.translate(0, 0, -d / 2); return k; };
    add(0, arco(0.62, 0.42, 0.5), 0.012); add(0, arco(0.38, 0.2, 0.42), 0.012, 0, blanco({ color: '#e9563a', roughness: 0.95 })); add(0, new THREE.SphereGeometry(0.15, 32, 20), 0.15);
    const perfil = [[0, 0], [0.2, 0], [0.34, 0.1], [0.42, 0.34], [0.36, 0.62], [0.16, 0.84], [0.11, 1.02], [0.15, 1.12], [0.12, 1.12], [0.08, 1.0]].map(([x, y]) => new THREE.Vector2(x, y));
    add(1, new THREE.LatheGeometry(new THREE.SplineCurve(perfil).getPoints(50), 48), 0);
    const tallo = new THREE.MeshStandardMaterial({ color: '#8a7a5c', roughness: 1 }), hojaM = new THREE.MeshStandardMaterial({ color: '#5f8a5b', roughness: 0.8, side: THREE.DoubleSide });
    const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.quadraticCurveTo(0.09, 0.1, 0, 0.27); forma.quadraticCurveTo(-0.09, 0.1, 0, 0);
    [[0.42, 2.35, 0.1], [-0.3, 2.1, 0.16], [0.08, 2.5, -0.1]].forEach(([x, y, z], n) => { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.95, 0), new THREE.Vector3(x * 0.1, 1.7, z * 0.3), new THREE.Vector3(x, y, z)); add(1, new THREE.TubeGeometry(c, 16, 0.011, 5), 0, 0, tallo);
      for (let i = 0; i < 8; i++) { const t = 0.35 + i * 0.088, q = c.getPoint(t), h = add(1, new THREE.ShapeGeometry(forma, 5), 0, 0, hojaM); h.position.copy(q); h.rotation.set(0.35, i * 2.1 + n, (i % 2 ? 1 : -1) * 0.95); h.scale.setScalar(1.05 - t * 0.35); } });
    add(2, new THREE.SphereGeometry(0.46, 48, 32), 0.46, 0.06); add(2, new THREE.CylinderGeometry(0.2, 0.2, 0.62, 40), 0.31, -0.62); add(2, new THREE.ConeGeometry(0.2, 0.4, 40), 0.82, -0.62, blanco({ color: '#e8b52e', roughness: 0.95 }));
    adornos.forEach((a, i) => { a.position.set((i - 1) * 3, E.T + PASO, 1); a.userData = { sx: 1, t: new THREE.Vector3() }; mueble.add(a); }); }

  // ---------- frase pintada en la pared ----------
  const [fc, f2] = lienzo(1280, 1500), ftex = new THREE.CanvasTexture(fc); ftex.anisotropy = aniso;
  const fmat = new THREE.MeshStandardMaterial({ map: ftex, transparent: true, roughness: 1, depthWrite: false, emissive: '#000', emissiveMap: ftex });
  const frase = new THREE.Mesh(new THREE.PlaneGeometry(5.12, 6), fmat); frase.receiveShadow = true; frase.position.z = 0.012; sala.add(frase);
  let fraseAlto = 6, fraseSig = null, fraseK = 1;
  const pintaFrase = ({ antes, texto, obra, autor }) => {
    f2.clearRect(0, 0, 1280, 1500); f2.fillStyle = '#fff'; f2.textBaseline = 'alphabetic';
    let p = 148, ls; do { f2.font = F.literata(p, 500); ls = partir(f2, texto, 1240); p -= 4; } while (p > 64 && (ls.length * p * 1.14 > 1010 || ls.some(l => f2.measureText(l).width > 1240)));
    p += 4; f2.font = F.archivo(44, 500); f2.fillText(antes, 6, 60);
    f2.font = F.literata(p, 500); let y = 130 + p * 0.86; ls.forEach((l, i) => f2.fillText(l, 0, y + i * p * 1.14)); y += (ls.length - 1) * p * 1.14 + 100;
    f2.font = F.archivo(46, 700); f2.fillText(obra, 4, y); f2.font = F.archivo(44, 400); f2.fillText(autor, 4, y + 58);
    fraseAlto = (y + 74) / 1500 * 6; ftex.needsUpdate = true; };

  // ---------- libros ----------
  const tx = { tela: new THREE.CanvasTexture(tela()), canto: new THREE.CanvasTexture(canto()), aniso };
  tx.tela.wrapS = tx.tela.wrapT = tx.canto.wrapS = tx.canto.wrapT = THREE.RepeatWrapping; tx.tela.repeat.set(5, 7); tx.canto.colorSpace = THREE.SRGBColorSpace;
  tx.portada = portadaDe; const LS = [], porId = {}; const PX = 256; // en la estantería se ve el lomo: la portada grande se dibuja al abrir
  const aspecto = d => JSON.stringify([d.titulo, d.autor, d.pags, d.color, d.tinta, d.letra, d.motivo, d.portadaId, d.encuadre, d.estado, !!d.leyendo]);
  function nuevo(d) {
    const b = new Libro(d, tx, PX); Object.assign(b, { p: 0, dir: 0, flota: 0, asoma: 0, yesoT: 0, de: null, a: null, vuelo: 1, retraso: 0, entra: 1, hojasP: null });
    // b.golpe no se dibuja: solo recibe el ratón
    b.actual = () => { const t = b.vuelo >= 1 || !b.de ? 1 : io(b.vuelo), d = b.de || b.a; return { x: d.x + (b.a.x - d.x) * t, y: d.y + (b.a.y - d.y) * t, z: d.z + (b.a.z - d.z) * t, rz: d.rz + (b.a.rz - d.rz) * t, g: d.g + (b.a.g - d.g) * t, rx: d.rx + (b.a.rx - d.rx) * t }; };
    b.g.updateMatrixWorld = function (f) { if (this.visible) THREE.Group.prototype.updateMatrixWorld.call(this, f); }; // los que no se ven no gastan
    sala.add(b.g); LS.push(b); porId[d.id] = b; return b;
  }
  const quita = b => { b.tirar(); LS.splice(LS.indexOf(b), 1); delete porId[b.d.id]; if (sobre === b) sobre = null; if (foco === b) foco = null; };
  function sincroniza(libros) { // después hay que llamar a ordenar
    remueve(); const ids = new Set(libros.map(d => d.id));
    for (const b of [...LS]) if (!ids.has(b.d.id)) { if (activo === b) api.cerrar(); quita(b); }
    for (const d of libros) { const b = porId[d.id];
      if (!b) { nuevo(d).entra = calma || !arrancada ? 1 : -0.1; continue; }
      if (aspecto(b.d) !== aspecto(d) && b !== activo) { const { a, de, vuelo } = b; quita(b); Object.assign(nuevo(d), { a, de, vuelo, deCara: b.deCara }); continue; }
      const f = b.d.frases.length !== d.frases.length; b.d = d; if (f) { const a = b.alfa; b.marcas(); b.abrir(a); } }
  }

  // ---------- colocación ----------
  const rotulos = []; let clave = null;
  const rotulo = (texto, x, f) => { const [c, q] = lienzo(768, 64); q.font = F.archivo(44, 600); q.fillStyle = '#26262b'; q.textBaseline = 'middle'; q.fillText(texto, 2, 34);
    const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace; const h = 0.27; const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 12, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
    m.position.set(x + h * 6, yFila(f) - E.T / 2 - 0.004, E.D + 0.018); mueble.add(m); rotulos.push({ m, t: 1 }); };
  // Un libro por balda se gira y enseña la portada, como en el escaparate de una librería. Los demás siguen de lomo.
  const MARGEN = 0.2, GIRO = Math.PI / 2 + 0.13, HUECO_CARA = 1.78; let caras = true, puntos = () => 0;
  const ancho = b => b.deCara ? b.w + MARGEN * 2 : b.S + 0.022, total = gs => gs.reduce((s, x) => s + x.libros.reduce((q, l) => q + ancho(porId[l.id]), 0) + 0.3, 0);
  function repartir(grupos) {
    let corte = 1, mejor = 1e9; for (let i = 1; i <= grupos.length; i++) { const d = Math.max(total(grupos.slice(0, i)), total(grupos.slice(i))); if (d < mejor) { mejor = d; corte = i; } }
    const ANCHO = caras ? E.W - HUECO_CARA : E.W; // con más baldas, cada una guarda sitio para su portada
    if (mejor <= E.W - 0.1 || !grupos.length) return [grupos.slice(0, corte), grupos.slice(corte)]; // caben equilibrados en dos baldas
    const filas = [[]]; let libre = ANCHO;
    for (const g of grupos) { let ls = g.libros; while (ls.length) { const fila = filas.at(-1), t = total([{ libros: ls }]);
      if (t <= libre && fila.length < 6) { fila.push({ nombre: g.nombre, libros: ls }); libre -= t; break; }
      if (fila.length < 6 && (libre > ANCHO * 0.38 || !fila.length)) { let k = 0, q = 0.3; while (k < ls.length && q + ancho(porId[ls[k].id]) <= libre) q += ancho(porId[ls[k++].id]); k = Math.max(k, fila.length ? 0 : 1); if (k > 1 || !fila.length) { fila.push({ nombre: g.nombre, libros: ls.slice(0, k) }); ls = ls.slice(k); } }
      if (ls.length) { filas.push([]); libre = ANCHO; } } }
    while (filas.length < 2) filas.push([]); return filas;
  }
  function destino(b, n, f, alInstante) { const igual = b.a && Math.abs(b.a.x - n.x) < 0.02 && b.a.f === f && b.a.g === n.g;
    b.de = b.a && !alInstante && !igual ? { ...b.actual() } : null; b.a = n; b.vuelo = b.de ? 0 : 1; b.retraso = (n.x + E.W / 2) / E.W * 0.35 + Math.min(f, 4) * 0.08; }
  function elegirCaras(filas) { // la de más puntos de cada balda, si cabe. Va al final, al principio o en medio de su grupo según la balda, para que no formen columna
    if (!caras) return filas;
    return filas.map((gs, f) => { const todos = gs.flatMap(g => g.libros); if (!todos.length) return gs;
      const l = [...todos].sort((a, b) => puntos(b) - puntos(a))[0], b = porId[l.id]; if (total(gs) - ancho(b) + b.w + MARGEN * 2 > E.W - 0.06) return gs;
      b.deCara = true; return gs.map(g => { if (!g.libros.includes(l)) return g; const r = g.libros.filter(x => x !== l);
        r.splice([r.length, 0, Math.floor(r.length * 0.45)][f % 3], 0, l); return { ...g, libros: r }; }); });
  }
  function colocar(grupos, alInstante) {
    remueve(); for (const b of LS) b.deCara = false;
    const filas = elegirCaras(repartir(grupos)); construir(filas.length);
    rotulos.forEach(r => r.t = 0); let ns = 0; const huecos = [];
    filas.forEach((gs, f) => {
      if (!gs.length) { huecos.push({ x: -E.W / 2, fin: 0, f, l: 5 }, { x: 0, fin: E.W / 2, f, l: 4.9 }); return; }
      const libre = Math.max(0, E.W - total(gs)) / gs.length; let x = -E.W / 2;
      gs.forEach((gr, gi) => {
        const x0 = x; x += 0.14; if (gr.nombre) rotulo(gr.nombre, x0 + 0.12, f);
        gr.libros.forEach((l, i) => { const b = porId[l.id], ult = i === gr.libros.length - 1 - (porId[gr.libros.at(-1).id].deCara ? 1 : 0); let rz = 0, cx = x + b.S / 2, cy = b.h / 2;
          if (b.deCara) { // apoyado atrás y un poco de lado, para que se vea que es un libro y no una lámina
            if (b.px < 512) { const c = portadaDe(b.d, 512); if (c.width > 64) b.cambiarPortada(c); }
            const sitio = i ? Math.min(0.34, MARGEN + libre * 0.2) : 0.16; cx = x + sitio; x = cx + b.w + MARGEN;
            const n = { x: cx, y: yFila(f) + b.h / 2 * Math.cos(0.1) + 0.012, z: 0.86, rz: 0, f, g: GIRO, rx: -0.1 }; return destino(b, n, f, alInstante); }
          if (ult && i > 1 && libre > 0.55) { // el último se apoya en su vecino
            rz = 0.105; const hc = Math.min(porId[gr.libros[i - 1].id].h, b.h * Math.cos(rz)), xb = x + hc * Math.tan(rz) + 0.01;
            cx = xb + Math.cos(rz) * b.S / 2 - Math.sin(rz) * b.h / 2; cy = Math.sin(rz) * b.S / 2 + Math.cos(rz) * b.h / 2; x = xb + b.S; } else x += ancho(b);
          const n = { x: cx, y: yFila(f) + cy + 0.004, z: E.D - 0.2 - ((i * 7919) % 5) * 0.012, rz, f, g: Math.PI, rx: 0 }; destino(b, n, f, alInstante); });
        const fin = x0 + total([gr]) + libre; huecos.push({ x, fin, f, l: fin - x }); x = fin;
        if (gi < gs.length - 1) { const s = seps[ns++] || (ns = seps.length + 1, sep()); if (s.k < 0.05) { s.x = fin; s.f = f; } s.tx = fin; s.tk = 1; s.nf = f; } }); });
    for (let i = ns; i < seps.length; i++) seps[i].tk = 0;
    huecos.sort((a, b) => (b.f < 2) - (a.f < 2) || b.l - a.l); adornos.forEach((a, i) => { const h = huecos[i], u = a.userData; u.vis = h && h.l > 1.35 ? 1 : 0; if (u.vis) u.t.set(h.l > 2.6 ? (h.x + h.fin) / 2 + 0.25 : h.fin - 0.78, yFila(h.f), 0.98); if (alInstante) a.position.copy(u.t); });
    if (alInstante) for (const s of seps) { s.x = s.tx; s.k = s.tk; s.f = s.nf ?? 0; }
  }

  // ---------- encuadre ----------
  const cuadro = { dist: 20, cx: 0, cy: 3, ancho: 1, alto: 1 }; let W = 1, H = 1, dpr = 1, calidad = 1, real = 1, sombra = 1024, llegando = !calma, dprEntrada = 1.25;
  const tanV = Math.tan(FOV * Math.PI / 360), base = new THREE.Vector3(), mira = new THREE.Vector3(), rat = { x: 0, y: 0, sx: 0, sy: 0 };
  const mkRT = (w, h, s) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s });
  let rt = null, b1 = null, b2 = null;
  function medir() {
    remueve();
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; real = devicePixelRatio || 1; dpr = llegando ? Math.min(real, dprEntrada) : Math.max(Math.min(real, 1.25), Math.min(real, 2) * calidad); // mientras entran los libros, menos píxeles; quieta, nunca por debajo de la nitidez de la pantalla normal
    R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const ap = W / H, ancho = ap > 1.3; let bw = 12.6, bh = 14;
    if (ancho) { mueble.position.x = 3.05; fraseX = -5.9; bw = 18.2; bh = 9.7; cuadro.cx = 0; cuadro.cy = 2.95; }
    else mueble.position.x = 0;
    cuadro.ancha = ancho; frase.scale.setScalar(ancho ? 1 : 0.82); cuadro.dist = Math.max(bh, bw / ap) / (2 * tanV) + E.D;
    if (!ancho) { // en vertical, la frase va encima y se reserva sitio para las barras
      const arriba = 78, abajo = 92, bot = 44, libre = H - arriba - abajo - bot, s = Math.min(1.7, Math.max(0.82, (libre / (W / 12.6) - ALTO - 0.5) / 5)), // la frase crece todo lo que deje la pantalla
        alto = ALTO + 5 * s + 0.5, u = Math.min(W / 12.6, libre / alto); frase.scale.setScalar(s);
      cuadro.u = u; cuadro.cx = 0; cuadro.cy = (ALTO + 5 * s + bot / u - 0.5) / 2 + (arriba - abajo) / 2 / u; cuadro.dist = H / u / (2 * tanV) + E.D; fraseX = -E.W / 2 + 2.56 * s; }
    for (const t of [rt, b1, b2]) t?.dispose(); const w = Math.round(W * dpr), h = Math.round(H * dpr);
    rt = mkRT(w, h, 4); b1 = mkRT(Math.ceil(w / 4), Math.ceil(h / 4), 0); b2 = b1.clone();
  }

  // ---------- desenfoque del fondo mientras se lee ----------
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mBlur = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } },
    fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec4 c = texture2D(t,u)*.1964; c += (texture2D(t,u+d*1.41)+texture2D(t,u-d*1.41))*.2969; c += (texture2D(t,u+d*3.29)+texture2D(t,u-d*3.29))*.0945; c += (texture2D(t,u+d*5.18)+texture2D(t,u-d*5.18))*.0104; gl_FragColor = c; }' });
  const mFin = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 }, velo: { value: new THREE.Color() } },
    fragmentShader: 'varying vec2 u; uniform sampler2D a; uniform sampler2D b; uniform float k; uniform vec3 velo; void main(){ vec3 c = mix(texture2D(a,u).rgb, texture2D(b,u).rgb, smoothstep(0.,.3,k)); c = mix(c, velo, k*.42); gl_FragColor = vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const pasa = (m, destino) => { quad.material = m; R.setRenderTarget(destino); R.render(qs, qc); };

  // ---------- pose de lectura ----------
  const dLect = b => { const ap = W / H, th = H < 620 ? 0.78 : 0.73; return Math.max(b.h / (th * 2 * tanV), (2 * b.w + b.th) / (0.88 * 2 * tanV * ap)); };
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Color();
  function posar(b, t) {
    const s = b.actual(), en = b.entra < 1 ? 1 - sale(Math.max(0, b.entra)) : 0;
    let z = s.z + b.flota * 0.42 + b.asoma * 0.62 + en * 5.5, y = s.y, x = s.x + mueble.position.x, g = s.g, rz = s.rz;
    if (b.vuelo < 1 && b.de) { const k = Math.sin(Math.PI * b.vuelo), h = Math.sin(Math.PI * seg(b.vuelo, 0.1, 0.9)); z += Math.min(1, k * 2.6) * 1.9 + h * (0.9 + (b.S * 97 % 1) * 1.6); y += h * 0.35 * (b.a.y > b.de.y ? 1 : -1); g -= h * 0.95; rz += Math.sin(TAU * b.vuelo) * 0.1 * Math.sign(b.de.x - b.a.x || 1); }
    y += en * 0.5; g -= en * 0.9;
    P1.set(x, y, z); Q.setFromAxisAngle(Z, rz * (1 - b.flota * 0.9)); if (s.rx) Q.multiply(Q2.setFromAxisAngle(X, s.rx * (1 - b.flota * 0.6)));
    if (b.p > 0) {
      const p = b.p, saca = sale(seg(p, 0, 0.34)), va = io(seg(p, 0.12, 0.72)), abre = suave(seg(p, 0.5, 1));
      P1.z += saca * ((b.deCara ? 0.9 : b.w + 0.4) - b.flota * 0.42); P1.y += Math.sin(Math.PI * seg(p, 0.1, 0.8)) * 0.25;
      P2.set(-b.w / 2 * (1 - abre), 0.02 * dLect(b), -dLect(b)).applyMatrix4(cam.matrixWorld);
      P1.lerp(P2, va); Q.slerp(cam.quaternion, va);
      g = s.g + (Math.PI / 2 - s.g) * io(seg(p, 0.16, 0.62)) - Math.PI / 2 * abre; // de lomo o de cara, acaba enseñando la portada y se abre
      b.abrir(Math.PI / 2 * suave(seg(p, 0.52, 1)));
      const N = 5; for (let i = 0; i < N; i++) b.hoja(i, seg(p, 0.62 + i * 0.045, 0.82 + i * 0.045));
    } else if (b.alfa > 0) { b.abrir(0); b.quitarHojas(); }
    if (b.hojasP) { b.hojasP.t += t / 0.62; const k = io(Math.min(1, b.hojasP.t)); b.hoja(0, b.hojasP.dir > 0 ? k : 1 - k); if (b.hojasP.t >= 1) { b.quitarHojas(); const f = b.hojasP.fin; b.hojasP = null; f(); } }
    if (b.lazo) b.lazo.visible = !b.deCara || b.p > 0; // de cara, la cinta quedaría asomando por detrás
    Q2.setFromAxisAngle(Y, g); b.g.position.copy(P1); b.g.quaternion.copy(Q).multiply(Q2);
  }

  // ---------- interacción ----------
  const rayo = new THREE.Raycaster(), pt = new THREE.Vector2(); let sobre = null, activo = null, dentro = false, foco = null;
  const bajo = e => { const q = canvas.getBoundingClientRect(); pt.set((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2); rayo.setFromCamera(pt, cam);
    const h = rayo.intersectObjects([...LS.filter(b => b.g.visible).map(b => b.golpe), frase], false)[0]; if (!h) return null; if (h.object === frase) return h.uv.y > 1 - fraseAlto / 6 ? 'frase' : null; return h.object.userData.libro; };
  canvas.addEventListener('pointermove', e => { rat.x = e.clientX / W * 2 - 1; rat.y = e.clientY / H * 2 - 1; dentro = true; foco = null; if (!activo) { const o = bajo(e); sobre = o === 'frase' ? null : o; canvas.style.cursor = o ? 'pointer' : ''; } });
  canvas.addEventListener('pointerleave', () => { sobre = null; dentro = false; });
  canvas.addEventListener('click', e => { if (arrastrado) return; if (activo) return onElegir(null); const o = bajo(e); if (o) onElegir(o === 'frase' ? 'frase' : o.d.id); });
  canvas.addEventListener('blur', () => { foco = null; });
  function mover(dx, dy) { // teclado: por filas y de izquierda a derecha
    const o = [...LS].sort((a, b) => a.a.f - b.a.f || a.a.x - b.a.x); if (!o.length) return null; const i = foco ? o.indexOf(foco) : dx > 0 ? -1 : 0;
    if (dy && foco) { const c = o.filter(b => b.a.f === foco.a.f + dy); if (c.length) foco = c.reduce((m, b) => Math.abs(b.a.x - foco.a.x) < Math.abs(m.a.x - foco.a.x) ? b : m); } else foco = o[(i + dx + o.length) % o.length];
    asegura(foco); return foco.d; }
  const asegura = b => { const f = b.a.f, v = desT / PASO; if (f < v - 0.1) baldas(f); else if (f > v + 1.1) baldas(f - 1); };
  const baldas = f => { desT = Math.min(tope(), Math.max(0, f * PASO)); onBaldas?.(N, desT / PASO); };
  let tacto = null, arrastrado = false, pasaFrase = null, fraseT = 0, fraseX = 0, fraseD = 0; // la frase se pasa como una hoja: deslizando
  canvas.addEventListener('wheel', e => { if (activo || N < 3) return; e.preventDefault(); desT = Math.min(tope(), Math.max(0, desT + e.deltaY * (e.deltaMode ? 0.2 : 0.008))); onBaldas?.(N, desT / PASO); }, { passive: false });
  canvas.addEventListener('pointerdown', e => { arrastrado = false; if (!activo && bajo(e) === 'frase') { pasaFrase = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } else if (e.pointerType === 'touch' && N > 2 && !activo) { tacto = { y: e.clientY, d: desT }; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', e => { if (pasaFrase) { const dx = e.clientX - pasaFrase.x; if (Math.abs(dx) > 10) arrastrado = true; fraseT = arrastrado ? dx / H * 2 * tanV * cuadro.dist * 0.6 : 0; return; } if (!tacto) return; const d = tacto.y - e.clientY; if (Math.abs(d) > 8) arrastrado = true; if (arrastrado) { desT = Math.min(tope(), Math.max(0, tacto.d + d / H * 2 * tanV * cuadro.dist)); onBaldas?.(N, desT / PASO); } });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { tacto = null; if (pasaFrase) { const dx = e.clientX - pasaFrase.x; pasaFrase = null; fraseT = 0; if (t === 'pointerup' && Math.abs(dx) > 44) onDeslizar(dx < 0 ? 1 : -1); } });

  // ---------- bucle ----------
  let arrancada = false, t0 = null, T = 0, luz = 'manana', borde = 0, avisado = false, gob = 0, gobT = 0, nEnt = 0, tEnt = 0;
  const luzA = {}; for (const k of ['sol', 'cielo', 'suelo', 'velo', 'tinta']) luzA[k] = C(LUCES.manana[k]); luzA.pos = new THREE.Vector3(...LUCES.manana.pos);
  let entrada = calma ? 1 : 0, yaEntro; const entrado = new Promise(r => { yaEntro = r; });
  function pasoLuz(dt, ya) { const L = LUCES[luz], k = ya ? 1 : 1 - Math.exp(-3.2 * dt), c = C('#fff');
    for (const q of ['sol', 'cielo', 'suelo', 'velo', 'tinta']) luzA[q].lerp(c.set(L[q]), k); luzA.pos.lerp(new THREE.Vector3(...L.pos), k); for (const q of ['solI', 'amb', 'lampara', 'brillo']) lum[q] += (L[q] - lum[q]) * k;
    sol.color.copy(luzA.sol); sol.intensity = lum.solI; cielo.color.copy(luzA.cielo); cielo.groundColor.copy(luzA.suelo); cielo.intensity = lum.amb;
    sol.position.copy(luzA.pos); sol.position.x += cuadro.cx; sol.position.y -= des; sol.target.position.set(cuadro.ancha ? 0.6 : 0, (cuadro.ancha ? 2.7 : 4.6) - des, 0); sol.angle = cuadro.ancha ? 0.66 : 0.86;
    uLamp.value = lum.lampara; ledM.opacity = lum.lampara; for (const l of lamparas) { l.visible = lum.lampara > 0.004; l.intensity = lum.lampara * 7; l.position.y = l.userData.y - des; }
    fmat.color.copy(luzA.tinta); fmat.emissive.copy(luzA.tinta); fmat.emissiveIntensity = lum.brillo; mFin.uniforms.velo.value.copy(luzA.velo); }

  // Si va lento, prueba un ahorro cada vez y lo deshace si no ha servido (la lentitud puede no venir de la gráfica).
  function ponSombra(n) { if (n === sombra) return; sombra = n; const s = sol.shadow; s.map?.dispose(); s.mapPass?.dispose(); s.map = s.mapPass = null; s.mapSize.set(n, n); s.radius = 7 * n / 2048; remueve(); }
  const AHORROS = [() => { calidad = 0.75; return () => { calidad = 1; }; }, () => { ponSombra(512); return () => ponSombra(1024); }, () => { const c = calidad; calidad = 0.6; return () => { calidad = c; }; }];
  const LLAVE = 'repisa.calidad'; let recordada = null; try { recordada = JSON.parse(localStorage[LLAVE] || 'null'); } catch { } // lo que ya se aprendió en este equipo vale para la próxima visita, durante una semana
  const recuerda = () => { try { localStorage[LLAVE] = JSON.stringify({ calidad, sombra, paso, entrada: dprEntrada, dia: Date.now() }); } catch { } };
  let paso = 0, deshacer = null, previo = 0, suma = 0, n = 0;
  function vigila(d) {
    if (window.__sinAjuste || entrada < 1 || T < 3 || d > 0.25) { suma = n = 0; return; } suma += d; if (++n < 20 || suma < 1.5) return; const media = suma / n; suma = n = 0;
    if (deshacer) { if (media > previo * 0.88) { deshacer(); medir(); } deshacer = null; recuerda(); }
    else if (media > 0.0285 && paso < AHORROS.length) { previo = media; const antes = dpr, c = sombra; deshacer = AHORROS[paso++](); medir(); if (dpr === antes && c === sombra) { deshacer(); deshacer = null; } }
  }
  function cuadroA(ms) {
    if (t0 == null) { t0 = ms; suma = n = 0; } const crudo = (ms - t0) / 1000, dt = Math.min(0.05, crudo); t0 = ms; T += dt;
    if (devicePixelRatio !== real) medir(); // zoom o cambio de pantalla
    vigila(crudo);
    entrada = Math.min(1, entrada + dt / 2.4);
    const lee = LS.some(b => b.p > 0.5 && b.dir > 0);
    rat.sx = sigue(rat.sx, dentro && !calma ? rat.x : 0, 3, dt); rat.sy = sigue(rat.sy, dentro && !calma ? rat.y : 0, 3, dt); borde = sigue(borde, activo ? 1 : 0, 3.2, dt);
    const ec = 1 - sale(entrada);
    des = calma ? desT : sigue(des, desT, 7, dt); const cy = cuadro.cy - des;
    pared.position.y = 4 - des;
    base.set(cuadro.cx - 1.5 + rat.sx * 1.5 - ec * 3.5, cy + 0.75 - rat.sy * 0.7 + ec * 0.8, cuadro.dist - borde * 0.8 - ec * 3); mira.set(cuadro.cx + rat.sx * 0.2 - ec, cy - rat.sy * 0.1, 0);
    cam.position.copy(base); cam.lookAt(mira); cam.updateMatrixWorld();
    if (!calma && !llegando) { gob += dt; gobT += dt; if (gob > 0.045) { gob = 0; pintaGobo(gobT); } }
    pasoLuz(dt);

    for (const s of seps) { s.k = sigue(s.k, s.tk, 9, dt); s.x = sigue(s.x, s.tx, 6, dt); if (s.nf !== undefined && s.nf !== s.f) { if (s.k > 0.05 && !s.cambia) s.cambia = true; if (s.cambia) { s.k = sigue(s.k, 0, 22, dt); if (s.k < 0.06) { s.f = s.nf; s.x = s.tx; s.cambia = false; } } } }
    for (const u of uSeps) for (const v of u) v.y = 0; const cu = [];
    seps.forEach(s => { s.m.visible = s.k > 0.01; s.m.scale.y = Math.max(0.001, s.k); s.m.position.set(s.x, yFila(s.f) + E.H * s.k / 2, E.D / 2 - 0.02); const u = uSeps[s.f]; if (u && s.k > 0.01) { const j = cu[s.f] = (cu[s.f] ?? -1) + 1; u[j]?.set(s.x, s.k); } });
    for (let i = rotulos.length; i--;) { const q = rotulos[i]; q.m.material.opacity = sigue(q.m.material.opacity, q.t, q.t ? 5 : 12, dt); if (!q.t && q.m.material.opacity < 0.02) { mueble.remove(q.m); q.m.material.map.dispose(); q.m.material.dispose(); rotulos.splice(i, 1); } }
    for (const a of adornos) { const u = a.userData, lejos = Math.abs(a.position.y - u.t.y) > 0.5 || Math.abs(a.position.x - u.t.x) > 0.3; u.sx = sigue(u.sx, u.vis && !lejos ? 1 : 0, lejos ? 14 : 6, dt); if (lejos && u.sx < 0.04) a.position.copy(u.t); a.scale.setScalar(Math.max(0.001, u.sx)); a.visible = u.sx > 0.01; }
    if (fraseSig) { fraseK = sigue(fraseK, -0.05, 9, dt); if (fraseK < 0.02) { pintaFrase(fraseSig); fraseSig = null; } } else fraseK = sigue(fraseK, 1, 4, dt);
    fraseD = calma ? 0 : sigue(fraseD, fraseT, pasaFrase ? 20 : 9, dt); frase.position.x = fraseX + fraseD;
    fmat.opacity = fraseK * sale(seg(entrada, 0.25, 0.8)) * (1 - Math.min(0.75, Math.abs(fraseD) * 0.3)); frase.position.y = (cuadro.ancha ? ALTO - 3.1 : ALTO + 56 / cuadro.u + 0.1 + (fraseAlto - 3) * frase.scale.x) - des;

    const f = activo ? null : foco || sobre; let blur = 0;
    for (const b of LS) {
      if (b.vuelo < 1) { b.retraso -= dt; if (b.retraso <= 0) b.vuelo = Math.min(1, b.vuelo + dt / (calma ? 0.01 : T_VUELO)); }
      if (b.entra < 1) b.entra = Math.min(1, b.entra + dt / 0.95);
      b.flota = sigue(b.flota, f === b && b.p === 0 ? 1 : 0, 11, dt); b.asoma = sigue(b.asoma, b.asomaT && !b.p ? 1 : 0, 5, dt); b.uYeso.value = sigue(b.uYeso.value, b.p > 0 ? 0 : b.yesoT, 7, dt);
      if (b.dir) { b.p = Math.min(1, Math.max(0, b.p + b.dir * dt / (calma ? 0.12 : b.dir > 0 ? T_ABRIR : T_CERRAR))); if (b.p === 1 && b === activo && !b.listo) { b.listo = true; onAbierto(b.d.id, rects(b)); } if (b.p === 0) b.dir = 0; }
      posar(b, dt); b.g.visible = b.p > 0 || b.vuelo < 1 || Math.abs(b.a.y - cy) < cuadro.dist * tanV + 1.6; blur = Math.max(blur, suave(seg(b.p, 0.26, 0.8)));
    }
    if (avisado !== (f?.d.id || false)) { avisado = f?.d.id || false; onFlotar(f ? f.d : null); }
    if (f) { P1.set(0, f.h / 2 + 0.18, f.deCara ? f.w / 2 : 0).applyMatrix4(f.g.matrixWorld).project(cam); api.etiqueta = { x: (P1.x + 1) / 2 * W, y: (1 - P1.y) / 2 * H }; }
    P1.set(frase.position.x - 2.56 * frase.scale.x, frase.position.y + (3 - fraseAlto) * frase.scale.x - 0.12, 0).project(cam); api.pieFrase = { x: (P1.x + 1) / 2 * W, y: (1 - P1.y) / 2 * H, o: fmat.opacity * (1 - borde) };
    if (llegando && arrancada && crudo > 0 && crudo < 0.25) { nEnt++; tEnt += crudo; }
    const fin = yaEntro && arrancada && entrada >= 1 && LS.every(b => b.entra >= 1); if (fin && llegando) { llegando = false; medir(); if (nEnt > 20 && tEnt / nEnt > 0.021 && dprEntrada > 1) { dprEntrada = 1; recuerda(); } } // ya quietos: nitidez completa. Si ha ido justo, la próxima vez entra más ligero
    dibujar(blur); if (fin) { yaEntro(); yaEntro = null; }
  }
  canvas.addEventListener('webglcontextrestored', () => remueve());
  let quieta = 0, huella = 0; const remueve = () => { quieta = 0; huella = NaN; };
  function seMueve() { let h = sol.position.x * 3 + sol.position.y * 5 + sol.position.z * 7 + des * 11 + sol.angle * 13, i = 1; if (LS.some(b => b.p > 0 && b.p < 1 || b.hojasP)) { huella = NaN; return true; }
    const s = v => { h += v * (1 + (i = i * 1.37 % 7.1)); };
    for (const b of LS) { const p = b.g.position, q = b.g.quaternion; s(p.x); s(p.y); s(p.z); s(q.x); s(q.y); s(q.z); s(b.g.visible ? 1 : 0); s(b.alfa); s(b.cintas.length); }
    for (const x of seps) { s(x.x); s(x.k); s(x.f); } for (const a of adornos) { s(a.position.x); s(a.position.y); s(a.scale.x); }
    const m = !(Math.abs(h - huella) < 0.004); if (m) huella = h; return m; }
  // Este tipo de sombra también dibuja en su mapa todo lo que la recibe; a los libros cerrados ya los representa su caja
  const pintaSombras = R.shadowMap.render; R.shadowMap.render = function (...a) {
    if (!this.autoUpdate && !this.needsUpdate) return; const ps = []; for (const b of LS) if (b.g.visible && b.bulto.castShadow) for (const m of b.piezas) { m.receiveShadow = false; ps.push(m); }
    try { pintaSombras.apply(this, a); } finally { for (const m of ps) m.receiveShadow = true; } };
  const ver = (b, si) => { for (const m of b.mats) { m.colorWrite = si; m.depthWrite = si; } };
  function dibujar(blur) {
    const h = LS.filter(b => b.p > 0);
    // Las sombras solo se recalculan cuando algo se mueve, y entonces en todos los fotogramas: una sombra atrasada mancha los libros
    if (seMueve()) quieta = 0; else quieta++;
    R.shadowMap.autoUpdate = quieta < 4;
    if (!h.length) { R.setRenderTarget(null); R.clear(); R.render(escena, cam); return; }
    // 1: el fondo sin los libros abiertos (pero con su sombra); 2: los libros encima, nítidos
    h.forEach(b => ver(b, false)); R.setRenderTarget(rt); R.clear(); R.render(escena, cam); h.forEach(b => ver(b, true));
    let src = rt; for (const r of [0.6, 0.9, 1.3, 1.8]) { const k = r * (0.3 + blur * 0.7); mBlur.uniforms.t.value = src.texture; mBlur.uniforms.d.value.set(k / b1.width, 0); pasa(mBlur, b2); mBlur.uniforms.t.value = b2.texture; mBlur.uniforms.d.value.set(0, k / b1.height); if (src === rt) { pasa(mBlur, b1); src = b1; } else { pasa(mBlur, b1); } }
    mFin.uniforms.a.value = rt.texture; mFin.uniforms.b.value = b1.texture; mFin.uniforms.k.value = blur; R.setRenderTarget(null); R.clear(); pasa(mFin, null);
    R.shadowMap.autoUpdate = false; const vis = sala.children.map(c => c.visible);
    sala.children.forEach(c => { if (!c.isLight) c.visible = !!c.userData.libro && c.userData.libro.p > 0; }); R.clearDepth();
    const iS = sol.intensity, iC = cielo.intensity, no = lum.lampara; sol.intensity = iS * (1 - 0.86 * blur); cielo.intensity = iC + (1.9 - iC) * blur; flexo.intensity = (2.45 - no * 0.3) * blur; flexo.color.set('#fffdf9').lerp(P3.set('#ffe6c4'), no);
    cielo.color.lerp(P3.set('#fff'), blur); cielo.groundColor.lerp(P3.set('#f3eee8'), blur);
    flexo.position.copy(P1.set(-3.2, 3.4, 5).applyQuaternion(cam.quaternion)); R.render(escena, cam); sol.intensity = iS; cielo.intensity = iC; flexo.intensity = 0;
    sala.children.forEach((c, i) => c.visible = vis[i]);
  }
  // Rectángulos en píxeles de las dos páginas
  function rects(b) { const z = b.zona(), d = dLect(b), k = H / 2 / tanV / (d - z.z), cy = H / 2 - 0.02 * d * k; const y = cy - z.y * k, h = z.y * 2 * k; return { izq: { x: W / 2 - z.x1 * k, y, w: (z.x1 - z.x0) * k, h }, der: { x: W / 2 + z.x0 * k, y, w: (z.x1 - z.x0) * k, h } }; }

  const api = {
    etiqueta: null, pieFrase: null, entrado,
    enfoca(id) { const b = porId[id]; if (b) { asegura(b); foco = b; } },
    ordenar(grupos, ya) { colocar(grupos, ya); }, sincroniza, baldas,
    portadas(si, f) { caras = si; if (f) puntos = f; }, deCara: id => !!porId[id]?.deCara,
    abrir(id) { if (activo) api.cerrar(); const b = porId[id]; if (b.px < 640) { const c = portadaDe(b.d, 640); if (c.width > 64) b.cambiarPortada(c); } asegura(b); activo = b; b.dir = 1; b.listo = false; b.asomaT = false; sobre = null; canvas.style.cursor = ''; },
    cerrar() { if (!activo) return; onCerrando(activo.d.id); if (activo.hojasP) { activo.hojasP = null; activo.quitarHojas(); } activo.dir = -1; foco = null; activo = null; },
    pasar(dir) { return new Promise(ok => { if (!activo || calma) return ok(); activo.hojasP = { t: 0, dir, fin: ok }; }); },
    filtrar(ids) { for (const b of LS) b.yesoT = ids && !ids.has(b.d.id) ? 1 : 0; for (const b of LS) b.asomaT = ids ? ids.has(b.d.id) && ids.size < 14 : b.d.id === api.reaparece; if (ids?.size && !LS.some(b => ids.has(b.d.id) && b.a.f >= desT / PASO - 0.1 && b.a.f <= desT / PASO + 1.1)) { const b = LS.filter(b => ids.has(b.d.id)).sort((a, b) => a.a.f - b.a.f)[0]; if (b) asegura(b); } },
    recordar(fr, id) { api.reaparece = id; for (const b of LS) b.asomaT = b.d.id === id; fraseSig = fr; },
    portada(id, c) { porId[id]?.cambiarPortada(c); },
    luz(n) { luz = n; if (calma || T === 0) pasoLuz(0, true); },
    mover, focoId: () => foco?.d.id, rects: () => activo && rects(activo), medir,
  };
  if (recordada && Date.now() - recordada.dia < 6048e5) { calidad = [1, 0.75, 0.6].includes(recordada.calidad) ? recordada.calidad : 1; ponSombra(recordada.sombra === 512 ? 512 : 1024); if (recordada.entrada === 1) dprEntrada = 1; paso = Math.min(3, Math.max(0, recordada.paso | 0)); }
  medir(); new ResizeObserver(() => { if (canvas.clientWidth === W && canvas.clientHeight === H) return; medir(); if (activo?.listo) onAbierto(activo.d.id, rects(activo), true); }).observe(canvas);
  // Antes de enseñar nada: materiales compilados y texturas ya en la gráfica, a trozos para no bloquear la página
  const respira = () => new Promise(r => setTimeout(r)), tope2 = ms => new Promise(r => setTimeout(r, ms));
  // Como compileAsync, pero sin fallar si un material se tira mientras espera
  const compila = (e, c, ms) => { const pend = R.compile(e, c), fin = Date.now() + ms; return (async () => { while (pend.size && Date.now() < fin) { for (const m of pend) { const p = R.properties.get(m).currentProgram; if (!p || p.isReady()) pend.delete(m); } if (pend.size) await tope2(10); } })(); };
  const texturas = () => { const s = new Set([gobo]); escena.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'bumpMap', 'emissiveMap']) if (m[k]) s.add(m[k]); }); return s; };
  api.preparar = async () => {
    entradaDe(); if (fraseSig) { pintaFrase(fraseSig); fraseSig = null; } pasoLuz(0, true);
    await compila(escena, cam, 2500);
    let t = performance.now(); for (const x of texturas()) { R.initTexture(x); if (performance.now() - t > 12) { await respira(); t = performance.now(); } }
    const b = LS[0], de = b ? b.bloques.flatMap(o => [o.dentro, o.arriba]) : []; de.forEach(m => { m.castShadow = true; }); // también la sombra de las hojas
    cuadroA(performance.now()); t0 = null; if (b) { const a = b.alfa; b.alfa = -1; b.abrir(a); } // un fotograma completo, todavía oculto
    const gl = R.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); // y la gráfica lo ha terminado de verdad
    for (let i = 0; f && i < 150; i++) { const e = gl.clientWaitSync(f, 0, 0); if (e !== gl.TIMEOUT_EXPIRED) break; await tope2(16); } if (f) gl.deleteSync(f);
  };
  // Y con la estantería ya quieta, lo que hará falta al abrir el primer libro (se dibuja en otro búfer, con otros programas)
  api.preparaLectura = async () => {
    if (activo) return; const en = (d, e, c) => { R.setRenderTarget(d); const p = compila(e, c, 4000); R.setRenderTarget(null); return p; };
    await en(rt, escena, cam); mueble.visible = false; const sinLamparas = en(null, escena, cam); mueble.visible = true; await sinLamparas; // el libro abierto se dibuja aparte, sin el mueble
    for (const d of [rt, null]) { const v = lamparas[0].visible; for (const l of lamparas) l.visible = !v; const p = en(d, escena, cam); for (const l of lamparas) l.visible = v; await p; } // y el cambio entre día y noche
    quad.material = mBlur; await en(b1, qs, qc); quad.material = mFin; await en(null, qs, qc);
  };
  const entradaDe = () => LS.forEach(b => { b.entra = calma ? 1 : -0.25 - (b.a.x + E.W / 2) / E.W * 0.9 - Math.min(b.a.f, 3) * 0.25; });
  api.arrancar = () => { arrancada = true; entradaDe(); entrada = calma ? 1 : 0; if (fraseSig) { pintaFrase(fraseSig); fraseSig = null; }
    const vuelta = ms => { requestAnimationFrame(vuelta); if (!document.hidden && (!api.tapada?.() || LS.some(b => b.p > 0))) cuadroA(ms); else t0 = null; }; requestAnimationFrame(vuelta); };
  return api;
}
const TAU = Math.PI * 2;
