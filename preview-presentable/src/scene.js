// Motor 3D de la escena de la pisada: esqueleto del pie sobre un mapa de presión.
// No sabe nada del scroll: recibe un estado y lo dibuja. Se compila a js/scene.js (ver README).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector3, Vector4, LightProbe,
  PlaneGeometry, MeshStandardMaterial, ShaderMaterial, CanvasTexture, DirectionalLight, HemisphereLight,
  ACESFilmicToneMapping,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OUTLINE } from './contorno.js';

const MAX_DPR_TOUCH = 1.5;
const MAX_DPR_DESKTOP = 1.75;
const LOAD_TIMEOUT_MS = 12000;
const TRAIL_W = 96, TRAIL_H = 160;
const PAD_MM = { w: 170, h: 300 };   // plataforma, en milímetros
const MASK_PX_PER_MM = 4;

// luz de estudio (RoomEnvironment de three) ya resumida en 9 coeficientes por canal gris:
// calcularla en el teléfono compilaba cuatro sombreados más y paraba la página
const ROOM_SH = [3.4311, 1.3474, 1.1596, 0.1746, 0.1927, 1.1869, 0.4053, -0.1714, -1.0187];
const ROOM_INTENSITY = 0.52;    // algo más que en el original (0.45): compensa el brillo que ya no se calcula

/** Deja que la página pinte y atienda el dedo entre dos pasos pesados. */
const breathe = () => new Promise((ok) => setTimeout(ok));
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

