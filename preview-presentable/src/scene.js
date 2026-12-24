// Motor 3D. Un solo lienzo y dos vistas: 'paso' (pie de perfil, portada) y 'pisada' (huesos desde arriba).
// No sabe nada del scroll: recibe un estado y lo dibuja. Se compila a js/scene.js (ver README).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Box3, Vector2, Vector3, Vector4, Color,
  PlaneGeometry, MeshPhysicalMaterial, ShaderMaterial, CanvasTexture, DirectionalLight, HemisphereLight,
  PMREMGenerator, ACESFilmicToneMapping, AdditiveBlending,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const MAX_DPR_TOUCH = 1.5;
const MAX_DPR_DESKTOP = 1.75;
const LOAD_TIMEOUT_MS = 12000;
const LEG_FADE_M = 0.095;       // la pierna se desvanece en esta franja antes del corte del modelo
const SOLE_Y_M = 0.012;         // vértices por debajo de esta altura: planta del pie
const MAX_HEEL_RAD = 0.55;
const BONES_YAW = 0.2;         // rad: alinea el eje del esqueleto con el de la silueta
const TRAIL_W = 96, TRAIL_H = 160;
const PAD = { w: 0.2, h: 0.34 };

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

// el pie se dobla por el antepié, como al andar: los dedos se quedan apoyados y el talón sube
const BEND = /* glsl */`
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vH = wp.y;
  float bend = uHeel * (1.0 - smoothstep(uBall - 0.03, uBall + 0.022, wp.z));
  float cs = cos(bend), sn = sin(bend);
  vec2 q = vec2(wp.y - 0.006, wp.z - uBall);
  wp.yz = vec2(q.x * cs - q.y * sn + 0.006, q.x * sn + q.y * cs + uBall);
  vH = max(vH, wp.y + 0.012 * step(0.001, uHeel));
  vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
  wn.yz = vec2(wn.y * cs - wn.z * sn, wn.y * sn + wn.z * cs);
  vNormal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;`;

function skinMaterial(src, isNail, uni) {
  const m = new MeshPhysicalMaterial({
    vertexColors: src.vertexColors, color: isNail ? new Color('#e6cdc3') : src.color,
    roughness: isNail ? 0.28 : 0.6, clearcoat: isNail ? 0.5 : 0.06, clearcoatRoughness: 0.4,
    sheen: isNail ? 0 : 0.35, sheenColor: new Color('#ffc9b4'), sheenRoughness: 0.6, transparent: true,
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying float vH; uniform float uHeel; uniform float uBall;`)
      .replace('#include <project_vertex>', BEND);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float uTopY;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(uTopY - ${LEG_FADE_M.toFixed(3)}, uTopY - 0.004, vH);`);
  };
  return m;
}

