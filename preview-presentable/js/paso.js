// El paso de la portada: fotogramas ya renderizados que siguen al scroll.
// Solo cambia el trozo de imagen que se mueve (`box`); el resto es la foto fija de debajo.
import { STEP } from './paso-datos.js';

const RATE = 13;                 // suavizado (1/s)
const IDLE_TIMEOUT_MS = 1500;
const PARALLEL = 4;              // descargas a la vez, para no competir con la página

export function createStep({ reduced }) {
  const wide = matchMedia('(min-width: 640px)');
  const holder = document.querySelector('.paso');
  let run = null;                // fotogramas de la versión actual (móvil o ancha)
  let goal = 0, now = 0, shown = -1, running = false, last = 0;

  const saving = () => Boolean(navigator.connection?.saveData);

  function paint() {
    if (!run) return;
    // si aún no ha llegado el fotograma exacto se usa el anterior más cercano
    let i = Math.round(now * (STEP.count - 1));
    while (i > 0 && !run.frames[i]) i -= 1;
    if (i === shown || !run.frames[i]) return;
    shown = i;
    run.ctx.drawImage(run.frames[i], run.x, run.y);
  }
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    now += (goal - now) * (1 - Math.exp(-RATE * dt));
    if (Math.abs(goal - now) < 1e-3) now = goal;
    paint();
    if (now !== goal) requestAnimationFrame(frame); else running = false;
  }
  function set(p) {
    goal = Math.min(1, Math.max(0, p));
    if (running) return;
    running = true; last = performance.now(); requestAnimationFrame(frame);
  }

  async function loadFrames(name) {
    const { w, h, box: [x, y] } = STEP[name];
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h, className: 'paso__mov' });
    const mine = { name, x, y, ctx: canvas.getContext('2d', { alpha: false }), frames: [] };
    const queue = Array.from({ length: STEP.count }, (_, i) => i);
    const worker = async () => {
      while (queue.length) {
        const i = queue.shift();
        const img = Object.assign(new Image(), { decoding: 'async', src: `img/paso/${name}-${String(i).padStart(2, '0')}.webp` });
        await img.decode();
        mine.frames[i] = img;
        if (run === mine) { shown = -1; paint(); }
      }
    };
    // primero el fotograma de reposo: el lienzo nunca se ve vacío
    const first = Object.assign(new Image(), { src: `img/paso/${name}-00.webp` });
    const photo = Object.assign(new Image(), { src: `img/paso-${name}.webp` });   // la misma foto fija, ya en caché
    await Promise.all([first.decode(), photo.decode()]);
    mine.ctx.drawImage(photo, 0, 0);
    mine.frames[0] = first; queue.shift();
    if (name !== current()) return;
    holder.querySelector('.paso__mov')?.remove();
    run = mine; shown = -1; paint();
    holder.append(canvas);
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    holder.dataset.ready = name;
  }
  const current = () => (wide.matches ? 'ancho' : 'movil');
  function load() {
    if (reduced() || saving() || run?.name === current()) return;
    loadFrames(current()).catch((error) => console.info('Paso sin movimiento:', error.message));   // se queda la foto fija
  }
  wide.addEventListener('change', load);
  const start = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: IDLE_TIMEOUT_MS }) : setTimeout(load, 200));
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  return { set };
}
