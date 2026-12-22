// Escena 3D: pie realista (.glb), plantilla con mapa de presiones y estela de luz.
// No sabe nada del scroll: recibe un estado (ver choreography.js) y lo dibuja.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MAX_DPR_DESKTOP = 1.75;
const MAX_DPR_TOUCH = 1.5;      // móvil: menos píxeles, menos batería
const LOAD_TIMEOUT_MS = 12000;  // si el modelo no llega, se queda el póster
const LILAC = new THREE.Color('#9b6bff');   // tinte de la silueta morada
const FOV = 28;
const FADE_BAND = 0.08;   // m: la pierna se desvanece en esta franja antes del corte

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

/** Materiales de piel y uña: conservan el color del .glb, añaden brillo de piel y fundido de la pierna. */
function skinMaterial(source, topY, isNail) {
  const m = new THREE.MeshPhysicalMaterial({
    map: source.map, vertexColors: source.vertexColors,
    roughness: isNail ? 0.25 : 0.62, metalness: 0,
    color: isNail ? new THREE.Color('#e8cfc8') : source.color,
    clearcoat: isNail ? 0.6 : 0.08, clearcoatRoughness: isNail ? 0.15 : 0.6,
    sheen: isNail ? 0 : 0.5, sheenColor: new THREE.Color('#ffc2b0'), sheenRoughness: 0.6,
    transparent: true,
  });
  m.name = source.name;
  m.userData.fade = { value: topY };
  m.userData.baseColor = m.color.clone();
  m.userData.baseSheen = m.sheen;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTopY = m.userData.fade;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLocalY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalY = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLocalY;\nuniform float uTopY;')
      .replace('#include <dithering_fragment>',
        `#include <dithering_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(uTopY - ${FADE_BAND.toFixed(3)}, uTopY - 0.004, vLocalY);`);
  };
  source.dispose();
  return m;
}

/** Huella: casco convexo de los vértices de la planta, ampliado y suavizado. */
function footprint(geometry, matrix) {
  const pos = geometry.getAttribute('position');
  const v = new THREE.Vector3();
  const pts = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
    if (v.y < 0.012) pts.push(new THREE.Vector2(v.x, v.z));
  }
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [], upper = [];
  for (const p of pts) { while (lower.length > 1 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  for (const p of [...pts].reverse()) { while (upper.length > 1 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  let hull = lower.slice(0, -1).concat(upper.slice(0, -1));
  const c = hull.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(hull.length);
  hull = hull.map((p) => p.clone().sub(c).multiplyScalar(1.07).add(c));
  for (let k = 0; k < 3; k++) {         // Chaikin: esquinas redondeadas
    const out = [];
    hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length]; out.push(p.clone().lerp(q, 0.25), p.clone().lerp(q, 0.75)); });
    hull = out;
  }
  return hull;
}

const PRESSURE_FRAG = /* glsl */`
  uniform float uPressure; uniform float uOpacity; uniform vec4 uBox; uniform float uMedial;
  varying vec2 vXZ;
  float pad(vec2 p, vec2 c, float r, float w) { vec2 d = (p - c) / vec2(r, r * 0.36); return w * exp(-dot(d, d)); }
  void main() {
    // u: -1 exterior .. 1 interior; v: 0 talón .. 1 dedos
    float v = (vXZ.y - uBox.z) / (uBox.w - uBox.z);
    float u = ((vXZ.x - uBox.x) / (uBox.y - uBox.x) * 2.0 - 1.0) * uMedial;
    vec2 p = vec2(u, v);
    float h = pad(p, vec2(0.0, 0.11), 0.42, 1.0)
            + pad(p, vec2(-0.42, 0.42), 0.32, 0.38)
            + pad(p, vec2(0.42, 0.71), 0.26, 0.95) + pad(p, vec2(0.12, 0.73), 0.24, 0.78)
            + pad(p, vec2(-0.18, 0.71), 0.24, 0.62) + pad(p, vec2(-0.45, 0.67), 0.22, 0.5)
            + pad(p, vec2(0.46, 0.93), 0.2, 0.85) + pad(p, vec2(0.12, 0.9), 0.13, 0.42)
            + pad(p, vec2(-0.1, 0.87), 0.12, 0.38) + pad(p, vec2(-0.3, 0.83), 0.11, 0.33)
            + pad(p, vec2(-0.48, 0.79), 0.1, 0.28);
    float wave = smoothstep(v - 0.16, v + 0.02, uPressure * 1.2);   // avanza del talón a los dedos
    h = clamp(h * wave * 0.85, 0.0, 1.0);
    vec3 col = mix(vec3(0.1, 0.08, 0.32), vec3(0.24, 0.32, 0.9), smoothstep(0.0, 0.25, h));
    col = mix(col, vec3(0.62, 0.3, 0.9), smoothstep(0.25, 0.5, h));
    col = mix(col, vec3(0.95, 0.34, 0.5), smoothstep(0.5, 0.72, h));
    col = mix(col, vec3(1.0, 0.66, 0.3), smoothstep(0.72, 0.92, h));
    col = mix(col, vec3(1.0, 0.93, 0.78), smoothstep(0.92, 1.0, h));
    float iso = smoothstep(0.92, 1.0, fract(h * 7.0)) * step(0.08, h) * 0.35;   // isobaras
    vec2 cell = fract(vXZ * 220.0) - 0.5;                                       // sensores
    float dots = 1.0 - smoothstep(0.18, 0.32, length(cell));
    col += iso + dots * h * 0.25;
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }`;

