// Controlador de la página: scroll suave (Lenis), textos (GSAP ScrollTrigger), fondos por escena,
// indicador de progreso y el pie 3D. Sin WebGL o si el .glb falla, se muestran pósters por escena.
import { createScene, hasWebGL } from './scene.js';
import { KEYS, FIELDS, anchorKeys, stateAt, adaptToViewport, sceneFloat } from './choreography.js';

const MODEL_URL = 'pie-realista.glb';
const POSTER_KEY = [0, 3, 6, 7, 10, 11];   // fotograma clave que representa cada escena
const SMOOTHING = 7;                        // cuanto más alto, antes alcanza el 3D al scroll
const POINTER_YAW = 0.14;
const POINTER_PITCH = 0.05;

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const posterScene = params.has('poster') ? Number(params.get('poster')) : null;
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reducedMQ.matches;

const sections = [...document.querySelectorAll('[data-scene]')];
const bgLayers = [...document.querySelectorAll('.bg__layer')];
const posters = [...document.querySelectorAll('.posters img')];
const navLinks = [...document.querySelectorAll('.rail a')];
const progressBar = document.querySelector('.progress__bar');
const heroLayers = [...document.querySelectorAll('.hero-type')];
const canvas = document.querySelector('.stage3d');

let anchors = [];
let maxScroll = 1;
let current = null;
let dirty = true;
let stage = null;
const pointer = { x: 0, y: 0, ex: 0, ey: 0 };

function measure() {
  maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  anchors = anchorKeys(sections, window.innerHeight, maxScroll);
  dirty = true;
}

function targetState(scroll) {
  if (reduced) {
    const idx = Math.round(sceneFloat(scroll, sections, window.innerHeight));
    return { ...KEYS[POSTER_KEY[idx]].s };
  }
  return stateAt(scroll, anchors);
}

// ---------- capas de página (fondo, progreso, titular, navegación) ----------
let lastScene = -1;
function updatePage(scroll) {
  const f = sceneFloat(scroll, sections, window.innerHeight);
  bgLayers.forEach((el, i) => { el.style.opacity = Math.max(0, 1 - Math.abs(f - i)).toFixed(3); });
  progressBar.style.transform = `scaleX(${(scroll / maxScroll).toFixed(4)})`;
  const heroOut = Math.min(1, scroll / (window.innerHeight * 0.7));
  heroLayers.forEach((el, i) => {
    el.style.opacity = (1 - heroOut).toFixed(3);
    if (!reduced) el.style.transform = `translate(-50%, calc(-50% + ${(heroOut * (i ? -60 : -24)).toFixed(1)}px))`;
  });
  const scene = Math.round(f);
  if (scene !== lastScene) {
    lastScene = scene;
    navLinks.forEach((a, i) => (i === scene ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
    posters.forEach((img, i) => img.classList.toggle('is-on', i === scene));
  }
}

// ---------- bucle: solo dibuja cuando algo cambia ----------
let prevTime = performance.now();
let lastScroll = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const scroll = window.scrollY;
  if (scroll !== lastScroll || dirty) { updatePage(scroll); lastScroll = scroll; }
  if (stage) {
    const w = window.innerWidth, h = window.innerHeight;
    const goal = adaptToViewport(targetState(scroll), w, h);
    if (!current) current = { ...goal };
    const k = reduced ? 1 : 1 - Math.exp(-SMOOTHING * dt);
    let moving = false;
    for (const f of FIELDS) {
      const d = goal[f] - current[f];
      if (Math.abs(d) > 1e-5) { current[f] += d * k; moving = true; }
    }
    if (!reduced) {
      pointer.ex += (pointer.x - pointer.ex) * Math.min(1, dt * 4);
      pointer.ey += (pointer.y - pointer.ey) * Math.min(1, dt * 4);
      if (Math.abs(pointer.x - pointer.ex) + Math.abs(pointer.y - pointer.ey) > 1e-4) moving = true;
    }
    if (moving || dirty) {
      stage.render({ ...current, yaw: current.yaw + pointer.ex * POINTER_YAW, pitch: current.pitch + pointer.ey * POINTER_PITCH });
      dirty = false;
    }
  }
  requestAnimationFrame(frame);
}

// ---------- scroll suave y textos ----------
function setupMotion() {
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger || reduced) return;
  gsap.registerPlugin(ScrollTrigger);
  if (Lenis) {
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });   // el táctil sigue siendo nativo
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    navLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); lenis.scrollTo(a.getAttribute('href')); }));
  }
  sections.forEach((sec) => {
    const panel = sec.querySelector('.panel');
    if (!panel) return;
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 75%', end: 'bottom 25%', scrub: 0.4 } })
      .fromTo(panel, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power2.out' })
      .to(panel, { autoAlpha: 1, duration: 0.56 })
      .to(panel, { autoAlpha: 0, y: -36, duration: 0.22, ease: 'power2.in' });
  });
  // la última escena se queda visible al llegar al final
  const last = sections[sections.length - 1].querySelector('.panel');
  ScrollTrigger.create({ trigger: sections[sections.length - 1], start: 'bottom bottom', onEnter: () => gsap.set(last, { autoAlpha: 1, y: 0 }) });
}

function useFallback() {
  root.classList.add('no-3d');
  posters.forEach((img) => { if (!img.src && img.dataset.src) img.src = img.dataset.src; });
}

async function start3D() {
  if (!canvas || !hasWebGL()) { useFallback(); return; }
  try {
    stage = await createScene(canvas, MODEL_URL, { preserve: posterScene !== null });
  } catch {
    stage = null;
    useFallback();
    return;
  }
  dirty = true;
  root.classList.add('is-3d');
  root.dataset.model = 'ready';
}

function setupPointer() {
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;      // en táctil manda el scroll
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.x = 0; pointer.y = 0; });
}

// ---------- modo póster: renderiza una escena fija para las imágenes de respaldo ----------
async function posterMode(n) {
  root.classList.add('poster-mode');
  stage = await createScene(canvas, MODEL_URL, { preserve: true });
  stage.resize();
  stage.render({ ...KEYS[POSTER_KEY[n]].s, shiftX: 0, centerY: 0.5 });
  root.dataset.model = 'ready';
}

if (posterScene !== null) {
  posterMode(posterScene);
} else {
  measure();
  setupPointer();
  setupMotion();
  window.addEventListener('resize', () => { measure(); stage?.resize(); });
  window.addEventListener('load', measure);
  document.fonts?.ready.then(measure);
  reducedMQ.addEventListener('change', () => { reduced = reducedMQ.matches; dirty = true; });
  requestAnimationFrame(frame);
  start3D();
}
