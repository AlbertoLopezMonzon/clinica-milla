/* Plantilla 3D procedural de la Clínica Milla.
   Geometría generada en código a partir de la huella del rótulo real (sin modelos descargados).
   Three.js (MIT) servido desde el propio repositorio. */
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const PAPER = "#f2efe8";
const SLATE = "#3f5878";
const ACCENT = "#9cbcf0";
// Huella del rótulo (coordenadas SVG originales).
const SOLE = [
  [180, 200], [140, 205, 128, 255, 134, 310], [140, 370, 156, 430, 196, 432], [236, 432, 252, 380, 250, 330],
  [248, 280, 240, 230, 214, 205], [204, 197, 192, 198, 180, 200],
];
const TOES = [[226, 158, 28], [178, 152, 18], [146, 170, 15], [122, 198, 13], [108, 232, 11]];
const BOX = { minX: 100, maxX: 260, minY: 120, maxY: 440 }; // marco del mapa de presión
const CENTER = { x: 180, y: 300 };
const SCALE = 1 / 150;

/** Forma de la suela en el plano XY (y invertida: el SVG crece hacia abajo). */
function soleShape() {
  const s = new THREE.Shape();
  const [start, ...curves] = SOLE;
  s.moveTo(start[0], -start[1]);
  curves.forEach(([a, b, c, d, e, f]) => s.bezierCurveTo(a, -b, c, -d, e, -f));
  return s;
}