function buildInsole(hull) {
  const shape = new THREE.Shape(hull.map((p) => new THREE.Vector2(p.x, -p.y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 3, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.0085, 0);
  const box = new THREE.Box2().setFromPoints(hull);
  const base = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#3a1670', roughness: 0.45, clearcoat: 0.6, transparent: true }));
  const top = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 24).rotateX(-Math.PI / 2).translate(0, 0.0003, 0),
    new THREE.ShaderMaterial({
      uniforms: { uPressure: { value: 0 }, uOpacity: { value: 0 }, uBox: { value: new THREE.Vector4(box.min.x, box.max.x, box.min.y, box.max.y) }, uMedial: { value: 1 } },
      vertexShader: 'varying vec2 vXZ; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vXZ = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: PRESSURE_FRAG, transparent: true, depthWrite: false,
    }),
  );
  const group = new THREE.Group();
  group.add(base, top);
  return { group, base, top };
}

function buildTrail() {
  // sigue al talón: del apoyo en el suelo a donde queda cuando el pie despega (ver KEYS escena 5)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.003, -0.13), new THREE.Vector3(0, 0.012, -0.06),
    new THREE.Vector3(0, 0.05, 0.03), new THREE.Vector3(0, 0.115, 0.1),
  ]);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTrail: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTrail; uniform float uGain; varying vec2 vUv;
      void main(){
        float head = uTrail * 1.1;
        float a = smoothstep(head - 0.55, head, vUv.x) * (1.0 - smoothstep(head, head + 0.02, vUv.x));
        gl_FragColor = vec4(mix(vec3(0.72,0.55,1.0), vec3(1.0,0.95,1.0), a), a * uGain * smoothstep(0.0, 0.08, uTrail));
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.004, 10, false), mat);
  const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.013, 12, false), mat.clone());
  halo.material.uniforms = { uTrail: mat.uniforms.uTrail, uGain: { value: 0.35 } };
  core.material.uniforms.uGain = { value: 1 };
  group.add(halo, core);
  group.userData.uniforms = mat.uniforms;
  return group;
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}

