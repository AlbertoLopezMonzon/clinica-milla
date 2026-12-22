// Genera pie-plantilla.glb: un pie estilizado (tipo horma) sobre una plantilla a medida.
// Geometría 100 % propia, creada por código. Salida: glTF Binary sin texturas.
// Uso: node make-model.mjs <salida.glb>
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'pie-plantilla.glb';
const L = 1.0;            // largo del pie
const NT = 120;           // divisiones a lo largo
const NS = 48;            // divisiones a lo ancho / alrededor

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
function interp(knots, vals, t) {
  for (let i = 0; i < knots.length - 1; i++) {
    if (t <= knots[i + 1]) {
      const u = smooth(0, 1, (t - knots[i]) / (knots[i + 1] - knots[i]));
      return vals[i] + (vals[i + 1] - vals[i]) * u;
    }
  }
  return vals[vals.length - 1];
}
// Redondeo de talón y dedos: la anchura cae a 0 en los extremos con forma circular.
function envelope(t) {
  if (t < 0.13) { const u = 1 - t / 0.13; return Math.sqrt(Math.max(0, 1 - u * u)); }
  if (t > 0.84) { const u = (t - 0.84) / 0.16; return Math.sqrt(Math.max(0, 1 - u * u)); }
  return 1;
}
const halfWidth = (t) => interp([0, 0.18, 0.32, 0.47, 0.62, 0.74, 0.86, 1], [0.13, 0.145, 0.135, 0.13, 0.168, 0.185, 0.175, 0.15], t) * envelope(t);
// Desplaza el centro: arco interno marcado y dedos hacia el lado del dedo gordo (x negativo = interior).
const centerX = (t) => 0.022 * gauss(t, 0.45, 0.12) - 0.02 * smooth(0.7, 1, t);
// Punta en diagonal: el lado exterior (s>0) acaba antes que el dedo gordo.
const toeSlant = (s, t) => -0.085 * ((s + 1) / 2) ** 1.4 * smooth(0.7, 1, t);
const tParam = (i) => 0.5 - 0.5 * Math.cos(Math.PI * i / NT); // más densidad en talón y punta

function outline(t, s, scale = 1) {
  const x = centerX(t) + s * halfWidth(t) * scale;
  const z = (t + toeSlant(s, t)) * L - L / 2;
  return [x, z];
}

// Superficie superior de la plantilla: arco interno, cazoleta de talón, caída talón→dedos.
function insoleTop(t, s) {
  const base = 0.06 - 0.022 * smooth(0.3, 0.85, t);
  const arch = 0.055 * gauss(t, 0.43, 0.11) * smooth(0.1, -0.85, s);
  const cup = 0.05 * Math.abs(s) ** 3 * (1 - smooth(0.22, 0.45, t));
  const rim = 0.012 * Math.abs(s) ** 6;
  return base + arch + cup + rim;
}
const insoleBottom = (t, s) => 0.004 * (1 - s * s) + 0.006 * gauss(t, 0.45, 0.15);

// --- utilidades de malla ---
function gridGeometry(rows, cols, fn, flip = false) {
  const pos = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) pos.push(...fn(i, j));
  const idx = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
    if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
function finish(g) {
  const m = mergeVertices(g, 1e-5);
  m.computeVertexNormals();
  return m;
}

// --- plantilla: cara superior, inferior y canto ---
const insoleTopGeo = finish(gridGeometry(NT, NS, (i, j) => {
  const t = tParam(i), s = -1 + 2 * j / NS; const [x, z] = outline(t, s, 1.13);
  return [x, insoleTop(t, s), z];
}));
const insoleBottomGeo = finish(gridGeometry(NT, NS, (i, j) => {
  const t = tParam(i), s = -1 + 2 * j / NS; const [x, z] = outline(t, s, 1.13);
  return [x, insoleBottom(t, s), z];
}, true));
// Canto: recorre el contorno (lado interior de talón a punta y vuelta por el exterior).
const RIM = 2 * NT;
const rimPoint = (k) => (k <= NT ? { t: tParam(k), s: -1 } : { t: tParam(2 * NT - k), s: 1 });
const insoleSideGeo = finish(gridGeometry(RIM, 6, (k, j) => {
  const { t, s } = rimPoint(k); const [x, z] = outline(t, s, 1.13);
  const y0 = insoleBottom(t, s), y1 = insoleTop(t, s);
  const u = j / 6; const bulge = 0.006 * Math.sin(Math.PI * u);
  return [x + Math.sign(s) * bulge, y0 + (y1 - y0) * u, z];
}));

