// Modelo 3D de la preview: carga pie-plantilla.glb, lo encuadra, lo gira despacio y responde al ratón o al dedo.
// Si no hay WebGL, falla la carga o el navegador no admite módulos, se queda la imagen fija (pie-plantilla.webp).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = 'pie-plantilla.glb';
const TURN_SPEED = 0.22;          // rad/s de la rotación continua
const TILT = 0.38;                // inclinación base para ver la plantilla desde arriba
const PARALLAX_YAW = 0.35;        // giro extra máximo con el puntero
const PARALLAX_PITCH = 0.14;
const EASE = 0.06;                // suavizado del puntero por fotograma
const MAX_DPR = 2;

const root = document.documentElement;
const canvas = document.querySelector('.model__canvas');
const params = new URLSearchParams(location.search);
const posterMode = params.has('poster');      // solo para generar la imagen fija de respaldo
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function hasWebGL() {
  try {
    const test = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl')));
  } catch {
    return false;
  }
}

function upgradeMaterial(source) {
  // Mantiene color y texturas del .glb y añade barniz y brillo satinado para el acabado de estudio.
  const m = new THREE.MeshPhysicalMaterial({
    color: source.color, map: source.map, normalMap: source.normalMap,
    roughness: source.roughness, metalness: source.metalness,
    roughnessMap: source.roughnessMap, metalnessMap: source.metalnessMap,
    clearcoat: 0.45, clearcoatRoughness: 0.35,
    sheen: 0.35, sheenColor: new THREE.Color('#c7a4ff'), sheenRoughness: 0.5,
  });
  m.name = source.name;
  source.dispose();
  return m;
}

function contactShadow(width, depth) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10,2,22,0.75)');
  grad.addColorStop(1, 'rgba(10,2,22,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.5, depth * 1.25),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function createStage() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: posterMode });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff4fb', 1.7);
  key.position.set(2.5, 3.5, 2.5);
  const rim = new THREE.DirectionalLight('#a77bff', 3.2);
  rim.position.set(-3, 1.2, -2.5);
  scene.add(key, rim, new THREE.HemisphereLight('#dccaff', '#2a0d4d', 0.7));

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  return { renderer, scene, camera };
}

function frameModel(gltfScene) {
  const pivot = new THREE.Group();
  gltfScene.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.material = upgradeMaterial(o.material);
  });
  const box = new THREE.Box3().setFromObject(gltfScene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  gltfScene.position.sub(center);                     // centrado en el origen
  const shadow = contactShadow(size.x, size.z);
  shadow.position.y = -size.y / 2 - 0.004;
  pivot.add(gltfScene, shadow);
  const radius = size.length() / 2;
  return { pivot, radius };
}

// Encuadre definido en CSS (--model-y, --model-fill-h, --model-fill-w) para que cambie con el diseño.
function readFraming() {
  const css = getComputedStyle(root);
  const num = (name, fallback) => parseFloat(css.getPropertyValue(name)) || fallback;
  return { centerY: num('--model-y', 0.5), fillH: num('--model-fill-h', 0.5), fillW: num('--model-fill-w', 0.8) };
}

function fitCamera(camera, renderer, radius) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const { centerY, fillH, fillW } = readFraming();
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const byHeight = radius / (fillH * halfTan);
  const byWidth = radius / (fillW * halfTan * camera.aspect);
  camera.setViewOffset(w, h, 0, (0.5 - centerY) * h, w, h);
  camera.position.set(0, 0, Math.max(byHeight, byWidth));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}

function trackPointer(target) {
  const set = (x, y) => {
    target.x = (x / window.innerWidth) * 2 - 1;
    target.y = (y / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', (e) => set(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) set(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });
}

async function start() {
  if (!canvas || !hasWebGL()) return;

  let stage;
  try {
    stage = createStage();
  } catch {
    return; // sin contexto WebGL utilizable: se queda la imagen fija
  }
  const { renderer, scene, camera } = stage;

  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  } catch {
    renderer.dispose();
    return; // el .glb no cargó: se queda la imagen fija
  }

  const { pivot, radius } = frameModel(gltf.scene);
  scene.add(pivot);
  fitCamera(camera, renderer, radius);

  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  trackPointer(pointer);

  const clock = new THREE.Clock();
  let spin = 1.4; // mismo ángulo que la imagen fija, para que el fundido no salte
  let running = false;

  const pose = () => {
    pivot.rotation.set(TILT + eased.y * PARALLAX_PITCH, spin + eased.x * PARALLAX_YAW, 0);
  };
  const renderStill = () => { pose(); renderer.render(scene, camera); };

  const tick = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    spin += dt * TURN_SPEED;
    eased.x += (pointer.x - eased.x) * EASE;
    eased.y += (pointer.y - eased.y) * EASE;
    pivot.position.y = Math.sin(clock.elapsedTime * 0.9) * radius * 0.025;
    root.style.setProperty('--px', eased.x.toFixed(3));
    root.style.setProperty('--py', eased.y.toFixed(3));
    pose();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };

  const applyMotionPreference = () => {
    const still = reducedMotion.matches || posterMode;
    if (still) {
      running = false;
      root.style.setProperty('--px', '0');
      root.style.setProperty('--py', '0');
      eased.x = eased.y = 0;
      pivot.position.y = 0;
      renderStill();
    } else if (!running) {
      running = true;
      clock.getDelta();
      requestAnimationFrame(tick);
    }
  };

  window.addEventListener('resize', () => {
    fitCamera(camera, renderer, radius);
    if (!running) renderStill();
  });
  reducedMotion.addEventListener('change', applyMotionPreference);

  applyMotionPreference();
  if (!running) renderStill();
  requestAnimationFrame(() => {
    root.classList.add('is-3d');
    root.dataset.model = 'ready';
  });
}

start();
