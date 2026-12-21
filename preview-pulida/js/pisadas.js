/* Firma «la pisada»: entre secciones, seis huellas recorren la página paso a paso.
   Se activan una sola vez al entrar en pantalla. Con movimiento reducido se ven quietas desde el principio. */
(function () {
  var filas = document.querySelectorAll('.pisadas');
  if (!filas.length) return;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quieto || !('IntersectionObserver' in window)) {
    filas.forEach(function (f) { f.classList.add('on'); });
    return;
  }
  document.documentElement.classList.add('pisadas-js');
  var io = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('on');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -15% 0px' });
  filas.forEach(function (f) { io.observe(f); });
})();
