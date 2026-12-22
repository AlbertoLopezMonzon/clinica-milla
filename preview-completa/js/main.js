// Controlador de preview-completa.
// · El contenido funciona sin JavaScript; esto solo añade el 3D, el menú y los detalles de movimiento.
// · Three.js y el .glb se cargan después de pintar la página (import dinámico, en un momento libre).
// · El bucle de dibujo solo corre mientras algo cambia y se para fuera de las escenas 3D.
import { KEYS, STILLS, FOOTPRINT, FIELDS, anchorKeys, stateAt, adaptToViewport, setHeroCenter } from './choreography.js';

const MODEL_URL = 'pie-realista.glb';
const BONES_URL = 'huesos-pie.glb';
const SMOOTHING = 7;
const POINTER_YAW = 0.12;
const POINTER_PITCH = 0.04;
const RESIZE_MIN_DH = 120;   // px: cambios de alto menores son la barra de direcciones del móvil

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const posterScene = params.get('poster');            // modo de generación de pósters
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const fineMQ = matchMedia('(pointer: fine)');
let reduced = reducedMQ.matches;

const canvas = document.querySelector('.stage3d');
const scenes3d = [...document.querySelectorAll('[data-3d]')];
const posters = [...document.querySelectorAll('.posters img')];
const progressBar = document.querySelector('.progress__bar');
const legendItems = [...document.querySelectorAll('.legend li')];
const hero = document.getElementById('inicio');
const brand = document.querySelector('.brand');
const menuLinks = [...document.querySelectorAll('.menu__list a')];
const sectionsForMenu = menuLinks.map((a) => document.querySelector(a.getAttribute('href')));

let stage = null;
let anchors = [];
let maxScroll = 1;
let current = null;
let running = false;
let dirty = true;
let lastW = window.innerWidth, lastH = window.innerHeight;
let sceneBoxes = [];
const pointer = { x: 0, y: 0, ex: 0, ey: 0 };

// ---------- medidas ----------
function measure() {
  const gap = document.querySelector('.hero__stage');
  if (gap && window.innerWidth < window.innerHeight) {
    const r = gap.getBoundingClientRect();
    const top = r.top + window.scrollY;
    // con letra muy grande el hueco baja: el pie lo sigue (aunque quede por debajo del pliegue)
    setHeroCenter(Math.min(0.92, Math.max(0.3, (top + r.height / 2) / window.innerHeight)));
  }
  maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
  anchors = anchorKeys(window.innerHeight, maxScroll);
  sceneBoxes = scenes3d.map((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { id: el.id, top, bottom: top + el.offsetHeight };
  });
  dirty = true;
  kick();
}

/** Escena 3D visible (la que más ocupa la pantalla) o null si solo hay secciones de lectura. */
function visibleScene(scroll) {
  const vTop = scroll, vBottom = scroll + window.innerHeight;
  let best = null, bestPx = 0;
  for (const b of sceneBoxes) {
    const px = Math.min(vBottom, b.bottom) - Math.max(vTop, b.top);
    if (px > bestPx) { bestPx = px; best = b.id; }
  }
  return bestPx > 1 ? best : null;
}

