// La página se lee y se usa sin este archivo. Aquí solo van el movimiento y el menú. El formulario va aparte, en form.js.
import { createPressStage } from './pisada.js';
import { createStep } from './paso.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');

const ROTATE_SETTLE_MS = 500;
const SLIDE_MS = 200;
const RESIZE_SETTLE_MS = 320;      // más que SLIDE_MS: se recalcula con el servicio ya abierto
const FULL_PRESS = 0.86;         // tramo de la escena de la pisada en el que se completa el mapa
const HEAT_LEAD = 0.1;           // el calor va un poco por delante: la zona encendida ya se ve naranja
const HOLD_SLOP_PX = 6;          // la zona tocada se mantiene hasta que el scroll se mueve más que esto
const NOTICE_MS = 4000;          // el aviso para lector de pantalla se borra para no leerse dos veces
// escena estática en el teléfono apaisado y con la página muy ampliada (zoom 200 %). Mismos cortes que en el CSS:
// la anchura de 480 px evita que el teclado abierto en vertical la pliegue
const STILL = '(prefers-reduced-motion: reduce), (max-height: 520px) and (min-width: 480px), (max-width: 299px)';
const MOVES = '(prefers-reduced-motion: no-preference) and (min-height: 521px) and (min-width: 300px), (prefers-reduced-motion: no-preference) and (min-width: 300px) and (max-width: 479px)';

const press3d = createPressStage({ reduced: () => reducedMQ.matches });
const step = createStep({ reduced: () => reducedMQ.matches });

// ---------- cabecera: cuando el nombre grande sale de la pantalla, aparece junto a la marca ----------
function setupBrand() {
  const top = $('#top');
  new IntersectionObserver(([e]) => top.classList.toggle('has-name', !e.isIntersecting), { rootMargin: '-64px 0px 0px' }).observe($('.mast'));
}

// ---------- menú ----------
function setupMenu() {
  const btn = $('.menu__btn'), list = $('.menu__list');
  const set = (open, refocus) => { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Cerrar' : 'Menú'; if (refocus) btn.focus(); };
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  // al elegir una sección, el teclado y el lector de pantalla siguen desde ella
  const enter = (section) => { section.tabIndex = -1; section.focus({ preventScroll: true }); section.addEventListener('blur', () => section.removeAttribute('tabindex'), { once: true }); };
  btn.addEventListener('click', () => set(!isOpen()));
  list.addEventListener('click', (e) => { const link = e.target.closest('a'); if (!link) return; set(false); enter($(link.hash)); });
  // abierto en el móvil, el tabulador da la vuelta entre el botón y los enlaces
  $('.menu').addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !isOpen()) return;
    const last = $$('a', list).at(-1);
    if (e.shiftKey ? document.activeElement !== btn : document.activeElement !== last) return;
    e.preventDefault(); (e.shiftKey ? last : btn).focus();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) set(false, true); });
  addEventListener('pointerdown', (e) => { if (isOpen() && !e.target.closest('.menu')) set(false); });
  $('.menu').addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !e.relatedTarget.closest('.menu')) set(false); });
}

// ---------- servicios: la lista y la huella se encienden juntas ----------
function setupServices() {
  const items = $$('.s'), zones = $$('.print .z'), spots = $('.serv__zones');
  const button = (item) => $('button', item);
  const top = (n) => n.getBoundingClientRect().top;
  let open = null, slides = [];
  const paint = (item) => { const on = item ? item.dataset.zones.split(' ') : []; zones.forEach((z) => z.classList.toggle('is-on', on.includes(z.dataset.z))); };
  const select = (item) => {
    open = item;
    items.forEach((i) => { const yes = i === item; i.classList.toggle('is-open', yes); button(i).setAttribute('aria-expanded', String(yes)); });
    paint(item);
  };
  // El alto cambia de una vez; las filas de debajo se deslizan desde donde estaban y destapan el panel.
  // hold: lo que se acaba de tocar no se mueve de la pantalla aunque se cierre un servicio de más arriba.
  const change = (item, hold, after = () => {}) => {
    const before = items.map(top), held = top(hold);
    slides.forEach((a) => a.cancel());
    select(item);
    scrollBy({ top: top(hold) - held, behavior: 'instant' });
    const now = items.map(top);
    after();
    const from = items.indexOf(hold.closest('.s')), timing = { duration: SLIDE_MS, easing: 'cubic-bezier(.22, 1, .36, 1)' };
    slides = reducedMQ.matches ? [] : items
      .map((i, n) => [i, before[n] - now[n], n > from])
      .filter(([, d, below]) => below && Math.abs(d) > 1)
      .map(([i, d]) => i.animate({ transform: [`translateY(${d}px)`, 'none'] }, timing));
    if (item && !reducedMQ.matches) slides.push($('.s__panel', item).animate({ clipPath: ['inset(0 -9px 100%)', 'inset(0 -9px 0)'] }, timing));
  };
  // Lleva a la vista el servicio abierto, solo si no se ve entero (scroll-padding descuenta cabecera y barra).
  const reveal = (item) => {
    const css = getComputedStyle(root), room = innerHeight - parseFloat(css.scrollPaddingTop) - parseFloat(css.scrollPaddingBottom);
    item.scrollIntoView({ block: item.offsetHeight > room ? 'start' : 'nearest', behavior: reducedMQ.matches ? 'instant' : 'smooth' });
  };
  items.forEach((i) => {
    button(i).addEventListener('click', () => change(i === open ? null : i, button(i)));
    i.addEventListener('pointerenter', () => { if (fineMQ.matches) paint(i); });
    i.addEventListener('pointerleave', () => { if (fineMQ.matches) paint(open); });
  });
  spots.addEventListener('click', (e) => {   // una zona siempre abre, nunca cierra
    const spot = e.target.closest('button');
    if (!spot) return;
    const item = $(`#${spot.dataset.abre}`).closest('.s');
    change(item, spots, () => { button(item).focus({ preventScroll: true }); reveal(item); });
  });
  spots.hidden = false;
  select(items[0]);
}

