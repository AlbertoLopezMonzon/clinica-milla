// Une la escena de la pisada con el motor 3D: carga al acercarse, suavizado y dibujo fijo de respaldo.
const RATE = 11;                  // suavizado (1/s): más alto, más pegado al dedo
const LOAD_MARGIN = '100% 0px';   // se carga antes de llegar, en una pausa del scroll
const HURRY = 0.4;                // a esta distancia (en pantallas) ya no espera la pausa
const QUIET_MS = 250;
const DRAW_MARGIN = '10% 0px';    // solo se dibuja cuando se ve
const DRAW_SLOP_PX = 8;
const MAX_REBUILDS = 3;
const LOW_MEMORY_GB = 2;
const TAP_STAMPS = 3;             // un toque suelto deja el calor de varias pasadas
const REST = { pressure: 1, scan: 0, lift: 0, z0: 1, z1: 1, z2: 1, z3: 1, a0: 1, a1: 0, a2: 0, a3: 0 };
// los mismos atributos que pide three: así reutiliza el contexto con el que se comprueba si hay WebGL
const GL = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false };

/** Zona del pie en un punto del dibujo. Los cortes siguen los huesos y se inclinan hacia el dedo pequeño.
 *  x: desde el eje del dibujo, y: desde arriba; los dos en altos de dibujo. */
function zoneAt(x, y) {
  const lean = x + 0.135;
  if (y < 0.276 + lean * 0.28) return 3;
  if (y < 0.445 + lean * 0.42) return 2;
  return y < 0.585 ? 1 : 0;
}

export function createPressStage({ reduced }) {
  const root = document.documentElement;
  const slot = document.querySelector('.slot--pisada'), still = slot.querySelector('img');
  const goal = { ...REST };
  const now = { ...REST };
  let stage = null, canvas = null, seen = false, asked = false, running = false, last = 0, rebuilds = 0;
  let zone = 0, drawn = 0;                        // zona activa y zona del dibujo fijo
  let flat = false, onFlat = () => {}, onPick = () => {};

  const lowPower = () => Boolean(navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= LOW_MEMORY_GB));

  function frame(t) {
    if (!stage || !seen || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000) || 0.016); last = t;
    let busy = false;
    const k = reduced() ? 1 : 1 - Math.exp(-RATE * dt);
    for (const key in goal) { const d = goal[key] - now[key]; if (Math.abs(d) > 4e-4) { now[key] += d * k; busy = true; } else now[key] = goal[key]; }
    if (stage.cool(dt)) busy = true;
    stage.render(now);
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!stage || running || !seen) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function set(patch) {
    Object.assign(goal, patch);
    if (goal.scan === 0) now.scan = 0;   // la banda se apaga donde está, no vuelve atrás
    kick();
  }
  function fit() { if (!stage) return; stage.resize(slot.clientWidth, slot.clientHeight); stage.render(now); }

  // ---------- sin 3D: un dibujo por zona ----------
  async function drawStill() {
    if (stage || root.dataset.foot !== 'poster' || drawn === zone) return;
    const next = Object.assign(new Image(), { src: `img/pisada-${zone}.webp` }), wanted = zone;
    try { await next.decode(); } catch { return; }   // sin red se queda el dibujo que haya
    if (stage || wanted !== zone) return;
    still.src = next.src; drawn = zone;
  }
  // el tramo fijo sobra sin 3D; solo se quita si la sección aún está por debajo de la pantalla, para no mover la página
  function flatten() {
    if (flat || slot.closest('.press').getBoundingClientRect().top < innerHeight) return;
    flat = true; root.classList.add('sin-3d'); onFlat();
  }
  function fallback() { stage = null; slot.classList.remove('is-live'); root.dataset.foot = 'poster'; drawStill(); }

  // al recuperar WebGL las luces y texturas se han perdido: se monta de nuevo en otro lienzo
  function rebuild() { if (rebuilds >= MAX_REBUILDS) return; rebuilds += 1; canvas.remove(); load(); }

  async function load() {
    if (lowPower()) { fallback(); return; }
    try {
      canvas = document.createElement('canvas');
      if (!canvas.getContext('webgl2', GL)) throw new Error('WebGL no disponible');   // antes de bajar el motor
      const { createStage } = await import('./scene.js');
      stage = await createStage(canvas, { bonesUrl: 'modelos/huesos.glb', onLost: fallback, onRestored: rebuild });
    } catch (error) {   // sin WebGL, sin red o tarde: se queda el dibujo fijo
      console.info('Pisada sin 3D:', error.message); flatten(); fallback(); return;
    }
    Object.assign(now, REST, { a0: 0, [`a${drawn}`]: 1 });   // empieza igual que el dibujo fijo y va hasta el punto del scroll
    slot.append(canvas);
    fit();
    root.dataset.foot = '3d';
    requestAnimationFrame(() => slot.classList.add('is-live'));
    kick();
  }

  // arrancar la gráfica cuesta algún fotograma: mejor con la página quieta que a mitad de un gesto
  let moved = 0;
  const coverReady = () => document.readyState === 'complete' && Boolean(document.querySelector('.paso')?.dataset.ready);
  const whenIdle = window.requestIdleCallback || ((fn) => setTimeout(fn));
  function loadWhenQuiet() {
    const close = slot.getBoundingClientRect().top < innerHeight * (1 + HURRY);
    if (close) { load(); return; }
    const quiet = coverReady() && performance.now() - moved > QUIET_MS;
    if (quiet) { whenIdle(() => load()); return; }
    setTimeout(loadWhenQuiet, QUIET_MS / 2);
  }
  addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !asked) { asked = true; loadWhenQuiet(); } }, { rootMargin: LOAD_MARGIN }).observe(slot);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && stage && slot.classList.contains('is-live')) Object.assign(now, goal);   // lo pendiente se pone al día antes de verse
    kick();
  }, { rootMargin: DRAW_MARGIN }).observe(slot);
  new ResizeObserver(fit).observe(slot);
  document.addEventListener('visibilitychange', kick);
  if (lowPower()) flatten();

  // rastro de calor: 1:1 con el dedo o el ratón. touch-action: pan-y deja el scroll vertical al navegador
  let from = null;   // punto donde empieza el dedo; solo pinta si se mueve en horizontal, el vertical es scroll
  const paint = (e) => { if (!stage) return; const r = slot.getBoundingClientRect(); stage.touchAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); kick(); };
  slot.addEventListener('pointerdown', (e) => { from = e.pointerType === 'mouse' ? null : { x: e.clientX, on: false }; });
  slot.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { paint(e); return; }
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > DRAW_SLOP_PX) from.on = true;
    if (from.on) paint(e);
  });
  slot.addEventListener('click', (e) => {
    const r = slot.getBoundingClientRect();
    for (let i = 0; i < TAP_STAMPS; i += 1) paint(e);
    onPick(zoneAt((e.clientX - r.left - r.width / 2) / r.height, (e.clientY - r.top) / r.height));
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => slot.addEventListener(n, () => { from = null; }));
  return {
    set,
    zone(i) { zone = i; drawStill(); },
    onPick(fn) { onPick = fn; },
    onFlat(fn) { onFlat = fn; if (flat) fn(); },
  };
}