export async function createScene(canvas, modelUrl, { bonesUrl = null, preserve = false, onLost = () => {}, onRestored = () => {} } = {}) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, touch ? MAX_DPR_TOUCH : MAX_DPR_DESKTOP);
  // con densidad alta el antialiasing apenas se nota y cuesta el doble
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5, alpha: true, preserveDrawingBuffer: preserve, powerPreference: 'default' });
  renderer.setPixelRatio(dpr);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
  canvas.addEventListener('webglcontextrestored', () => onRestored());   // three vuelve a subir geometría y texturas
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  pmrem.dispose();
  const key = new THREE.DirectionalLight('#fff1ea', 2.0); key.position.set(0.6, 1.2, 0.8);
  const rim = new THREE.DirectionalLight('#a77bff', 2.6); rim.position.set(-0.8, 0.4, -1);
  scene.add(key, rim, new THREE.HemisphereLight('#e7d6ff', '#2a0d4d', 0.6));

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.005, 20);

  const loader = new GLTFLoader();
  // el esqueleto es opcional: si no llega, la pisada se queda con la plantilla y el mapa
  const bonesPromise = bonesUrl ? withTimeout(loader.loadAsync(bonesUrl), LOAD_TIMEOUT_MS).catch(() => null) : Promise.resolve(null);
  const gltf = await withTimeout(loader.loadAsync(modelUrl), LOAD_TIMEOUT_MS);
  const foot = gltf.scene;
  const box = new THREE.Box3().setFromObject(foot);
  foot.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const topY = box.max.y - box.min.y;
  const materials = [];
  foot.traverse((o) => {
    if (o.isMesh && o.material) {
      o.material = skinMaterial(o.material, topY, /un/i.test(o.material.name || o.name));
      materials.push(o.material);
    }
  });

  const pivot = new THREE.Group();     // gira y se desplaza el pie
  pivot.add(foot);
  pivot.updateMatrixWorld(true);
  let footMesh = null;
  foot.traverse((o) => { if (o.isMesh && !/un/i.test(o.material.name) && !footMesh) footMesh = o; });
  if (!footMesh) throw new Error('el .glb no tiene malla de pie'); // main.js lo trata como fallo y muestra el póster
  foot.updateMatrixWorld(true);
  const hull = footprint(footMesh.geometry, footMesh.matrixWorld);
  const insole = buildInsole(hull);
  // lado interior (dedo gordo): el punto de la planta más adelantado
  insole.top.material.uniforms.uMedial.value = Math.sign(hull.reduce((a, p) => (p.y > a.y ? p : a)).x) || 1;
  const trail = buildTrail();
  // esqueleto (NIH 3D, CC BY 4.0): lectura biomecánica para la escena de la pisada
  const bonesGltf = await bonesPromise;
  const bonesGroup = new THREE.Group();
  const bonesMaterial = new THREE.MeshPhysicalMaterial({
    color: '#efe6d8', roughness: 0.42, clearcoat: 0.4, emissive: new THREE.Color('#8f63ff'), emissiveIntensity: 0.18, transparent: true, opacity: 0,
  });
  if (bonesGltf) {
    bonesGltf.scene.traverse((o) => { if (o.isMesh) { o.material.dispose(); o.material = bonesMaterial; } });
    bonesGroup.add(bonesGltf.scene);
  }
  pivot.add(bonesGroup);
  const skinMeshes = [];
  foot.traverse((o) => { if (o.isMesh) skinMeshes.push(o); });

  const stage = new THREE.Group();
  stage.add(pivot, insole.group, trail);
  scene.add(stage);

  const target = new THREE.Vector3();
  // el lienzo mide 100lvh (CSS): no cambia cuando la barra del navegador móvil aparece o desaparece
  const size = new THREE.Vector2();
  function resize() {
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
    renderer.getSize(size);
  }
  resize();

  /** Dibuja un estado. s: ver choreography.js */
  function render(s) {
    const w = size.x, h = size.y;
    camera.aspect = w / h;
    pivot.position.set(0, s.lift, s.walk);
    pivot.rotation.set(s.heelUp, s.yaw, 0, 'YXZ');
    materials.forEach((m) => {
      m.opacity = s.skin;
      m.depthWrite = s.skin > 0.95;
      // silueta morada: la piel se tiñe de lila y brilla un poco (tint 0 = piel real, 1 = silueta)
      const t = s.tint || 0;
      m.color.copy(m.userData.baseColor).lerp(LILAC, t);
      m.emissive.copy(LILAC).multiplyScalar(0.55 * t);
      m.sheen = (m.userData.baseSheen) * (1 - t);
    });
    skinMeshes.forEach((m) => { m.visible = s.skin > 0.01; });
    bonesGroup.visible = s.bones > 0.01;
    bonesMaterial.opacity = s.bones;
    bonesMaterial.depthWrite = s.bones > 0.95;
    insole.group.visible = s.insole > 0.001;
    insole.base.material.opacity = s.insole;
    insole.top.material.uniforms.uOpacity.value = s.insole;
    insole.top.material.uniforms.uPressure.value = s.pressure;
    trail.visible = s.trail > 0.001;
    trail.userData.uniforms.uTrail.value = s.trail;
    target.set(s.tx, s.ty, s.tz);
    camera.position.set(
      target.x + Math.sin(s.orbit) * Math.cos(s.pitch) * s.dist,
      target.y + Math.sin(s.pitch) * s.dist,
      target.z + Math.cos(s.orbit) * Math.cos(s.pitch) * s.dist,
    );
    camera.lookAt(target);
    camera.setViewOffset(w, h, -s.shiftX * w, (0.5 - s.centerY) * h, w, h);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  return { render, resize, renderer, dispose: () => renderer.dispose() };
}