// ---------- página: cabecera, progreso, barra de contacto, menú activo ----------
let lastScene = undefined, lastActive = -1;
function updatePage(scroll) {
  progressBar.style.transform = `scaleX(${(scroll / maxScroll).toFixed(4)})`;
  root.classList.toggle('is-scrolled', scroll > 24);
  const atHero = scroll < hero.offsetHeight * 0.45;
  if (atHero !== root.classList.contains('at-hero')) {
    root.classList.toggle('at-hero', atHero);
    // mientras la marca de la cabecera es invisible, tampoco se puede enfocar ni la lee el lector
    brand.toggleAttribute('inert', atHero);
    if (atHero) brand.setAttribute('aria-hidden', 'true'); else brand.removeAttribute('aria-hidden');
  }
  const scene = visibleScene(scroll);
  if (scene !== lastScene) {
    lastScene = scene;
    dirty = true;   // al volver a una escena 3D se redibuja siempre (el lienzo no guarda el fotograma anterior)
    root.classList.toggle('stage-off', scene === null);
    posters.forEach((img) => img.classList.toggle('is-on', img.dataset.scene === scene));
  }
  const mid = scroll + window.innerHeight * 0.4;
  let active = -1;
  sectionsForMenu.forEach((s, i) => { if (s && s.getBoundingClientRect().top + scroll <= mid) active = i; });
  if (active !== lastActive) {
    lastActive = active;
    menuLinks.forEach((a, i) => (i === active ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  }
  return scene;
}

function targetState(scroll, scene) {
  if (reduced) {
    const id = scene || 'inicio';
    return { ...KEYS[STILLS[id]].s };
  }
  return stateAt(scroll, anchors);
}

// ---------- bucle bajo demanda ----------
let prev = performance.now();
let lastScroll = -1;
function kick() {
  if (running) return;
  running = true;
  prev = performance.now();
  requestAnimationFrame(frame);
}

function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  const scroll = window.scrollY;
  let busy = false;
  const scene = (scroll !== lastScroll || dirty) ? updatePage(scroll) : lastScene;
  lastScroll = scroll;

  if (stage && scene !== null && !document.hidden) {
    const goal = adaptToViewport(targetState(scroll, scene), window.innerWidth, window.innerHeight);
    if (!current) current = { ...goal };
    const k = reduced ? 1 : 1 - Math.exp(-SMOOTHING * dt);
    for (const f of FIELDS) {
      const d = goal[f] - current[f];
      if (Math.abs(d) > 1e-5) { current[f] += d * k; busy = true; }
    }
    if (!reduced) {
      pointer.ex += (pointer.x - pointer.ex) * Math.min(1, dt * 4);
      pointer.ey += (pointer.y - pointer.ey) * Math.min(1, dt * 4);
      if (Math.abs(pointer.x - pointer.ex) + Math.abs(pointer.y - pointer.ey) > 1e-4) busy = true;
    }
    if (busy || dirty) {
      stage.render({ ...current, yaw: current.yaw + pointer.ex * POINTER_YAW, pitch: current.pitch + pointer.ey * POINTER_PITCH });
      updateLegend(current.pressure);
    }
  }
  dirty = false;
  if (busy) requestAnimationFrame(frame);
  else running = false;
}

let legendLevel = -1;
function updateLegend(pressure) {
  const level = legendItems.filter((li) => pressure >= Number(li.dataset.at)).length;
  if (level === legendLevel) return;
  legendLevel = level;
  legendItems.forEach((li, i) => li.classList.toggle('is-on', i < level));
}

// ---------- 3D: carga diferida y respaldo ----------
let pausedStage = null;
function useFallback() {
  if (stage) pausedStage = stage;   // por si el contexto WebGL se recupera
  stage = null;
  root.classList.remove('is-3d');
  root.classList.add('no-3d');
  posters.forEach((img) => { if (!img.getAttribute('src') && img.dataset.src) img.src = img.dataset.src; });
  legendItems.forEach((li) => li.classList.add('is-on'));   // sin 3D, la leyenda completa
}

function restore3D() {
  if (!pausedStage) return;
  stage = pausedStage;
  pausedStage = null;
  root.classList.remove('no-3d');
  root.classList.add('is-3d');
  dirty = true;
  kick();
}

function lowPowerDevice() {
  const c = navigator.connection;
  return Boolean((c && c.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2));
}

async function start3D() {
  if (lowPowerDevice()) { useFallback(); return; }
  try {
    const { createScene, hasWebGL } = await import('./scene.js');
    if (!hasWebGL()) { useFallback(); return; }
    stage = await createScene(canvas, MODEL_URL, { bonesUrl: BONES_URL, onLost: useFallback, onRestored: restore3D });
  } catch {
    useFallback();   // sin WebGL, .glb caído o lento: se quedan los pósters
    return;
  }
  root.classList.add('is-3d');
  root.dataset.model = 'ready';
  dirty = true;
  kick();
}

function whenIdle(fn) {
  const run = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
}

// ---------- menú de secciones (desplegable accesible) ----------
function setupMenu() {
  const btn = document.querySelector('.menu__toggle');
  const list = document.getElementById('menu-lista');
  if (!btn || !list) return;
  const wide = matchMedia('(min-width: 1100px)');
  const close = (focus) => { btn.setAttribute('aria-expanded', 'false'); if (!wide.matches) list.hidden = true; if (focus) btn.focus(); };
  const sync = () => { list.hidden = !wide.matches && btn.getAttribute('aria-expanded') !== 'true'; };
  sync();
  wide.addEventListener('change', sync);
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
    if (open) list.querySelector('a').focus();
  });
  list.addEventListener('click', (e) => { if (e.target.closest('a')) close(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') close(true); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu') && btn.getAttribute('aria-expanded') === 'true') close(false); });
}

