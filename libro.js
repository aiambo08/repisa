// Un libro de tapa dura que se abre de verdad: las hojas se curvan alrededor de la bisagra.
import * as THREE from 'three';
import { lomo } from './portadas.js';
import { vestido } from './colores.js';

const B = 0.045;            // grosor de la tapa
const NU = 22, NV = 5, NH = 26;
const V = THREE.Vector3;

// Libros que no coinciden con la búsqueda se vuelven de yeso blanco.
export const conYeso = (m, u) => {
  m.onBeforeCompile = s => {
    s.uniforms.uYeso = u;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uYeso;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.83), uYeso);');
  };
  m.customProgramCacheKey = () => 'yeso';
  return m;
};

const rejilla = (nx, ny) => { const ix = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } return ix; };
const parche = (nx, ny, mat, uv) => {
  const g = new THREE.BufferGeometry(), n = (nx + 1) * (ny + 1), t = new Float32Array(n * 2), c = new Float32Array(n * 3).fill(1);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [u, v] = uv(i / nx, j / ny), k = j * (nx + 1) + i; t[k * 2] = u; t[k * 2 + 1] = v; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setIndex(rejilla(nx, ny));
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
};

// Las caras seguidas con el mismo material se dibujan de una vez
const junta = (geo, mats) => { const gs = geo.groups; geo.groups = []; for (const g of gs) { const u = geo.groups.at(-1); if (u && mats[u.materialIndex] === mats[g.materialIndex]) u.count += g.count; else geo.groups.push({ ...g }); } return new THREE.Mesh(geo, mats); };

const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); invisible.dispose = () => { }; // compartido: solo sirve para dar sombra

export class Libro {
  constructor(datos, tx, px = 640) {
    this.d = datos; this.tx = tx; this.px = px;
    this.h = datos.alto; this.w = datos.alto * 0.69;
    this.th = 0.17 + datos.pags / 1250 * 0.5;       // el grosor sale del número de páginas
    this.S = this.th + 2 * B;
    this.hp = this.h - 0.11; this.wp = this.w - 0.07;
    this.uYeso = { value: 0 };
    this.g = new THREE.Group(); this.g.userData.libro = this;
    this.mats = [];
    const mat = o => { const m = conYeso(new THREE.MeshStandardMaterial(o), this.uYeso); this.mats.push(m); return m; };
    const tela = { roughness: 0.82, bumpMap: tx.tela, bumpScale: 0.6 };
    const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = tx.aniso; return t; };
    const traje = vestido(datos), liso = mat({ color: traje.color, ...tela });
    const guarda = mat({ color: new THREE.Color(traje.color).lerp(new THREE.Color('#fff'), 0.72), roughness: 0.95 });
    const cara = mat({ map: tex(tx.portada(datos, px)), ...tela });
    const espina = mat({ map: tex(lomo(traje, this.S, this.h, px < 640 ? 0.7 : 1)), ...tela });
    this.cara = cara; this.tex = tex;
    this.papel = mat({ color: '#fdfbf6', roughness: 0.96, vertexColors: true, side: THREE.DoubleSide });
    this.cantoM = mat({ map: tx.canto, roughness: 0.95, side: THREE.DoubleSide });