// ---------- pisada ----------
const ZONES = [0, 1, 2, 3];
const weights = (i) => Object.fromEntries(ZONES.map((n) => [`z${n}`, i < 0 ? 1 : n === i ? 1.15 : 0.12]));
const lit = (i) => Object.fromEntries(ZONES.map((n) => [`a${n}`, n === i ? 1 : 0]));   // huesos encendidos

function setupPress() {
  const btns = $$('.zones button'), copies = $$('.zones__copy p'), notice = $('#zona-aviso');
  let shown = -1, held = null, trigger = null, timer = 0;   // held: zona elegida a mano, { i, y }
  const show = (i) => {
    if (i === shown) return;
    shown = i;
    btns.forEach((b, n) => { b.classList.toggle('is-on', n === i); b.setAttribute('aria-pressed', String(n === i)); });
    copies.forEach((c, n) => c.classList.toggle('is-on', n === i));
    press3d.zone(i);
  };
  // solo se anuncia lo que la persona elige; los cambios por scroll no interrumpen la lectura
  const announce = (i) => { notice.textContent = copies[i].textContent; clearTimeout(timer); timer = setTimeout(() => { notice.textContent = ''; }, NOTICE_MS); };

  // con la escena fijada, el scroll salta al tramo de la zona: no se ve, y al seguir bajando se continúa desde ahí
  const choose = (i) => {
    held = { i, y: scrollY };
    show(i); announce(i);
    press3d.set({ pressure: 1, scan: 0, lift: 0, ...weights(i), ...lit(i) });
    if (!trigger?.isActive) return;
    held.y = Math.round(trigger.start + (trigger.end - trigger.start) * FULL_PRESS * (i + 0.5) / ZONES.length);
    scrollTo({ top: held.y, behavior: 'instant' });
  };
  // elegida antes de fijarse la escena, la zona espera a que el scroll la alcance
  const isHeld = (i, down) => held && (Math.abs(scrollY - held.y) <= HOLD_SLOP_PX || (down && i < held.i));

  btns.forEach((b, i) => b.addEventListener('click', () => choose(i)));
  press3d.onPick(choose);
  show(0);
  return {
    attach(st) { trigger = st; },
    progress({ progress, direction }) {
      const q = Math.min(1, progress / FULL_PRESS);
      const i = Math.min(ZONES.length - 1, Math.floor(q * ZONES.length));
      if (isHeld(i, direction >= 0)) return;
      held = null;
      show(i);
      const wave = Math.min(1, q + HEAT_LEAD * Math.min(1, q * 5));
      press3d.set({ pressure: wave, scan: wave < 1 ? 0.02 + wave * 1.1 : 0, lift: 0.045 * (1 - Math.min(1, q * 5)), ...weights(-1), ...lit(i) });
    },
    still() { trigger = null; held = null; show(0); press3d.set({ pressure: 1, scan: 0, lift: 0, ...weights(0), ...lit(0) }); },
  };
}

