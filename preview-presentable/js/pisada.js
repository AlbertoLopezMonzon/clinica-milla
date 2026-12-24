// Une la escena de la pisada con el motor 3D: carga al acercarse, suavizado y póster de respaldo.
const RATE = 11;                  // suavizado (1/s): más alto, más pegado al dedo
const LOAD_MARGIN = '140% 0px';   // se carga antes de llegar
const DRAW_SLOP_PX = 8;
const MAX_REBUILDS = 3;
const TAP_STAMPS = 3;             // un toque suelto deja el calor de varias pasadas
const REST = { pressure: 1, scan: 0, lift: 0, z0: 1, z1: 1, z2: 1, z3: 1, a0: 1, a1: 0, a2: 0, a3: 0 };

export function createPressStage({ reduced }) {
  const slot = document.querySelector('.slot--pisada');
  const goal = { ...REST };
  const now = { ...REST };
  let stage = null, canvas = null, near = false, asked = false, running = false, last = 0, rebuilds = 0;

  const lowPower = () => Boolean(navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2));

  function frame(t) {
    if (!stage) { running = false; return; }
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    let busy = false;
    const k = reduced() ? 1 : 1 - Math.exp(-RATE * dt);
    for (const key in goal) { const d = goal[key] - now[key]; if (Math.abs(d) > 4e-4) { now[key] += d * k; busy = true; } else now[key] = goal[key]; }
    if (stage.cool(dt)) busy = true;
    stage.render(now);
    if (busy && near && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!stage || running || !near) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function set(patch) {
    Object.assign(goal, patch);
    if (goal.scan === 0) now.scan = 0;   // la banda se apaga donde está, no vuelve atrás
    kick();
  }
  function fit() { if (!stage) return; stage.resize(slot.clientWidth, slot.clientHeight); stage.render(now); }

  function fallback() { stage = null; slot.classList.remove('is-live'); document.documentElement.dataset.foot = 'poster'; }

  // al recuperar WebGL las luces y texturas se han perdido: se monta de nuevo en otro lienzo
  function rebuild() { if (rebuilds >= MAX_REBUILDS) return; rebuilds += 1; canvas.remove(); load(); }

  async function load() {
    asked = true;
    if (lowPower()) { fallback(); return; }
    try {
      canvas = document.createElement('canvas');
      const { createStage } = await import('./scene.js');
      stage = await createStage(canvas, { bonesUrl: 'modelos/huesos.glb', onLost: fallback, onRestored: rebuild });
    } catch (error) {   // sin WebGL, sin red o tarde: se queda el póster
      console.info('Pisada sin 3D:', error.message); fallback(); return;
    }
    Object.assign(now, REST);   // empieza igual que el póster y va hasta el punto del scroll
    slot.append(canvas);
    fit();
    document.documentElement.dataset.foot = '3d';
    requestAnimationFrame(() => slot.classList.add('is-live'));
  }

  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !asked) load(); kick(); }, { rootMargin: LOAD_MARGIN }).observe(slot);
  new ResizeObserver(fit).observe(slot);
  document.addEventListener('visibilitychange', kick);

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
  slot.addEventListener('click', (e) => { for (let i = 0; i < TAP_STAMPS; i += 1) paint(e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => slot.addEventListener(n, () => { from = null; }));
  return { set };
}
