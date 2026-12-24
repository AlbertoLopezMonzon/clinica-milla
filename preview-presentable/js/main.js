// La página se lee y se usa sin este archivo. Aquí solo van el movimiento, el menú y el formulario.
import { createFoot } from './foot.js';
import { setupForm } from './form.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
const lowMQ = matchMedia('(max-height: 520px)');

const BRAND_PX = 19;             // tamaño del nombre cuando ya es la marca de la cabecera
const ROTATE_SETTLE_MS = 500;
const FULL_PRESS = 0.86;         // tramo de la escena de la pisada en el que se completa el mapa

const foot = createFoot({ reduced: () => reducedMQ.matches });

// ---------- mancheta: el nombre encoge al mismo ritmo que sube la página, así nunca pisa el contenido ----------
function setupMasthead() {
  const top = $('#top'), name = $('.mast'), kicker = $('.mast__kicker'), bar = $('.top__bar');
  let m = null;
  function measure() {
    const size = parseFloat(getComputedStyle(name).fontSize);
    const k = Math.min(1, BRAND_PX / size), h = name.offsetHeight, from = name.offsetTop;
    const to = from - bar.offsetHeight + (bar.offsetHeight - h * k) / 2;
    m = { k, from, to, range: Math.max(1, from + h - (to + h * k)) };
    draw();
  }
  function draw() {
    if (!m) return;
    const fixed = !lowMQ.matches;
    const p = fixed ? Math.min(1, Math.max(0, scrollY / m.range)) : 0;
    name.style.transform = p ? `translateY(${((m.to - m.from) * p).toFixed(2)}px) scale(${(1 + (m.k - 1) * p).toFixed(4)})` : '';
    kicker.style.opacity = Math.max(0, 1 - p * 2.6).toFixed(3);
    top.classList.toggle('is-solid', p >= 1);
  }
  addEventListener('scroll', draw, { passive: true });
  new ResizeObserver(measure).observe(name);
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);
  measure();
}

// ---------- menú ----------
function setupMenu() {
  const btn = $('.menu__btn'), list = $('.menu__list');
  const set = (open, refocus) => { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Cerrar' : 'Menú'; if (refocus) btn.focus(); };
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  btn.addEventListener('click', () => set(!isOpen()));
  list.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) set(false, true); });
  addEventListener('pointerdown', (e) => { if (isOpen() && !e.target.closest('.menu')) set(false); });
  $('.menu').addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !e.relatedTarget.closest('.menu')) set(false); });
}

// ---------- servicios: la lista y la huella se encienden juntas ----------
function setupServices() {
  const items = $$('.s'), zones = $$('.print .z');
  const BY_ZONE = { gordo: 3, dedos: 0, antepie: 0, arco: 2, talon: 1 };   // zona tocada -> servicio
  let open = null;
  const paint = (item) => { const on = item ? item.dataset.zones.split(' ') : []; zones.forEach((z) => z.classList.toggle('is-on', on.includes(z.dataset.z))); };
  const select = (item) => {
    open = item;
    items.forEach((i) => { const yes = i === item; i.classList.toggle('is-open', yes); $('button', i).setAttribute('aria-expanded', String(yes)); });
    paint(item);
  };
  items.forEach((i) => {
    $('button', i).addEventListener('click', () => select(i === open ? null : i));
    i.addEventListener('pointerenter', () => { if (fineMQ.matches) paint(i); });
    i.addEventListener('pointerleave', () => { if (fineMQ.matches) paint(open); });
  });
  zones.forEach((z) => z.addEventListener('click', () => select(items[BY_ZONE[z.dataset.z]])));
  select(items[0]);
}

// ---------- pisada ----------
function setupPress() {
  const btns = $$('.zones button'), copies = $$('.zones__copy p');
  let shown = -1;
  const show = (i) => { if (i === shown) return; shown = i; btns.forEach((b, n) => { b.classList.toggle('is-on', n === i); b.setAttribute('aria-pressed', String(n === i)); }); copies.forEach((c, n) => c.classList.toggle('is-on', n === i)); };
  const weights = (i) => Object.fromEntries([0, 1, 2, 3].map((n) => [`z${n}`, i < 0 ? 1 : n === i ? 1.25 : 0.14]));
  btns.forEach((b, i) => b.addEventListener('click', () => { show(i); foot.set({ pressure: 1, scan: 0, lift: 0, ...weights(i) }); }));
  show(0);
  return {
    progress(p) {
      const q = Math.min(1, p / FULL_PRESS);
      show(Math.min(3, Math.floor(q * 4)));
      foot.set({ pressure: q, scan: q < 1 ? 0.02 + q * 1.1 : 0, lift: 0.045 * (1 - Math.min(1, q * 5)), ...weights(-1) });
    },
    still() { show(0); foot.set({ pressure: 1, scan: 0, lift: 0, ...weights(0) }); },
  };
}

// ---------- barra del móvil: aparece al salir de la portada y se aparta en la cita y con el teclado ----------
function setupQuick() {
  const bar = $('.quick'), away = new Set();
  const sync = () => { const on = away.size === 0; bar.classList.toggle('is-on', on); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? away.add(e.target) : away.delete(e.target))); sync(); });
  [$('.hero .actions'), $('.cita'), $('.foot')].forEach((n) => { away.add(n); io.observe(n); });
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
  mm.add('(prefers-reduced-motion: no-preference) and (min-height: 521px)', () => {
    root.classList.add('motion');
    const wide = matchMedia('(min-width: 900px)').matches;
    const slot = $('.slot--paso');

    // el pie empieza un paso: sube el talón y avanza un poco
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 35%', onUpdate: (s) => foot.set({ heel: Math.min(1, s.progress * 1.25) }) });
    gsap.fromTo(slot, { xPercent: 0 }, { xPercent: wide ? -5 : -9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 35%', scrub: true } });

    ScrollTrigger.create({ trigger: '.press', start: 'top top', end: 'bottom bottom', onUpdate: (s) => press.progress(s.progress), onRefresh: (s) => press.progress(s.progress) });

    const line = Object.assign(document.createElement('span'), { className: 'steps__line' }); line.setAttribute('aria-hidden', 'true');
    $('.steps').prepend(line);
    gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 60%', scrub: true } });

    // la foto de la recepción se abre desde una huella
    const mask = $('.mask'), photo = $('.mask picture'), path = $('#huella path');
    const at = { s: 1 };
    const cut = (s, p) => {
      const cx = 0.5, cy = 0.366 + (0.5 - 0.366) * p;
      path.setAttribute('transform', `translate(${cx} ${cy.toFixed(4)}) scale(${(s * 0.51 / 200).toFixed(6)} ${(s * 0.92 / 480).toFixed(6)}) translate(-100 -185)`);
    };
    cut(1, 0);
    gsap.to(at, { s: 7.5, ease: 'power2.in', scrollTrigger: { trigger: mask, start: 'top 62%', end: 'center 46%', scrub: true,
      onUpdate: (t) => { cut(at.s, t.progress); photo.style.clipPath = t.progress < 1 ? 'url(#huella)' : 'none'; },
      onRefresh: (t) => { cut(at.s, t.progress); photo.style.clipPath = t.progress < 1 ? 'url(#huella)' : 'none'; } } });
    return () => { root.classList.remove('motion'); line.remove(); photo.style.clipPath = ''; foot.set({ heel: 0 }); press.still(); };
  });
  mm.add('(prefers-reduced-motion: reduce), (max-height: 520px)', () => { press.still(); });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

setupMasthead();
setupMenu();
setupServices();
setupQuick();
setupRotation();
setupForm();
setupMotion(setupPress());