/** Mapa de presión plantar pintado en un canvas, en las mismas coordenadas que la suela. */
function pressureTexture(size) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  const W = BOX.maxX - BOX.minX;
  const H = BOX.maxY - BOX.minY;
  g.setTransform(size / W, 0, 0, size / H, -BOX.minX * size / W, -BOX.minY * size / H);
  g.fillStyle = PAPER;
  g.fillRect(BOX.minX, BOX.minY, W, H);
  // Zonas de apoyo: talón y antepié, en la gama de azules de la clínica.
  const zone = (x, y, r, color) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(242,239,232,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  zone(198, 392, 70, "rgba(44,64,92,.95)");
  zone(216, 236, 60, "rgba(52,74,104,.9)");
  zone(150, 300, 40, "rgba(120,156,214,.8)");
  zone(198, 392, 30, "rgba(156,188,240,.9)");
  zone(216, 236, 24, "rgba(156,188,240,.85)");
  // Curvas de nivel concéntricas.
  g.strokeStyle = "rgba(20,26,33,.45)";
  g.lineWidth = 0.9;
  [[198, 395], [214, 238]].forEach(([x, y]) => {
    for (let r = 8; r < 70; r += 8) { g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0.1, 0, Math.PI * 2); g.stroke(); }
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.repeat.set(1 / W, 1 / H);
  tex.offset.set(-BOX.minX / W, BOX.maxY / H); // v = (maxY - svgY) / H → arriba del canvas = minY
  return tex;
}

/** Sombra de contacto suave (textura radial en un plano). */
function contactShadow() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(20,26,33,.38)");
  grad.addColorStop(1, "rgba(20,26,33,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function buildInsole(mobile) {
  const group = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(soleShape(), {
    depth: 16, bevelEnabled: true, bevelThickness: 6, bevelSize: 5, bevelSegments: mobile ? 4 : 8, curveSegments: mobile ? 40 : 72,
  });
  geo.translate(-CENTER.x, CENTER.y, 0);
  // Forma de plantilla real: talonera, arco interno y balancín de talón a dedos.
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + CENTER.x;          // coordenadas SVG
    const svgY = CENTER.y - pos.getY(i);
    const t = (svgY - 200) / 232;               // 0 = antepié, 1 = talón
    const rocker = 26 * Math.pow(t - 0.45, 2);
    const medial = Math.min(1, Math.max(0, (x - 196) / 46));
    const arch = 20 * Math.exp(-Math.pow(svgY - 330, 2) / 2200) * medial;
    const cup = 10 * Math.max(0, t - 0.7) * (Math.abs(x - 196) / 56);
    pos.setZ(i, pos.getZ(i) + rocker + arch + cup);
  }
  geo.computeVertexNormals();
  const cap = new THREE.MeshPhysicalMaterial({ map: pressureTexture(mobile ? 512 : 1024), roughness: 0.9, envMapIntensity: 0.32 }); // tapa mate: que se lea el mapa
  const side = new THREE.MeshPhysicalMaterial({ color: SLATE, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  const sole = new THREE.Mesh(geo, [cap, side]); // grupo 0: tapas, grupo 1: laterales
  group.add(sole);

  const toeMat = new THREE.MeshPhysicalMaterial({ color: ACCENT, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
  const seg = mobile ? 28 : 48;
  TOES.forEach(([x, y, r], i) => {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg / 2), i === 0 ? toeMat : toeMat.clone());
    toe.scale.set(1, 1, 0.62);
    toe.position.set(x - CENTER.x, -(y - CENTER.y), 14);
    toe.userData.base = toe.position.z;
    toe.userData.phase = i * 0.55;
    group.add(toe);
  });
  group.scale.setScalar(SCALE);
  return group;
}

/** Arranca la escena. Devuelve false si no hay WebGL (se queda el respaldo en SVG). */
export function mountInsole(host, { reduceMotion }) {
  const canvas = host.querySelector("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return false;
  }
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // conserva los azules del mapa
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight("#fff4e6", 0.9);
  key.position.set(2, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#cfe0ff", 0.9);
  rim.position.set(-3, 1.5, -2);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.35, 6.2);
  camera.lookAt(0, 0, 0);

  const rig = new THREE.Group();          // recibe cursor y scroll
  const insole = buildInsole(mobile);
  rig.add(insole);
  scene.add(rig);
  const shadow = contactShadow();
  shadow.position.y = -1.35;
  scene.add(shadow);

  // Postura base: de canto y girada, enseñando el mapa de presión.
  const base = { rx: -0.55, ry: -0.5, rz: -0.32 };
  const state = { rx: base.rx, ry: base.ry, tx: 0, ty: 0, sx: 0, sy: 0, scroll: 0 };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);

  let visible = true;
  let raf = 0;
  const t0 = performance.now();

  const frame = () => {
    raf = 0;
    const t = (performance.now() - t0) / 1000;
    // Inercia: siempre desde el valor actual hacia el objetivo (interrumpible).
    state.sx += (state.tx - state.sx) * 0.06;
    state.sy += (state.ty - state.sy) * 0.06;
    const p = state.scroll;
    rig.rotation.set(base.rx + state.sy * 0.35 + p * 0.9, base.ry + state.sx * 0.6 + p * 1.6 + Math.sin(t * 0.45) * 0.05, base.rz);
    rig.position.y = Math.sin(t * 0.9) * 0.05 - p * 0.6;
    insole.children.forEach((m) => { if (m.userData.base !== undefined) m.position.z = m.userData.base + Math.sin(t * 1.4 + m.userData.phase) * 2.2; });
    shadow.material.opacity = 0.9 - p * 0.6;
    shadow.scale.setScalar(1 - Math.sin(t * 0.9) * 0.04);
    renderer.render(scene, camera);
    if (visible && !reduceMotion.matches) raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

  if (reduceMotion.matches) {
    frame(); // una sola imagen fija, sin bucle de animación
  } else {
    start();
  }

  const hero = host.closest(".hero");
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    state.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    state.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    start();
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { state.tx = 0; state.ty = 0; start(); });
  window.addEventListener("scroll", () => {
    const r = hero.getBoundingClientRect();
    state.scroll = Math.min(1, Math.max(0, -r.top / r.height));
    if (reduceMotion.matches) frame(); else start();
  }, { passive: true });

  // Pausa fuera de pantalla y con la pestaña oculta (batería en móvil).
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); }).observe(host);
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) start(); });
  reduceMotion.addEventListener("change", start);

  host.classList.add("is-3d");
  return true;
}