// silueta azul translúcida: borde marcado, centro casi vacío. Se ve el esqueleto dentro.
const ghostMaterial = () => new ShaderMaterial({
  uniforms: { uColor: { value: new Color('#86a0c9') }, uAlpha: { value: 0.75 }, uCut: { value: 0.075 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){ vec4 w = modelMatrix * vec4(position,1.0); vY = w.y; vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uAlpha; uniform float uCut; varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.7); float a = (0.09 + f * 1.2) * uAlpha * (1.0 - smoothstep(uCut * 0.55, uCut, vY)); gl_FragColor = vec4(uColor, a); 
    #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false,
});

const HEAT = /* glsl */`
  uniform float uPressure, uScan, uMedial; uniform vec4 uZones; uniform vec4 uBox; uniform sampler2D uTrail; varying vec2 vXZ; varying vec2 vUv;
  float pad(vec2 p, vec2 c, float r) { vec2 d = (p - c) / vec2(r, r * 0.36); return exp(-dot(d, d)); }
  void main() {
    float v = (vXZ.y - uBox.z) / (uBox.w - uBox.z);
    float u = ((vXZ.x - uBox.x) / (uBox.y - uBox.x) * 2.0 - 1.0) * uMedial;
    vec2 p = vec2(u, v);
    float heel = pad(p, vec2(0.0, 0.13), 0.5);
    float arch = pad(p, vec2(-0.42, 0.42), 0.34) * 0.6;
    float ball = pad(p, vec2(0.56, 0.71), 0.3) * 0.95 + pad(p, vec2(0.16, 0.74), 0.26) * 0.78 + pad(p, vec2(-0.18, 0.71), 0.24) * 0.62 + pad(p, vec2(-0.45, 0.67), 0.22) * 0.5;
    float toes = pad(p, vec2(0.7, 0.91), 0.22) * 0.9 + pad(p, vec2(0.26, 0.93), 0.15) * 0.5 + pad(p, vec2(-0.06, 0.9), 0.14) * 0.45 + pad(p, vec2(-0.3, 0.83), 0.11) * 0.33 + pad(p, vec2(-0.48, 0.79), 0.1) * 0.28;
    float wave = smoothstep(v - 0.16, v + 0.02, uPressure * 1.2);
    float h = clamp(dot(vec4(heel, arch, ball, toes), uZones) * wave * smoothstep(0.0, 0.06, uPressure) * 0.95, 0.0, 1.0);
    float touch = texture2D(uTrail, vUv).r;
    float t = clamp(h + touch * 0.8, 0.0, 1.0);
    // azul del logo -> yeso -> roble -> cobre de las lamparas
    vec3 col = mix(vec3(0.05, 0.11, 0.22), vec3(0.24, 0.35, 0.6), smoothstep(0.0, 0.25, t));
    col = mix(col, vec3(0.72, 0.78, 0.86), smoothstep(0.25, 0.5, t));
    col = mix(col, vec3(0.86, 0.5, 0.27), smoothstep(0.5, 0.74, t));
    col = mix(col, vec3(0.72, 0.2, 0.07), smoothstep(0.74, 1.0, t));
    vec2 cell = fract(vXZ * 170.0) - 0.5;
    float dots = 1.0 - smoothstep(0.2, 0.32, length(cell));
    float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
    float band = exp(-pow((v - uScan) * 16.0, 2.0)) * step(0.001, uScan) * step(uScan, 1.12);
    float a = max(dots * (0.2 + band * 0.75), smoothstep(0.03, 0.3, t) * 0.96) * edge;
    col = mix(col, vec3(0.62, 0.74, 0.93), (1.0 - smoothstep(0.03, 0.3, t)) * dots);
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }`;

/** Rastro de calor bajo el dedo o el ratón: lienzo 2D pequeño que se enfría solo. */
function createTrail() {
  const c = Object.assign(document.createElement('canvas'), { width: TRAIL_W, height: TRAIL_H });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, TRAIL_W, TRAIL_H);
  const tex = new CanvasTexture(c);
  let heat = 0;
  return {
    tex,
    stamp(u, v) {
      const x = u * TRAIL_W, y = (1 - v) * TRAIL_H, r = 15;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,.34)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
      heat = 1; tex.needsUpdate = true;
    },
    cool(dt) {
      if (heat <= 0) return false;
      heat -= dt / 2.6;
      if (heat <= 0) { g.fillStyle = '#000'; g.globalAlpha = 1; g.fillRect(0, 0, TRAIL_W, TRAIL_H); }
      else { g.fillStyle = `rgba(0,0,0,${Math.min(0.5, dt * 2.4).toFixed(3)})`; g.fillRect(0, 0, TRAIL_W, TRAIL_H); }
      tex.needsUpdate = true;
      return true;
    },
  };
}

