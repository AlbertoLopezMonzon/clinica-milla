/* Pie 3D azul de la v2 (huella del rótulo extruida), rehecho liso y pulido para la v6.
   Misma forma que js/logo3d.js de la v2: suela + cinco dedos. Mejoras: biselado ancho con
   muchos segmentos, vértices fusionados y normales suavizadas (sin aristas), material claro
   con barniz, luz de estudio y movimiento continuo. Three.js (MIT) servido desde el repo. */
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { mergeVertices } from "./vendor/BufferGeometryUtils.js";

// La huella de la v2 (mismas coordenadas SVG).
const SOLE = [[180, 200], [140, 205, 128, 255, 134, 310], [140, 370, 156, 430, 196, 432],
  [236, 432, 252, 380, 250, 330], [248, 280, 240, 230, 214, 205], [204, 197, 192, 198, 180, 200]];
const TOES = [[226, 158, 28], [178, 152, 18], [146, 170, 15], [122, 198, 13], [108, 232, 11]];

const soleShape = () => {
  const s = new THREE.Shape();
  const [start, ...curves] = SOLE;
  s.moveTo(start[0], -start[1]);
  curves.forEach(([a, b, c, d, e, f]) => s.bezierCurveTo(a, -b, c, -d, e, -f));
  return s;
};
const toeShape = (x, y, r) => { const s = new THREE.Shape(); s.absarc(x, -y, r, 0, Math.PI * 2, false); return s; };

/** Abomba las dos caras como un canto rodado (más alto en el centro, cae hacia el borde). */
function dome(geo, height) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const rx = (bb.max.x - bb.min.x) / 2, ry = (bb.max.y - bb.min.y) / 2;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const dx = (pos.getX(i) - cx) / rx, dy = (pos.getY(i) - cy) / ry;
    const k = Math.max(0, 1 - (dx * dx + dy * dy));
    const side = Math.sign(pos.getZ(i) - cz) || 1;
    pos.setZ(i, pos.getZ(i) + side * height * k * k);
  }
}

/** Extrusión "canto rodado": bisel ancho y redondo, luego normales suaves. */
function pebble(shape, size, mobile) {
  const bevel = Math.min(9, size * 0.34);
  let geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(2, size * 0.12), curveSegments: mobile ? 64 : 112,
    bevelEnabled: true, bevelThickness: bevel * 1.25, bevelSize: bevel, bevelOffset: -bevel * 0.35, bevelSegments: mobile ? 10 : 16,
  });
  geo.deleteAttribute("uv");             // las UV impiden fusionar los vértices de las costuras
  dome(geo, size * 0.55);                // caras abombadas: la luz dibuja el volumen
  geo = mergeVertices(geo, 1e-3);
  geo.computeVertexNormals();            // sombreado liso: sin aristas entre tapa y bisel
  return geo;
}

function buildFoot(mobile) {
  const inner = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#7fa5e2", roughness: 0.22, metalness: 0.05,
    clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.5, sheenRoughness: 0.45, sheenColor: new THREE.Color("#dfe9fb"),
    envMapIntensity: 1.1,
  });
  const pieces = [];
  const sole = new THREE.Mesh(pebble(soleShape(), 60, mobile), mat);
  inner.add(sole);
  TOES.forEach(([x, y, r], i) => {
    const m = mat.clone();
    m.color.offsetHSL(0, 0, 0.03 + i * 0.012); // cada dedo un poco más claro, como en la v2
    const toe = new THREE.Mesh(pebble(toeShape(x, y, r), r, mobile), m);
    toe.userData.phase = i * 0.9;
    pieces.push(toe);
    inner.add(toe);
  });
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  inner.position.copy(center).negate();
  const pivot = new THREE.Group();
  pivot.add(inner);
  pivot.scale.setScalar(3 / Math.max(size.x, size.y));
  return { pivot, pieces };
}

function softShadow() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(20,26,33,.32)");
  grad.addColorStop(1, "rgba(20,26,33,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/** Monta la escena. Devuelve false si no hay WebGL. */
export function mountFoot(host, { reduceMotion }) {
  const canvas = host.querySelector("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return false;
  }
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  // Luz de estudio: clave cálida, relleno frío, contra azul y una luz que recorre el pie (v2).
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9d6ea", 0.6));
  const key = new THREE.DirectionalLight("#fff4e6", 1.2); key.position.set(3, 4, 6); scene.add(key);
  const fill = new THREE.DirectionalLight("#cfe0ff", 0.5); fill.position.set(-5, -1, 3); scene.add(fill);
  const back = new THREE.PointLight("#8fb8ff", 1.4, 20); back.position.set(-3, 2, -4); scene.add(back);
  const sweep = new THREE.PointLight("#ffffff", 1.2, 18); scene.add(sweep);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.15, 9);

  const { pivot, pieces } = buildFoot(mobile);
  const root = new THREE.Group();
  root.add(pivot);
  scene.add(root);
  const shadow = softShadow();
  shadow.position.set(0, -1.85, -0.3);
  scene.add(shadow);

  const state = { tx: 0, ty: 0, cx: 0, cy: 0, scroll: 0, sScroll: 0 };
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const visibleH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    root.scale.setScalar(Math.min(1, Math.min(visibleH, visibleH * camera.aspect) / 4.2));
  };
  resize();
  new ResizeObserver(resize).observe(host);

  let visible = true;
  let raf = 0;
  const t0 = performance.now();

  const frame = () => {
    raf = 0;
    const still = reduceMotion.matches;
    const t = still ? 2.2 : (performance.now() - t0) / 1000;
    const enter = still ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.6), 3); // entrada con giro, como en la v2
    // Inercia: siempre desde el valor actual (interrumpible).
    state.cx += (state.tx - state.cx) * 0.07;
    state.cy += (state.ty - state.cy) * 0.07;
    state.sScroll += (state.scroll - state.sScroll) * 0.1;
    const p = state.sScroll;
    // Movimiento continuo visible: vaivén amplio + flotación, más cursor y scroll.
    pivot.rotation.y = (1 - enter) * -Math.PI * 1.6 + Math.sin(t * 0.7) * 1.0 + state.cx * 0.7 + p * 1.4; // vaivén amplio continuo (±57°), nunca de canto
    pivot.rotation.x = -0.18 + Math.sin(t * 0.45) * 0.14 + state.cy * 0.45 - p * 0.5;
    pivot.rotation.z = Math.sin(t * 0.35) * 0.06;
    pivot.position.y = Math.sin(t * 1.1) * 0.12 - p * 0.8;
    pieces.forEach((toe) => { toe.position.z = Math.sin(t * 1.3 + toe.userData.phase) * 3 * enter; });
    const a = t * 0.5;
    sweep.position.set(Math.cos(a) * 4.2, 1.2 + Math.sin(a * 0.8) * 1.6, 3.2 + Math.sin(a) * 1.4);
    shadow.scale.set(1 - Math.sin(t * 1.1) * 0.08, 1, 1);
    shadow.material.opacity = (1 - p * 0.7) * enter;
    renderer.render(scene, camera);
    if (visible && !still) raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
  frame();

  const hero = host.closest(".hero");
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    state.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    state.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    start();
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { state.tx = 0; state.ty = 0; });
  window.addEventListener("scroll", () => {
    const r = hero.getBoundingClientRect();
    state.scroll = Math.min(1, Math.max(0, -r.top / r.height));
    if (reduceMotion.matches) frame(); else start();
  }, { passive: true });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); }).observe(host);
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) start(); });
  reduceMotion.addEventListener("change", () => { frame(); start(); });

  host.classList.add("is-3d");
  return true;
}
