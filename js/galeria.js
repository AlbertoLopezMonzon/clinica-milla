/* ==========================================================================
   «La clínica»: acordeón de fotos.
   - Escritorio: el panel bajo el ratón (o con el foco del teclado, o pulsado)
     se abre; los demás se quedan estrechos. Siempre hay uno abierto.
   - Entrada con GSAP: los paneles suben uno tras otro al llegar a la sección.
   - Sin GSAP todo funciona igual, solo que sin la entrada animada.
   ========================================================================== */
(function () {
  var acordeon = document.getElementById('acordeon');
  if (!acordeon) return;
  var paneles = Array.prototype.slice.call(acordeon.querySelectorAll('.panel'));
  var escritorio = matchMedia('(min-width: 900px)');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function abrir(p) {
    paneles.forEach(function (x) {
      var on = x === p;
      x.classList.toggle('is-open', on);
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }

  paneles.forEach(function (p) {
    p.addEventListener('mouseenter', function () { if (escritorio.matches) abrir(p); });
    p.addEventListener('focus', function () { abrir(p); });
    p.addEventListener('click', function () { abrir(p); });
  });

  /* ---------- Entrada con GSAP ---------- */
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  if (!gsap || !ST || reduce) return;
  gsap.registerPlugin(ST);

  acordeon.classList.add('g-anim');
  ST.create({
    trigger: acordeon,
    start: 'top 85%',
    once: true,
    onEnter: function () {
      gsap.to(paneles, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.1, ease: 'expo.out', stagger: 0.09,
        onComplete: function () { gsap.set(paneles, { clearProps: 'clipPath' }); acordeon.classList.remove('g-anim'); }
      });
      gsap.from(paneles.map(function (p) { return p.querySelector('img'); }), {
        scale: 1.3, duration: 1.6, ease: 'expo.out', stagger: 0.09, clearProps: 'transform'
      });
    }
  });

  // Las secciones de arriba cambian alturas al cargar
  addEventListener('load', function () { ST.refresh(); });
})();