// --- pie estilizado: sección superelíptica a lo largo del contorno ---
const footHeight = (t) => interp([0, 0.06, 0.16, 0.3, 0.5, 0.7, 0.82, 0.92, 1], [0.1, 0.3, 0.42, 0.4, 0.21, 0.12, 0.085, 0.06, 0.03], t);
function footPoint(t, a) {
  // a: ángulo alrededor de la sección (0 = abajo, PI = arriba)
  const c = Math.cos(a), sn = Math.sin(a);
  const sx = Math.sign(sn) * Math.abs(sn) ** (2 / 2.6);  // superelipse
  const sy = Math.sign(c) * Math.abs(c) ** (2 / 2.6);
  const s = -sx;                                         // -1 interior, 1 exterior
  const ankle = 1 - smooth(0.28, 0.46, t);
  const lift = sy < 0 ? -sy : 0;
  const taper = 1 - 0.38 * ankle * lift ** 1.6;      // el tobillo es más estrecho que la planta
  const [x, z0] = outline(t, s * 0.96 * taper, 0.92);
  const zPull = 0.05 * ankle * lift ** 2;            // el tobillo se recoge hacia delante del talón
  const floor = insoleTop(t, Math.max(-1, Math.min(1, s * 0.96))) + 0.002;
  let h = footHeight(t);
  let y;
  if (sy >= 0) y = floor - 0.004 * sy;                  // planta apoyada en la plantilla
  else y = floor + h * -sy;
  // separaciones entre dedos en la parte superior y puntas onduladas
  const toes = smooth(0.8, 0.9, t);
  const groove = 0.5 - 0.5 * Math.cos(5 * Math.PI * (s + 0.8));
  if (sy < 0) y -= 0.01 * toes * (1 - groove) * (-sy);
  const tip = 0;
  return [x, y, z0 + tip + zPull];
}
const footGeo = finish(gridGeometry(NT, NS, (i, j) => {
  const t = 0.004 + 0.992 * tParam(i);
  return footPoint(t, (2 * Math.PI * j) / NS);
}));
// --- escritor GLB mínimo ---
const parts = [
  { name: 'Pie', geos: [footGeo], material: 0 },
  { name: 'PlantillaSuperior', geos: [insoleTopGeo], material: 1 },
  { name: 'PlantillaBase', geos: [insoleBottomGeo, insoleSideGeo], material: 2 },
];
const materials = [
  { name: 'Pie', pbrMetallicRoughness: { baseColorFactor: [0.8, 0.72, 0.93, 1], metallicFactor: 0, roughnessFactor: 0.42 } },
  { name: 'PlantillaSuperior', pbrMetallicRoughness: { baseColorFactor: [0.16, 0.05, 0.3, 1], metallicFactor: 0, roughnessFactor: 0.6 } },
  { name: 'PlantillaBase', pbrMetallicRoughness: { baseColorFactor: [0.6, 0.42, 0.95, 1], metallicFactor: 0.15, roughnessFactor: 0.35 } },
];

const chunks = []; let offset = 0;
const bufferViews = [], accessors = [], meshes = [], nodes = [];
function pushView(typed, target) {
  const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  const pad = (4 - (bytes.length % 4)) % 4;
  bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  chunks.push(bytes, Buffer.alloc(pad)); offset += bytes.length + pad;
  return bufferViews.length - 1;
}
for (const part of parts) {
  const primitives = part.geos.map((g) => {
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    const pv = pushView(new Float32Array(p.array), 34962);
    const nv = pushView(new Float32Array(n.array), 34962);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) { const v = p.array[i * 3 + k]; min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); }
    accessors.push({ bufferView: pv, componentType: 5126, count: p.count, type: 'VEC3', min, max });
    const pa = accessors.length - 1;
    accessors.push({ bufferView: nv, componentType: 5126, count: n.count, type: 'VEC3' });
    const na = accessors.length - 1;
    const index = g.getIndex().array;
    const big = p.count > 65535;
    const iv = pushView(big ? new Uint32Array(index) : new Uint16Array(index), 34963);
    accessors.push({ bufferView: iv, componentType: big ? 5125 : 5123, count: index.length, type: 'SCALAR' });
    return { attributes: { POSITION: pa, NORMAL: na }, indices: accessors.length - 1, material: part.material };
  });
  meshes.push({ name: part.name, primitives });
  nodes.push({ name: part.name, mesh: meshes.length - 1 });
}
const bin = Buffer.concat(chunks);
const gltf = {
  asset: { version: '2.0', generator: 'make-model.mjs (Clínica Podológica J. V. Milla, modelo propio)', copyright: 'Modelo propio, dedicado al dominio público (CC0 1.0)' },
  scene: 0,
  scenes: [{ name: 'Escena', nodes: [nodes.length] }],
  nodes: [...nodes, { name: 'PiePlantilla', children: nodes.map((_, i) => i) }],
  meshes, materials, accessors, bufferViews,
  buffers: [{ byteLength: bin.length }],
};
let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
const total = 12 + 8 + json.length + 8 + bin.length; header.writeUInt32LE(total, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
writeFileSync(OUT, Buffer.concat([header, jh, json, bh, bin]));
console.log(`${OUT}: ${(total / 1024).toFixed(0)} KB`);
