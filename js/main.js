(function () {
  var root = document.documentElement; root.classList.add('js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var loader = $('#loader');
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
      'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/SVGLoader.js',
      'js/logo3d.js'
    ], function (ok) {
      if (!ok || !window.initLogo3D) return;
      logoApi = window.initLogo3D($('#logo3d'), { reduce: reduceMotion });
      tryPlayLogo();
    });
  }

  function start() {
    var gsap = window.gsap;
    if (!gsap || !window.ScrollTrigger) { loader.remove(); introDone = true; load3D(); return; }
    gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });
    var mm = gsap.matchMedia();

    /* movimiento reducido: sin animaciones */
    mm.add('(prefers-reduced-motion: reduce)', function () { loader.remove(); introDone = true; tryPlayLogo(); });

    mm.add({
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 900px)',
      fine: '(hover: hover) and (pointer: fine)'
    }, function (ctx) {
      var c = ctx.conditions, cleanups = [];
      if (!c.motion) return;

      /* ---------- intro: preloader + hero ---------- */
      /* todo empieza escondido bajo el preloader y heroIn lo lleva a su sitio con .to()
         (con .from() el titular se quedaba escondido, porque ya partía del valor final) */
      gsap.set('#headline .inner', { yPercent: 115 });
      gsap.set('.hero-fade', { y: 24, opacity: 0 });
      gsap.set('.chip', { scale: .6, opacity: 0 });
      gsap.set('.hero-art .draw', { strokeDashoffset: 1 });

      var chips = null;
      function heroIn() {
        var t = gsap.timeline({ defaults: { ease: 'power4.out' } });
        t.to('#headline .inner', { yPercent: 0, duration: 1.1, stagger: .12 })
         .to('.hero-fade', { y: 0, opacity: 1, duration: .8, stagger: .1 }, '-=.7')
         .to('.hero-art .draw', { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', stagger: .06 }, 0)
         .to('.chip', { scale: 1, opacity: 1, duration: .8, ease: 'back.out(2)', stagger: .15 }, '-=1.4');
        chips = gsap.to('.chip', { y: '+=10', duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: .5 });
        window.ScrollTrigger.create({
          trigger: '.hero', start: 'top bottom', end: 'bottom top',
          onToggle: function (self) { if (self.isActive) chips.resume(); else chips.pause(); }
        });
        introDone = true; tryPlayLogo();
      }
      var num = { v: 0 }, numEl = $('#loaderNum');
      gsap.timeline()
        .from('#loader .lf', { opacity: 0, scale: .5, y: 20, duration: .4, stagger: .3, ease: 'back.out(2)' }, 0)
        .to(num, { v: 100, duration: 1.7, ease: 'power1.inOut', onUpdate: function () { numEl.textContent = Math.round(num.v); } }, 0)
        .to('#loader', { yPercent: -100, duration: .9, ease: 'power4.inOut' }, '+=.15')
        .add(heroIn, '-=.4')
        .set('#loader', { display: 'none' });

      /* ---------- firma: el nombre se rellena al bajar mientras una huella lo recorre ---------- */
      var firma = $('#firma');
      if (firma && !reduceMotion) {
        var huella = $('#firmaHuella');
        /* el color de la huella sigue al degradado de las letras en el punto donde está */
        var ini = [140, 196, 255], fin = [27, 116, 228];
        var mezcla = function (p) {
          return 'rgb(' + ini.map(function (a, i) { return Math.round(a + (fin[i] - a) * p); }).join(',') + ')';
        };
        var tl = gsap.timeline({
          scrollTrigger: { trigger: firma, start: 'top 85%', end: 'bottom 35%', scrub: .6 },
          onUpdate: function () { huella.style.fill = mezcla(tl.progress()); }
        });
        tl.fromTo('#firmaRelleno', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none' }, 0)
          .fromTo('#firmaHuella', { left: '0%' }, { left: '100%', ease: 'none' }, 0);
        huella.style.fill = mezcla(0);
      }

      /* ---------- manifiesto: palabras que se iluminan ---------- */
      gsap.fromTo('.statement .word', { opacity: .14 }, {
        opacity: 1, ease: 'none', stagger: .1,
        scrollTrigger: { trigger: '.statement-text', start: 'top 80%', end: 'bottom 50%', scrub: true }
      });

      /* ---------- servicios ---------- */
      if (c.desktop) {
        var track = $('.h-track'), hBar = $('#hBar');
        var dist = function () { return track.scrollWidth - innerWidth; };
        gsap.to(track, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: {
            trigger: '.h-section', pin: true, scrub: .8, start: 'top top', anticipatePin: 1, invalidateOnRefresh: true,
            end: function () { return '+=' + dist(); },
            onUpdate: function (self) { hBar.style.transform = 'scaleX(' + self.progress + ')'; }
          }
        });
      } else {
        gsap.from('.h-card, .h-head', {
          y: 50, opacity: 0, duration: .9, ease: 'power3.out', stagger: .12,
          scrollTrigger: { trigger: '.h-track', start: 'top 78%' }
        });
      }

      /* ---------- cifras ---------- */
      $$('[data-count]').forEach(function (el) {
        var end = parseFloat(el.dataset.count), o = { v: 0 };
        format(el, 0);
        gsap.to(o, {
          v: end, duration: 2, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: function () { format(el, o.v); },
          onComplete: function () { format(el, end); }
        });
      });

      /* ---------- proceso: línea y pasos ---------- */
      gsap.to('.steps-line i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 65%', end: 'bottom 70%', scrub: true } });
      $$('.step').forEach(function (s) {
        window.ScrollTrigger.create({ trigger: s, start: 'top 68%', onEnter: function () { s.classList.add('on'); }, onLeaveBack: function () { s.classList.remove('on'); } });
      });

      /* ---------- bloques que entran ---------- */
      gsap.utils.toArray('.process-head > *, .about-card, .about-text > *, .reviews .eyebrow, .reviews h2, .faq-grid > div:first-child, .faq-list details, .contact-grid > div > *, .form, .rev').forEach(function (el) {
        gsap.from(el, { y: 40, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
      gsap.from('.review', {
        y: 60, opacity: 0, duration: .9, ease: 'power3.out', stagger: .14,
        scrollTrigger: { trigger: '.review-grid', start: 'top 82%', once: true }
      });
      gsap.from('.about-foot', { rotate: -10, scale: .8, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.about-card', start: 'top 80%', once: true } });
      gsap.from('.mega .ch', {
        yPercent: 110, duration: 1, ease: 'power4.out', stagger: .035,
        scrollTrigger: { trigger: '#mega', start: 'top 95%', once: true }
      });

      /* ---------- solo con ratón ---------- */
      if (c.fine) {
        /* parallax del hero con quickTo (no crea un tween nuevo en cada movimiento) */
        var hero = $('.hero'), art = $('#heroArt'), b1 = $('.blob-1'), b2 = $('.blob-2');
        var set = function (el, d) { return { x: gsap.quickTo(el, 'x', { duration: d, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: d, ease: 'power3.out' }) }; };
        var qa = set(art, 1.2), q1 = set(b1, 1.6), q2 = set(b2, 1.6);
        var onMove = function (e) {
          var dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5;
          qa.x(dx * -34); qa.y(dy * -26); q1.x(dx * 60); q1.y(dy * 40); q2.x(dx * -50); q2.y(dy * -40);
        };
        hero.addEventListener('pointermove', onMove, { passive: true });
        cleanups.push(function () { hero.removeEventListener('pointermove', onMove); });

        /* cursor propio: no se enseña hasta el primer movimiento (si no, sale en la esquina) */
        var cur = $('#cursor'); root.classList.add('has-cursor');
        var qx = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
        var visto = false;
        var move = function (e) {
          qx(e.clientX); qy(e.clientY);
          if (!visto) { visto = true; cur.classList.add('vis'); }
        };
        var over = function (e) { cur.classList.toggle('big', !!e.target.closest('a, button, summary, .h-card')); };
        addEventListener('pointermove', move, { passive: true }); addEventListener('pointerover', over, { passive: true });
        cleanups.push(function () { removeEventListener('pointermove', move); removeEventListener('pointerover', over); root.classList.remove('has-cursor'); cur.classList.remove('vis'); });

        /* botones magnéticos */
        $$('[data-magnet]').forEach(function (b) {
          var bx = gsap.quickTo(b, 'x', { duration: .6, ease: 'elastic.out(1, .5)' }), by = gsap.quickTo(b, 'y', { duration: .6, ease: 'elastic.out(1, .5)' });
          var m = function (e) { var r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * .3); by((e.clientY - r.top - r.height / 2) * .4); };
          var l = function () { bx(0); by(0); };
          b.addEventListener('pointermove', m); b.addEventListener('pointerleave', l);
          cleanups.push(function () { b.removeEventListener('pointermove', m); b.removeEventListener('pointerleave', l); });
        });

        /* brillo que sigue al ratón en las tarjetas */
        $$('.h-card').forEach(function (cd) {
          var m = function (e) { var r = cd.getBoundingClientRect(); cd.style.setProperty('--mx', (e.clientX - r.left) + 'px'); cd.style.setProperty('--my', (e.clientY - r.top) + 'px'); };
          cd.addEventListener('pointermove', m);
          cleanups.push(function () { cd.removeEventListener('pointermove', m); });
        });
      }

      return function () { cleanups.forEach(function (f) { f(); }); };
    });

    /* el 3D se pide cuando la página ya está pintada */
    (window.requestIdleCallback || function (f) { setTimeout(f, 400); })(load3D);
  }

  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
