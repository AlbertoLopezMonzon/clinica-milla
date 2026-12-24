// Une la página con el motor 3D: carga diferida, un solo lienzo que cambia de escena y respaldo con pósters.
const RATE = 11;                 // suavizado (1/s): más alto, más pegado al dedo
const IDLE_TIMEOUT_MS = 1800;
const MOUNT_MARGIN = '45% 0px';  // el lienzo se coloca antes de que la escena entre en pantalla
const DRAW_SLOP_PX = 8;
const MAX_REBUILDS = 3;
const REST = { heel: 0, pressure: 1, scan: 0, lift: 0, z0: 1, z1: 1, z2: 1, z3: 1 };

export function createFoot({ reduced }) {
  const slots = Object.fromEntries([...document.querySelectorAll('[data-slot]')].map((s) => [s.dataset.slot, s]));
  const near = new Set();
  const goal = { ...REST };
  const now = { ...REST };
  let stage = null, canvas = null, active = null, running = false, last = 0, rebuilds = 0;

  const lowPower = () => Boolean(navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2));

  function fit() { if (stage && active) { const s = slots[active]; stage.resize(s.clientWidth, s.clientHeight); } }

  function mount(name) {
    if (!stage || active === name) return;
    if (active) slots[active].classList.remove('is-live');
    active = name;
    slots[name].append(canvas);
    stage.setView(name);
    Object.assign(now, goal);
    fit();
    stage.render(now);
    requestAnimationFrame(() => { if (active === name) slots[name].classList.add('is-live'); });
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    let busy = false;
    const k = reduced() ? 1 : 1 - Math.exp(-RATE * dt);
    for (const key in goal) { const d = goal[key] - now[key]; if (Math.abs(d) > 4e-4) { now[key] += d * k; busy = true; } else now[key] = goal[key]; }
    if (active === 'pisada' && stage.cool(dt)) busy = true;
    stage.render(now);
    if (busy && near.size && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!stage || running || !near.size) return; running = true; last = performance.now(); requestAnimationFrame(frame); }

  function set(patch) { Object.assign(goal, patch); kick(); }

  function fallback() { stage = null; Object.values(slots).forEach((s) => s.classList.remove('is-live')); document.documentElement.dataset.foot = 'poster'; }

  // al recuperar WebGL las luces y texturas se han perdido: se monta de nuevo en otro lienzo
  function rebuild() { if (rebuilds >= MAX_REBUILDS) return; rebuilds += 1; canvas.remove(); active = null; load(); }

  async function load() {
    if (lowPower()) { fallback(); return; }
    try {
      canvas = document.createElement('canvas');
      const { createStage } = await import('./scene.js');
      const made = await createStage(canvas, {
        footUrl: 'modelos/pie.glb', bonesUrl: 'modelos/huesos.glb',
        onLost: fallback, onRestored: rebuild,
      });
      stage = made;
    } catch { fallback(); return; }   // sin WebGL, sin red o tarde: se queda el póster
    document.documentElement.dataset.foot = '3d';
    pick();
  }

  function pick() { if (near.has('pisada')) mount('pisada'); else if (near.has('paso')) mount('paso'); kick(); }

  new IntersectionObserver((es) => { es.forEach((e) => { const n = e.target.dataset.slot; if (e.isIntersecting) near.add(n); else near.delete(n); }); pick(); }, { rootMargin: MOUNT_MARGIN })
    .observe(slots.paso);
  const io2 = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) near.add('pisada'); else near.delete('pisada'); }); pick(); }, { rootMargin: MOUNT_MARGIN });
  io2.observe(slots.pisada);
  new ResizeObserver(() => { fit(); if (stage && active) stage.render(now); }).observe(slots.paso);
  new ResizeObserver(() => { fit(); if (stage && active) stage.render(now); }).observe(slots.pisada);
  document.addEventListener('visibilitychange', kick);

  // rastro de calor: 1:1 con el dedo o el ratón. touch-action: pan-y deja el scroll vertical al navegador
  let from = null;   // punto donde empieza el dedo; solo pinta si se mueve en horizontal, el vertical es scroll
  const paint = (e) => { if (!stage || active !== 'pisada') return; const r = slots.pisada.getBoundingClientRect(); stage.touchAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); kick(); };
  slots.pisada.addEventListener('pointerdown', (e) => { from = e.pointerType === 'mouse' ? null : { x: e.clientX, on: false }; });
  slots.pisada.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { paint(e); return; }
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > DRAW_SLOP_PX) from.on = true;
    if (from.on) paint(e);
  });
  slots.pisada.addEventListener('click', paint);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => slots.pisada.addEventListener(n, () => { from = null; }));

  const start = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: IDLE_TIMEOUT_MS }) : setTimeout(load, 300));
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  return { set };
}