// Los centros de presión están en milímetros y salen de la posición de los huesos.
const HEAT = /* glsl */`
  uniform float uPressure, uScan; uniform vec4 uZones; uniform sampler2D uTrail, uMask; varying vec2 vUv;
  float pad(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(${PAD_MM.w.toFixed(1)}, ${PAD_MM.h.toFixed(1)});
    vec2 mask = texture2D(uMask, vUv).rg;
    float heel = pad(p, vec2(-6.0, -91.0), vec2(20.0, 24.0));
    float arch = pad(p, vec2(25.0, 2.0), vec2(11.0, 30.0)) * 0.55 + pad(p, vec2(14.0, -40.0), vec2(12.0, 24.0)) * 0.34;
    float ball = pad(p, vec2(-29.0, 59.0), vec2(14.0)) * 0.95 + pad(p, vec2(-9.0, 63.0), vec2(12.0)) * 0.8 + pad(p, vec2(10.0, 56.0), vec2(12.0)) * 0.66 + pad(p, vec2(27.0, 43.0), vec2(11.0)) * 0.55;
    float toes = pad(p, vec2(-27.0, 103.0), vec2(11.0, 13.0)) * 0.92 + pad(p, vec2(-5.0, 111.0), vec2(6.4)) * 0.62 + pad(p, vec2(10.0, 106.0), vec2(6.2)) * 0.56 + pad(p, vec2(24.0, 94.0), vec2(6.0)) * 0.5 + pad(p, vec2(35.0, 80.0), vec2(5.6)) * 0.46;
    float v = (p.y + 125.0) / 250.0;
    float wave = smoothstep(v - 0.16, v + 0.02, uPressure * 1.2);
    float h = clamp(dot(vec4(heel, arch, ball, toes), uZones) * wave * smoothstep(0.0, 0.06, uPressure), 0.0, 1.0) * mask.r;
    float touch = texture2D(uTrail, vUv).r;
    float t = clamp(h + touch * 0.8, 0.0, 1.0);
    // azul del rótulo -> yeso -> roble -> cobre de las lámparas
    vec3 col = mix(vec3(0.05, 0.11, 0.22), vec3(0.24, 0.35, 0.6), smoothstep(0.0, 0.25, t));
    col = mix(col, vec3(0.42, 0.44, 0.58), smoothstep(0.25, 0.42, t));
    col = mix(col, vec3(0.80, 0.40, 0.20), smoothstep(0.42, 0.70, t));
    col = mix(col, vec3(0.72, 0.2, 0.07), smoothstep(0.74, 1.0, t));
    float dots = 1.0 - smoothstep(0.2, 0.32, length(fract(p / 5.0) - 0.5));
    vec2 e = smoothstep(vec2(0.0), vec2(0.16, 0.1), vUv) * smoothstep(vec2(1.0), vec2(0.84, 0.9), vUv);
    float band = exp(-pow((v - uScan) * 16.0, 2.0)) * step(0.001, uScan) * step(uScan, 1.12);
    float grid = dots * (0.16 + band * 0.7) * e.x * e.y;
    float heatA = smoothstep(0.03, 0.42, t) * 0.96;
    float a = max(grid, heatA);
    col = mix(col, vec3(0.62, 0.74, 0.93), (1.0 - smoothstep(0.03, 0.3, t)) * dots);
    // planta translúcida y borde del pie
    float body = mask.r * 0.13 * (1.0 - a);
    col = (col * a + vec3(0.52, 0.63, 0.79) * body) / max(a + body, 0.001); a += body;
    col = mix(col, vec3(0.72, 0.81, 0.95), mask.g); a = max(a, mask.g * 0.95);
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
      if (heat <= 0) { g.fillStyle = '#000'; g.fillRect(0, 0, TRAIL_W, TRAIL_H); }
      else { g.fillStyle = `rgba(0,0,0,${Math.min(0.5, dt * 2.4).toFixed(3)})`; g.fillRect(0, 0, TRAIL_W, TRAIL_H); }
      tex.needsUpdate = true;
      return true;
    },
  };
}

/** Canal rojo: interior del pie. Canal verde: línea del contorno. */
function outlineTexture(renderer) {
  const c = Object.assign(document.createElement('canvas'), { width: PAD_MM.w * MASK_PX_PER_MM, height: PAD_MM.h * MASK_PX_PER_MM });
  const g = c.getContext('2d');
  const path = new Path2D(OUTLINE);
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(MASK_PX_PER_MM, 0, 0, MASK_PX_PER_MM, c.width / 2, c.height / 2);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = '#f00'; g.fill(path);
  g.strokeStyle = '#0f0'; g.lineWidth = 1.1; g.lineJoin = 'round'; g.stroke(path);
  const tex = new CanvasTexture(c);
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Hueso claro; los de la zona activa se encienden y el resto se apaga. La zona viene en el color de vértice. */
function boneMaterial(active) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uActive = active;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uActive;')
      .replace('#include <color_fragment>', `
        vec4 zone = 1.0 - step(0.5, abs(vec4(0.0, 1.0, 2.0, 3.0) - vColor.r * 3.0));
        diffuseColor.rgb = mix(vec3(0.085, 0.135, 0.245), vec3(1.0, 0.66, 0.36), clamp(dot(zone, uActive), 0.0, 1.0));`);
  };
  return m;
}

export async function createStage(canvas, { bonesUrl, preserve = false, onLost = () => {}, onRestored = () => {} }) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, touch ? MAX_DPR_TOUCH : MAX_DPR_DESKTOP);
  await breathe();
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  renderer.debug.checkShaderErrors = false;   // comprobarlos obliga a esperar a la gráfica
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
  canvas.addEventListener('webglcontextrestored', onRestored);

  const scene = new Scene();
  await breathe();
  const room = new LightProbe(undefined, ROOM_INTENSITY);
  room.sh.coefficients.forEach((c, i) => c.setScalar(ROOM_SH[i]));
  const lamp = new DirectionalLight('#fff1e2', 2.2); lamp.position.set(-0.7, 1.1, -0.5);
  const wall = new DirectionalLight('#9db9e6', 1.1); wall.position.set(0.8, 0.5, 0.7);
  scene.add(room, lamp, wall, new HemisphereLight('#eef3fb', '#3a4c6b', 0.6));

  const gltf = await withTimeout(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(bonesUrl), LOAD_TIMEOUT_MS);
  const active = { value: new Vector4(1, 0, 0, 0) };
  const boneMat = boneMaterial(active);
  gltf.scene.traverse((o) => { if (o.isMesh) o.material = boneMat; });
  const bones = new Group(); bones.add(gltf.scene);

  await breathe();
  const trail = createTrail();
  const plate = new Mesh(new PlaneGeometry(PAD_MM.w / 1000, PAD_MM.h / 1000).rotateX(-Math.PI / 2), new ShaderMaterial({
    uniforms: { uPressure: { value: 0 }, uScan: { value: 0 }, uZones: { value: new Vector4(1, 1, 1, 1) }, uTrail: { value: trail.tex }, uMask: { value: outlineTexture(renderer) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: HEAT, transparent: true, depthWrite: false,
  }));
  scene.add(plate, bones);

  // desde arriba y muy lejos: los huesos altos (astrágalo) no se salen del contorno por la perspectiva
  const cam = new PerspectiveCamera(8.6, 3 / 4, 0.1, 6);
  cam.up.set(0, 0, -1); cam.position.set(0, 1.94, 0.12); cam.lookAt(0, 0, 0);

  function resize(w, h) {
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  function render(s) {
    const u = plate.material.uniforms;
    u.uPressure.value = s.pressure; u.uScan.value = s.scan; u.uZones.value.set(s.z0, s.z1, s.z2, s.z3);
    active.value.set(s.a0, s.a1, s.a2, s.a3);
    bones.position.y = s.lift;
    renderer.render(scene, cam);
  }
  /** nx, ny: posición del puntero en el lienzo (0..1). Proyecta al suelo y deja calor. */
  function touchAt(nx, ny) {
    const p = new Vector3(nx * 2 - 1, 1 - ny * 2, 0.5).unproject(cam).sub(cam.position);
    const k = -cam.position.y / p.y;
    trail.stamp(0.5 + (cam.position.x + p.x * k) * 1000 / PAD_MM.w, 0.5 - (cam.position.z + p.z * k) * 1000 / PAD_MM.h);
  }
  await breathe();
  await renderer.compileAsync(scene, cam);
  // el primer dibujo sube texturas y mallas a la gráfica: se reparte para no parar el scroll
  for (const tex of [plate.material.uniforms.uMask.value, trail.tex]) { await breathe(); renderer.initTexture(tex); }
  for (const only of [plate, bones]) { await breathe(); plate.visible = only === plate; bones.visible = only === bones; renderer.render(scene, cam); }
  plate.visible = true;
  return { render, resize, touchAt, cool: trail.cool, info: renderer.info };
}