// ---------- barra del móvil: aparece al salir de la portada y se aparta en los avisos, la cita y el pie ----------
function setupQuick() {
  const bar = $('.quick'), away = new Set();
  const sync = () => { const on = away.size === 0; bar.classList.toggle('is-on', on); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? away.add(e.target) : away.delete(e.target))); sync(); });
  [$('.hero .actions'), $('.cita'), $('.foot')].forEach((n) => { away.add(n); io.observe(n); });
  // los avisos tienen su propio botón de llamar: la barra se aparta al entrar un 20 % y no vuelve hasta que salen del todo
  const alert = $('.alert');
  new IntersectionObserver((es) => { if (es.at(-1).isIntersecting) { away.add(alert); sync(); } }, { rootMargin: '-20% 0px' }).observe(alert);
  new IntersectionObserver((es) => { if (!es.at(-1).isIntersecting) { away.delete(alert); sync(); } }, { rootMargin: '-64px 0px 0px' }).observe(alert);
  root.classList.add('has-quick');
}

// ---------- al girar el teléfono se conserva la sección que se estaba viendo ----------
function setupRotation() {
  const parts = $$('.hero, main > section:not(.hero)');
  let here = null, lock = 0;
  const remember = () => {
    if (performance.now() < lock) return;
    const s = parts.findLast((n) => n.getBoundingClientRect().top <= innerHeight * 0.4) || parts[0];
    const r = s.getBoundingClientRect();
    here = { s, p: Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) , deep: r.top < 0 };
  };
  let width = innerWidth;
  const restore = () => {
    if (innerWidth === width || !here) return;      // la barra del navegador y el teclado solo cambian el alto
    width = innerWidth; lock = performance.now() + ROTATE_SETTLE_MS;
    const { s, p, deep } = here;
    const back = () => { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (deep ? p * Math.max(0, r.height - innerHeight) : 0), behavior: 'instant' }); };
    requestAnimationFrame(back); setTimeout(back, ROTATE_SETTLE_MS * 0.8);   // ScrollTrigger recalcula a los 200 ms
  };
  addEventListener('scroll', remember, { passive: true });
  addEventListener('resize', restore);
  remember();
}

// ---------- movimiento ligado al scroll ----------
function setupMotion(press) {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) { press.still(); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm = gsap.matchMedia();
  mm.add(MOVES, () => {
    root.classList.add('motion');

    // el pie empieza un paso: el talón se levanta con el scroll
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 38%', onUpdate: (s) => step.set(s.progress), onRefresh: (s) => step.set(s.progress) });

    const pin = ScrollTrigger.create({ trigger: '.press', start: 'top top', end: 'bottom bottom', onUpdate: press.progress, onRefresh: press.progress });
    press.attach(pin);
    press3d.onFlat(() => { pin.kill(); press.still(); });   // sin 3D no hay tramo fijo

    const line = Object.assign(document.createElement('span'), { className: 'steps__line' }); line.setAttribute('aria-hidden', 'true');
    $('.steps').prepend(line);
    gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 60%', scrub: true } });

    // la foto de la recepción se abre desde una huella
    const mask = $('.mask'), photo = $('.mask picture'), path = $('#huella path');
    const at = { s: 1 };
    const wide = () => Math.max(0.75, photo.offsetWidth / photo.offsetHeight);   // proporción del recorte: la huella no se deforma
    let ratio = wide();
    const cut = (s, p) => {   // la huella está en milímetros; crece desde el antepié, que acaba en el centro
      const cy = 0.29 + (0.5 - 0.29) * p;
      path.setAttribute('transform', `translate(0.5 ${cy.toFixed(4)}) scale(${(s * 0.00368 / ratio).toFixed(6)} ${(s * 0.00368).toFixed(6)}) translate(2 57)`);
    };
    cut(1, 0);
    gsap.to(at, { s: 14, ease: 'power2.in', scrollTrigger: { trigger: mask, start: 'top 62%', end: 'center 46%', scrub: true,
      onUpdate: (t) => { cut(at.s, t.progress); photo.style.clipPath = t.progress < 1 ? 'url(#huella)' : 'none'; },
      onRefresh: (t) => { ratio = wide(); cut(at.s, t.progress); photo.style.clipPath = t.progress < 1 ? 'url(#huella)' : 'none'; } } });
    return () => { root.classList.remove('motion'); line.remove(); photo.style.clipPath = ''; step.set(0); press.still(); };
  });
  mm.add(STILL, () => { press.still(); });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  // al abrir un servicio o una pregunta cambia el alto: se recalcula dónde empieza cada escena, sin cortar el scroll
  let height = document.body.offsetHeight, timer;
  new ResizeObserver(() => {
    if (document.body.offsetHeight === height) return;
    clearTimeout(timer);
    timer = setTimeout(() => { height = document.body.offsetHeight; ScrollTrigger.refresh(true); }, RESIZE_SETTLE_MS);
  }).observe(document.body);
}

setupBrand();
setupMenu();
setupServices();
setupQuick();
setupRotation();
setupMotion(setupPress());
