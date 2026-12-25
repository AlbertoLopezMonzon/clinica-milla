// El paso de la portada: fotogramas ya renderizados que siguen al scroll.
// Solo cambia el trozo de imagen que se mueve (`box`); el resto es la foto fija de debajo.
// Se guardan los WebP comprimidos y solo se mantienen descodificados los cercanos al actual y unos pocos clave.
import { STEP } from './paso-datos.js';

const RATE = 13;                 // suavizado (1/s)
const IDLE_TIMEOUT_MS = 1500;
const PARALLEL = 4;              // descargas a la vez, para no competir con la página
const DECODES = 2;               // descodificaciones a la vez
const AROUND = 2;                // vecinos listos a cada lado del fotograma actual
const KEY_EVERY = 8;             // fotogramas clave siempre listos: con un scroll brusco hay algo cerca
const KEEP_MARGIN = '50% 0px';   // al alejarse de la portada se suelta la memoria
const LAST = STEP.count - 1;

const clamp = (n) => Math.min(LAST, Math.max(0, n));
const isKey = (i) => i % KEY_EVERY === 0 || i === LAST;
// de grueso a fino: con unos pocos ya se ve el paso entero
const ORDER = [16, 8, 4, 2, 1].flatMap((gap) => Array.from({ length: STEP.count }, (_, i) => i).filter((i) => i % gap === 0 || (gap === KEY_EVERY && i === LAST)))
  .filter((i, n, all) => all.indexOf(i) === n);

async function decode(blob) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(blob); } catch { /* se prueba con <img> */ }
  }
  const img = Object.assign(new Image(), { src: URL.createObjectURL(blob) });
  try { await img.decode(); return img; } finally { URL.revokeObjectURL(img.src); }
}
// un <img> no se puede soltar a mano y volver a descodificarlo solo suma copias: esos se conservan
const free = (picture) => picture.close?.();

export function createStep({ reduced }) {
  const wide = matchMedia('(min-width: 640px)');
  const holder = document.querySelector('.paso');
  let run = null;                // fotogramas de la versión actual (móvil o ancha)
  let asked;                     // versión pedida
  let goal = 0, now = 0, running = false, last = 0, near = true, loaded = false;

  const saving = () => Boolean(navigator.connection?.saveData);
  const moves = () => document.documentElement.classList.contains('motion') && !reduced() && !saving();
  const current = () => (wide.matches ? 'ancho' : 'movil');
  const at = (p) => Math.round(p * LAST);

  // ---------- qué fotogramas están descodificados ----------
  function wanted() {            // por prioridad: el actual, el destino, los vecinos y los clave
    const i = at(now), list = [i, at(goal)];
    for (let n = 1; n <= AROUND; n += 1) list.push(clamp(i + n), clamp(i - n));
    for (let n = 0; n <= LAST; n += 1) if (isKey(n)) list.push(n);
    return [...new Set(list)];
  }
  function pump() {
    if (!run) return;
    const mine = run, list = near ? wanted() : [];
    for (const [i, picture] of mine.ready) if (picture.close && !list.includes(i)) { free(picture); mine.ready.delete(i); }
    for (const i of list) {
      if (mine.busy.size >= DECODES) return;
      if (mine.ready.has(i) || mine.busy.has(i) || !mine.blobs[i]) continue;
      mine.busy.add(i);
      decode(mine.blobs[i]).then((picture) => {
        if (run === mine && (!picture.close || (near && wanted().includes(i)))) mine.ready.set(i, picture); else free(picture);
      }, () => { mine.blobs[i] = null; }).then(() => { mine.busy.delete(i); if (run === mine) { paint(); pump(); } });
    }
  }
  // si aún no está el fotograma exacto, el más avanzado de camino a él: nunca salta hacia atrás
  function paint() {
    if (!run) return;
    const to = at(now), dir = Math.sign(to - run.shown);
    for (let i = to; i !== run.shown; i -= dir) {
      if (!run.ready.has(i)) continue;
      run.ctx.drawImage(run.ready.get(i), run.x, run.y);
      run.shown = i;
      return;
    }
  }

  function frame(t) {
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;   // el primer cuadro puede venir fechado antes que `last`
    now += (goal - now) * (1 - Math.exp(-RATE * dt));
    if (Math.abs(goal - now) < 1e-3) now = goal;
    paint(); pump();
    if (now !== goal) requestAnimationFrame(frame); else running = false;
  }
  function set(p) {
    goal = Math.min(1, Math.max(0, p));
    if (loaded) sync();
    if (running) return;
    running = true; last = performance.now(); requestAnimationFrame(frame);
  }

  // ---------- descarga ----------
  async function loadFrames(name) {
    const { w, h, box: [x, y] } = STEP[name];
    // willReadFrequently deja el lienzo en memoria normal: acelerado, Chrome guarda en la GPU una copia de cada fotograma dibujado
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h, className: 'paso__mov' });
    const mine = { x, y, canvas, ctx: canvas.getContext('2d', { alpha: false, willReadFrequently: true }), blobs: [], ready: new Map(), busy: new Set(), shown: 0 };
    // el lienzo empieza con la foto fija, que es el fotograma 0: nunca se ve vacío
    const photo = Object.assign(new Image(), { src: `img/paso-${name}.webp` });   // ya en caché
    await photo.decode();
    if (asked !== name) return;
    mine.ctx.drawImage(photo, 0, 0);
    run = mine;
    holder.append(canvas);
    const queue = [...ORDER];
    const worker = async () => {
      while (queue.length && run === mine) {
        const i = queue.shift();
        const answer = await fetch(`img/paso/${name}-${String(i).padStart(2, '0')}.webp`);
        if (answer.ok) mine.blobs[i] = await answer.blob();
        pump();
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    if (run === mine) holder.dataset.ready = name;
  }
  function drop() {
    if (run) { run.ready.forEach(free); run.canvas.remove(); run = null; }
    delete holder.dataset.ready;
  }
  // solo hay fotogramas cuando hay movimiento: ni con ahorro de datos, ni con movimiento reducido, ni en pantallas bajas
  function sync() {
    const name = moves() ? current() : null;
    if (name === asked) return;
    asked = name;
    drop();
    if (!name) { holder.dataset.ready = 'foto'; return; }
    loadFrames(name).catch((error) => console.info('Paso sin movimiento:', error.message));   // se queda la foto fija
  }

  wide.addEventListener('change', () => { if (loaded) sync(); });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; pump(); }, { rootMargin: KEEP_MARGIN }).observe(holder.parentElement);
  const begin = () => { loaded = true; sync(); };
  const start = () => ('requestIdleCallback' in window ? requestIdleCallback(begin, { timeout: IDLE_TIMEOUT_MS }) : setTimeout(begin, 200));
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  return { set };
}