// ---------- movimiento de página (solo con ratón y sin movimiento reducido) ----------
function setupMotion() {
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger || reduced) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (Lenis && fineMQ.matches) {      // en táctil, el scroll nativo
    const lenis = new Lenis({ lerp: 0.12, smoothWheel: true, autoRaf: false });
    lenis.on('scroll', () => { ScrollTrigger.update(); kick(); });
    // Lenis solo recibe fotogramas mientras hay scroll y se duerme después: nada de rAF permanente
    let lenisOn = false, lastMove = 0;
    const lenisLoop = (t) => {
      lenis.raf(t);
      if (lenis.isScrolling) lastMove = t;
      if (t - lastMove < 400) requestAnimationFrame(lenisLoop); else lenisOn = false;
    };
    const wake = () => { lastMove = performance.now(); if (!lenisOn) { lenisOn = true; requestAnimationFrame(lenisLoop); } };
    ['wheel', 'keydown', 'pointerdown', 'touchstart'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2 || !document.querySelector(id)) return;
      e.preventDefault();
      wake();
      lenis.scrollTo(id, { offset: -70 });
      document.querySelector(id).focus?.({ preventScroll: true });
    }));
  }
  // una entrada por bloque: título y contenido llegan juntos
  root.classList.add('motion');
  gsap.utils.toArray('.sec--light .wrap, .sec--bone .wrap, .sec--deep .wrap, .sec--alert .wrap, .card').forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 28, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  // palabras de capítulo: deriva lenta ligada al scroll (decoración)
  if (matchMedia('(min-width: 900px)').matches) gsap.utils.toArray('.chapter').forEach((el) => {
    gsap.fromTo(el, { xPercent: 6 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function setupEvents() {
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    if (w === lastW && Math.abs(h - lastH) < RESIZE_MIN_DH) return;   // barra de direcciones: no recolocar
    lastW = w; lastH = h;
    stage?.resize();
    measure();
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    kick();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { dirty = true; kick(); } });
  reducedMQ.addEventListener('change', () => { reduced = reducedMQ.matches; dirty = true; kick(); });
  window.addEventListener('load', measure);
  // si cambia el tamaño de letra (zoom de texto del sistema), la portada cambia de alto: volver a medir
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(hero);
  document.fonts?.ready.then(measure);
}

// ---------- modo póster: renderiza un encuadre fijo para las imágenes de respaldo ----------
async function posterMode(id) {
  root.classList.add('poster-mode');
  const { createScene } = await import('./scene.js');
  stage = await createScene(canvas, MODEL_URL, { bonesUrl: BONES_URL, preserve: true });
  stage.resize();
  const still = id === 'huella' ? FOOTPRINT : KEYS[STILLS[id]].s;
  stage.render({ ...still, shiftX: 0, centerY: 0.5 });
  root.dataset.model = 'ready';
}

if (posterScene) {
  posterMode(posterScene);
} else {
  setupMenu();
  setupEvents();
  setupMotion();
  measure();
  whenIdle(start3D);
}