    // Lomo, ligeramente curvado
    const gl = new THREE.BoxGeometry(this.S, this.h, B, 10, 1, 1), p = gl.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (this.S / 2), z = p.getZ(i); p.setZ(i, z - B / 2 - 0.055 * Math.sqrt(Math.max(0, 1 - u * u * 0.96))); }
    gl.computeVertexNormals();
    this.espina = junta(gl, [liso, liso, liso, liso, guarda, espina]);

    // Tapas con bisagra
    this.tapas = [-1, 1].map(s => {
      const piv = new THREE.Group(); piv.position.set(s * this.th / 2, 0, 0);
      const caja = new THREE.BoxGeometry(B, this.h, this.w - 0.05);
      const m = junta(caja, s < 0 ? [guarda, cara, liso, liso, liso, liso] : [liso, guarda, liso, liso, liso, liso]);
      m.position.set(s * B / 2, 0, (this.w + 0.05) / 2); piv.add(m); this.g.add(piv); m.castShadow = m.receiveShadow = true;
      return piv;
    });
    this.espina.castShadow = this.espina.receiveShadow = true; this.g.add(this.espina);

    // Bloque de hojas, mitad a cada tapa
    const rep = this.th * 1.6;
    this.bloques = [-1, 1].map(s => {
      const o = { s, dentro: parche(NU, 1, this.papel, (u, v) => [u, v]), arriba: parche(NU, NV, this.cantoM, (u, v) => [v * rep / 2, u]),
        abajo: parche(NU, NV, this.cantoM, (u, v) => [v * rep / 2, u]), frente: parche(NV, 1, this.cantoM, (u, v) => [u * rep / 2, v]) };
      const c = o.dentro.geometry.attributes.color; // sombra suave hacia el medianil
      for (let j = 0; j < 2; j++) for (let i = 0; i <= NU; i++) { const l = this.largo(i / NU), k = 0.6 + 0.4 * Math.min(1, l / (0.12 + this.th * 0.75)) ** 0.8; c.setXYZ(j * (NU + 1) + i, k, k, k * 0.995); }
      this.g.add(o.dentro, o.arriba, o.abajo, o.frente); return o;
    });

    // Cerrado, una sola caja da la sombra de todo el libro
    this.bulto = new THREE.Mesh(new THREE.BoxGeometry(this.S - 0.01, this.h - 0.01, this.w + B / 2), invisible); this.bulto.position.z = this.w / 2 - B * 0.75; this.g.add(this.bulto);
    this.piezas = [this.espina, ...this.tapas.map(t => t.children[0]), ...this.bloques.flatMap(b => [b.arriba, b.abajo, b.frente])];

    this.cintas = []; this.marcas();
    if (datos.leyendo) this.cinta();
    this.hojas = []; this.alfa = -1; this.abrir(0);

    const golpe = new THREE.Mesh(new THREE.BoxGeometry(this.S + 0.02, this.h, this.w), new THREE.MeshBasicMaterial());
    golpe.position.z = this.w / 2 - 0.05; golpe.visible = false; golpe.userData.libro = this; this.golpe = golpe; this.g.add(golpe);
  }
  tirar() { this.g.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { if (m.map && m.map !== this.tx.canto) m.map.dispose(); m.dispose(); } }); this.g.removeFromParent(); }
  cambiarPortada(c) { this.cara.map.dispose(); this.cara.map = this.tex(c); this.px = c.width; }
  largo(u) { return this.wp * u ** 1.7; }

  // Punto de una hoja: s lado, v distancia a la tapa, l distancia al lomo, a ángulo de apertura
  punto(s, v, l, a, o) {
    const r = Math.max(v, 1e-4), f = Math.min(l / r, a), c = Math.cos(f), n = Math.sin(f), resto = l - r * f;
    o.x = s * this.th / 2 - s * r * c + s * Math.sin(a) * Math.max(0, resto); o.z = r * n + Math.cos(a) * Math.max(0, resto); return o;
  }
  abrir(a) {
    if (Math.abs(a - this.alfa) < 1e-5) return; this.alfa = a;
    this.tapas[0].rotation.y = -a; this.tapas[1].rotation.y = a;
    this.bulto.castShadow = this.bulto.visible = !(a > 0); this.espina.castShadow = a > 0; for (const t of this.tapas) t.children[0].castShadow = a > 0;
    for (const b of this.bloques) { b.dentro.visible = a > 0; for (const k of ['dentro', 'arriba', 'abajo', 'frente']) b[k].castShadow = a > 0; } // cerrado, las tapas ya dan toda la sombra
    const q = { x: 0, z: 0 }, t2 = this.th / 2, H = this.hp / 2;
    for (const b of this.bloques) {
      const P = k => b[k].geometry.attributes.position;
      for (let i = 0; i <= NU; i++) {
        const l = this.largo(i / NU);
        this.punto(b.s, t2, l, a, q); P('dentro').setXYZ(i, q.x, H, q.z); P('dentro').setXYZ(NU + 1 + i, q.x, -H, q.z);
        for (let j = 0; j <= NV; j++) { this.punto(b.s, t2 * j / NV, l, a, q); const k = j * (NU + 1) + i; P('arriba').setXYZ(k, q.x, H, q.z); P('abajo').setXYZ(k, q.x, -H, q.z); }
      }
      for (let j = 0; j <= NV; j++) { this.punto(b.s, t2 * j / NV, this.wp, a, q); P('frente').setXYZ(j, q.x, H, q.z); P('frente').setXYZ(NV + 1 + j, q.x, -H, q.z); }
      for (const k of ['dentro', 'arriba', 'abajo', 'frente']) { const g = b[k].geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); orienta(g, k, b.s, a); }
    }
    for (const c of this.cintas) { this.punto(c.s, c.v, c.l, a, q); c.m.position.set(q.x, H + 0.05, q.z); c.m.rotation.y = c.s * Math.min(a, c.l / Math.max(c.v, 1e-4)); }
  }
  // Una lengüeta por frase guardada: se ve de lejos qué libros tienen más.
  marcas() {
    for (const c of this.cintas) { this.g.remove(c.m); c.m.geometry.dispose(); }
    const tonos = ['#ffd23f', '#ff6b4a', '#4ab5ff', '#7ddc8b'];
    this.cintas = this.d.frases.slice(0, 8).map((_, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.16), conYeso(new THREE.MeshStandardMaterial({ color: tonos[i % 4], roughness: 0.7 }), this.uYeso));
      m.castShadow = true; this.g.add(m); this.mats.push(m.material);
      return { m, s: i % 2 ? -1 : 1, v: this.th / 2 * (0.25 + 0.5 * ((i * 0.37) % 1)), l: 0.2 + (i % 4) * 0.21 };
    });
    this.alfa = -1;
  }
  cinta() {
    const h = -this.h / 2, pts = [[h + 0.2, -0.1], [h + 0.05, -0.17], [h - 0.0, -0.265], [h - 0.1, -0.29], [h - 0.5, -0.28]].map(([y, z]) => new V(0, y, z));
    const c = new THREE.CatmullRomCurve3(pts), g = new THREE.PlaneGeometry(0.1, 1, 1, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), q = c.getPoint(t); p.setXYZ(i, p.getX(i), q.y + (t > 0.99 && 0 || 0), q.z); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, conYeso(new THREE.MeshStandardMaterial({ color: '#e02f2f', roughness: 0.45, side: THREE.DoubleSide }), this.uYeso));
    m.castShadow = true; m.position.x = Math.min(0.04, this.th * 0.15); this.g.add(m); this.mats.push(m.material); this.lazo = m;
  }
  // Hoja suelta. k: 0 en la derecha, 1 en la izquierda
  hoja(i, k) {
    let m = this.hojas[i];
    if (!m) { m = this.hojas[i] = parche(NH, 1, this.papel, (u, v) => [u, v]); this.g.add(m); }
    m.visible = k > 0 && k < 1; if (!m.visible) return;
    const p = m.geometry.attributes.position, H = this.hp / 2, r = this.th / 2; let x = 0, z = 0.003;
    for (let j = 0; j <= NH; j++) {
      const l = this.wp * j / NH, dl = this.wp / NH;
      const retardo = 0.36 * (l / this.wp), t = Math.min(1, Math.max(0, k * 1.36 - retardo)), s = Math.cos(Math.PI * t);
      const f = Math.min(l / r, this.alfa) * s;
      p.setXYZ(j, x, H, z + 0.004); p.setXYZ(NH + 1 + j, x, -H, z + 0.004);
      x += Math.sin(f) * dl; z += Math.cos(f) * dl;
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  quitarHojas() { for (const m of this.hojas) m.visible = false; }
  // Zona plana de cada página, en coordenadas del libro abierto
  zona() { const x0 = this.th * 0.34, x1 = this.th / 2 + this.wp - this.th * Math.PI / 4; return { x0, x1, y: this.hp / 2, z: this.th / 2 }; }
}

// Las normales deben mirar hacia fuera del bloque (DoubleSide se encarga del resto del sombreado).
function orienta(g, k, s, a) {
  const n = g.attributes.normal, want = k === 'arriba' ? [0, 1, 0] : k === 'abajo' ? [0, -1, 0] : k === 'dentro' ? [-s * Math.cos(a), 0, Math.sin(a)] : [s * Math.sin(a), 0, Math.cos(a)];
  const i = (n.count / 2 | 0) + (k === 'dentro' ? NU / 2 | 0 : 0), d = n.getX(i) * want[0] + n.getY(i) * want[1] + n.getZ(i) * want[2];
  const idx = g.index.array;
  if (d < 0) { for (let j = 0; j < idx.length; j += 3) { const t = idx[j]; idx[j] = idx[j + 1]; idx[j + 1] = t; } g.index.needsUpdate = true; g.computeVertexNormals(); }
}