export async function createStage(canvas, { footUrl, bonesUrl, preserve = false, onLost = () => {}, onRestored = () => {} }) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, touch ? MAX_DPR_TOUCH : MAX_DPR_DESKTOP);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
  canvas.addEventListener('webglcontextrestored', onRestored);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  await new Promise((ok) => setTimeout(ok));
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  // luz de la recepción: lámpara cálida arriba a la izquierda, rebote azul de la pared detrás
  const lamp = new DirectionalLight('#ffe9d6', 2.5); lamp.position.set(0.9, 1.1, 0.9);
  const wall = new DirectionalLight('#9db9e6', 1.7); wall.position.set(-0.6, 0.5, -1);
  scene.add(lamp, wall, new HemisphereLight('#eef3fb', '#a98867', 0.7));

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [footGltf, bonesGltf] = await withTimeout(Promise.all([loader.loadAsync(footUrl), loader.loadAsync(bonesUrl)]), LOAD_TIMEOUT_MS);

  // --- vista 1: pie con piel ---
  const foot = footGltf.scene;
  const box = new Box3().setFromObject(foot);
  foot.position.sub(new Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2));
  const size = box.getSize(new Vector3());
  const uni = { uTopY: { value: size.y }, uHeel: { value: 0 }, uBall: { value: size.z * 0.2 } };
  const skins = [];
  foot.traverse((o) => { if (o.isMesh) { o.userData.nail = /un/i.test(o.material.name || o.name); o.material = skinMaterial(o.material, o.userData.nail, uni); o.frustumCulled = false; skins.push(o); } });
  const shadow = new Mesh(new PlaneGeometry(size.z * 1.35, size.x * 2.1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new ShaderMaterial({
    uniforms: { uLift: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uLift; void main(){ vec2 d = (vUv - 0.5) * 2.0; float heelSide = smoothstep(-0.2, 0.7, d.x); float r = dot(d * vec2(1.25, 1.5), d * vec2(1.25, 1.5)); vec2 e = smoothstep(vec2(1.0), vec2(0.55), abs(d)); float a = exp(-r * 1.7) * e.x * e.y; gl_FragColor = vec4(0.09, 0.06, 0.045, a * 0.62 * (1.0 - uLift * 0.75 * heelSide)); }`,
  }));
  shadow.position.y = 0.0006;
  const walkView = new Group(); walkView.add(foot, shadow);

  // --- vista 2: huesos, silueta y mapa de presión ---
  const sole = new Vector4(1, -1, 1, -1); const tip = { x: 0, z: -1 }; const v3 = new Vector3();
  walkView.updateMatrixWorld(true);
  const skin = skins.find((m) => !m.userData.nail) || skins[0];
  const pos = skin.geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i).applyMatrix4(skin.matrixWorld);
    if (v3.y < SOLE_Y_M) {
      sole.x = Math.min(sole.x, v3.x); sole.y = Math.max(sole.y, v3.x); sole.z = Math.min(sole.z, v3.z); sole.w = Math.max(sole.w, v3.z);
      if (v3.z > tip.z) { tip.z = v3.z; tip.x = v3.x; }
    }
  }
  const trail = createTrail();
  const heat = new Mesh(new PlaneGeometry(PAD.w, PAD.h).rotateX(-Math.PI / 2).rotateY(Math.PI), new ShaderMaterial({
    uniforms: { uPressure: { value: 0 }, uScan: { value: 0 }, uZones: { value: new Vector4(1, 1, 1, 1) }, uMedial: { value: Math.sign(tip.x - (sole.x + sole.y) / 2) || 1 }, uBox: { value: sole }, uTrail: { value: trail.tex } },
    vertexShader: 'varying vec2 vXZ; varying vec2 vUv; void main(){ vXZ = position.xz; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: HEAT, transparent: true, depthWrite: false,
  }));
  const bonesMat = new MeshPhysicalMaterial({ color: '#eee7db', roughness: 0.5, clearcoat: 0.25, transparent: true });
  const bones = bonesGltf.scene; bones.traverse((o) => { if (o.isMesh) o.material = bonesMat; });
  bones.scale.x *= -0.92;                      // mismo pie (dedo gordo al mismo lado) que la silueta
  bones.rotation.y = Math.PI + BONES_YAW;     // el modelo del NIH mira al revés que el pie con piel
  bones.updateMatrixWorld(true);
  const bb = new Box3().setFromObject(bones); const bs = bb.getSize(new Vector3());
  const k = (sole.w - sole.z) * 0.97 / bs.z;
  bones.scale.multiplyScalar(k); bones.updateMatrixWorld(true); bb.setFromObject(bones);
  bones.position.x -= (bb.min.x + bb.max.x) / 2 - (sole.x + sole.y) / 2; bones.position.z -= (bb.min.z + bb.max.z) / 2 - (sole.z + sole.w) / 2; bones.position.y -= bb.min.y - 0.004;
  const bonesRig = new Group(); bonesRig.add(bones);
  const ghost = new Group(); const ghostMat = ghostMaterial();
  skins.forEach((m) => { if (!m.userData.nail) { const g = new Mesh(m.geometry, ghostMat); m.updateWorldMatrix(true, false); g.applyMatrix4(m.matrixWorld); ghost.add(g); } });
  bonesRig.add(ghost);
  const pressView = new Group(); pressView.add(heat, bonesRig);
  scene.add(walkView, pressView);

  const camWalk = new PerspectiveCamera(15.2, 4 / 3, 0.05, 5);
  camWalk.position.set(1, 0.2, 0.0); camWalk.lookAt(0, 0.096, 0.0);
  const camPress = new PerspectiveCamera(22, 3 / 4, 0.05, 5);
  camPress.up.set(0, 0, 1); camPress.position.set(0, 0.86, -0.1); camPress.lookAt(0, 0, 0.0);

  let view = 'paso';
  function resize(w, h) {
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camWalk.aspect = camPress.aspect = w / h; camWalk.updateProjectionMatrix(); camPress.updateProjectionMatrix();
  }
  function setView(name) { view = name; }
  function render(s) {
    walkView.visible = view === 'paso'; pressView.visible = view === 'pisada';
    if (view === 'paso') {
      uni.uHeel.value = s.heel * MAX_HEEL_RAD;
      shadow.material.uniforms.uLift.value = s.heel;
      renderer.render(scene, camWalk);
      return;
    }
    const u = heat.material.uniforms;
    u.uPressure.value = s.pressure; u.uScan.value = s.scan; u.uZones.value.set(s.z0 ?? 1, s.z1 ?? 1, s.z2 ?? 1, s.z3 ?? 1);
    bonesRig.position.y = s.lift; bonesRig.rotation.z = s.tilt || 0;
    renderer.render(scene, camPress);
  }
  /** nx, ny: posición del puntero en el lienzo (0..1). Proyecta al suelo y deja calor. */
  function touchAt(nx, ny) {
    const p = new Vector3(nx * 2 - 1, 1 - ny * 2, 0.5).unproject(camPress).sub(camPress.position);
    const k = -camPress.position.y / p.y; const x = camPress.position.x + p.x * k, z = camPress.position.z + p.z * k;
    trail.stamp(0.5 - x / PAD.w, z / PAD.h + 0.5);
  }
  // compila los shaders de las dos vistas durante la carga, no en el primer scroll
  walkView.visible = pressView.visible = true;
  const nextFrame = () => new Promise((ok) => { requestAnimationFrame(ok); setTimeout(ok, 120); });
  await renderer.compileAsync(scene, camWalk);
  await nextFrame();
  // sube ya la geometría y las texturas de la pisada: si no, el primer scroll hasta ella pierde un fotograma
  view = 'pisada'; resize(300, 400); render({ pressure: 0, scan: 0.1, lift: 0 });
  await nextFrame();
  view = 'paso';
  return { render, resize, setView, touchAt, cool: trail.cool, info: renderer.info, size: size.toArray(), sole: sole.toArray() };
}
