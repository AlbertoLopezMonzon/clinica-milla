(function () {
  var root = document.documentElement; root.classList.add('js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var loader = $('#loader'); /* ya no existe: se conserva la guarda */
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menú móvil */
  var mb = $('#menuBtn'), nav = $('#nav');
  mb.addEventListener('click', function () { var o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });

  /* cabecera y barra de progreso */
  var header = $('#header'), bar = $('#progress'), ticking = false, lastY = 0;
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('small', y > 40);
    header.classList.toggle('hide', y > lastY && y > 240 && !nav.classList.contains('open'));
    lastY = y;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* dividir textos */
  $$('#headline .line').forEach(function (el) {
    var inner = document.createElement('span'); inner.className = 'inner';
    inner.innerHTML = el.innerHTML; el.innerHTML = ''; el.appendChild(inner);
  });
  var st = $('#statement'), stText = st.textContent.trim();
  st.setAttribute('aria-label', stText); st.textContent = '';
  stText.split(/\s+/).forEach(function (w) {
    var s = document.createElement('span'); s.className = 'word'; s.setAttribute('aria-hidden', 'true');
    s.textContent = w + ' '; st.appendChild(s);
  });
  var mega = $('#mega'), megaText = mega.textContent;
  mega.textContent = '';
  megaText.split('').forEach(function (ch) {
    var s = document.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ch === ' ' ? '&nbsp;' : ch; mega.appendChild(s);
  });

  function format(el, v) {
    var dec = el.hasAttribute('data-dec'), suffix = el.dataset.suffix || '';
    el.textContent = (dec ? v.toFixed(1).replace('.', ',') : String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')) + suffix;
  }

  /* ---------- logo 3D: se carga después de la página, sin bloquearla ---------- */
  var logoApi = null, introDone = false, logoPlayed = false;
  function tryPlayLogo() {
    if (!logoApi || !introDone || logoPlayed) return;
    logoPlayed = true;
    $('#heroArt').classList.add('has3d');
    logoApi.play();
  }
  function loadScripts(urls, done) {
    var i = 0;
    (function next() {
      if (i >= urls.length) return done(true);
      var s = document.createElement('script');
      s.src = urls[i++]; s.onload = next; s.onerror = function () { done(false); };
      document.head.appendChild(s);
    })();
  }
  function load3D() {
    var saver = navigator.connection && navigator.connection.saveData;
    if (saver || !$('#logo3d')) return;
    loadScripts([
      'js/vendor/three.min.js',
      'js/vendor/SVGLoader.js',
      'js/logo3d.js'
    ], function (ok) {
      if (!ok || !window.initLogo3D) return;
      logoApi = window.initLogo3D($('#logo3d'), { reduce: reduceMotion });
      tryPlayLogo();
    });
  }

  /* Movimiento de la versión definitiva (Emil + criterios de ChatGPT y Gemini):
     solo entradas cortas (220-320 ms, transform/opacity, una sola vez), sin anclar el scroll,
     sin parallax, sin cursor propio, sin contadores ni pantalla de carga. */
  function start() {
    var gsap = window.gsap;
    if (loader) loader.remove();
    var done = function () { introDone = true; tryPlayLogo(); };
    if (!gsap || !window.ScrollTrigger || reduceMotion) { done(); idle3D(); return; }
    gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });
    var ease = 'power3.out';

    /* hero: titular y textos entran una vez, rápido */
    gsap.timeline({ defaults: { ease: ease } })
      .from('#headline .inner', { yPercent: 100, duration: .32, stagger: .06 })
      .from('.hero-fade', { y: 12, opacity: 0, duration: .26, stagger: .05 }, '-=.18')
      .add(done);

    /* bloques: aparecen al entrar en pantalla, una sola vez */
    gsap.utils.toArray('section h2, .h-card, .about-card, .about-text > p, .steps li, .faq-list details, .contact-grid > div > *, .form, .huella-wrap, .dolor-wrap').forEach(function (el) {
      gsap.from(el, { y: 16, opacity: 0, duration: .3, ease: ease, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    idle3D();
  }
  /* el 3D solo en pantallas grandes y cuando la página ya está pintada */
  function idle3D() {
    if (!matchMedia('(min-width: 900px)').matches) return;
    (window.requestIdleCallback || function (f) { setTimeout(f, 400); })(load3D);
  }

  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
