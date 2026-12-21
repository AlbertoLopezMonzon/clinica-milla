/* preview-pulida · portada editorial
   - Pie azul 3D quieto (una sola imagen renderizada, sin bucle). Si Three.js tarda o falla,
     queda el pie plano en SVG y nada bloquea el botón de llamar.
   - «¿Dónde te molesta?»: elegir una zona solo cambia el texto que invita a llamar.
     No diagnostica, no guarda, no envía y no se conecta al formulario. */
(function () {
  /* ---------- mapa del pie ---------- */
  var zonas = Array.prototype.slice.call(document.querySelectorAll('.zona'));
  var nombre = document.getElementById('zonaNombre');
  zonas.forEach(function (b) {
    b.addEventListener('click', function () {
      zonas.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      nombre.textContent = 'Has señalado: ' + b.dataset.zona + '. Cuéntanoslo por teléfono.';
    });
  });

  /* ---------- pie 3D estático, cargado sin bloquear ---------- */
  var mount = document.getElementById('logo3d');
  if (!mount || (navigator.connection && navigator.connection.saveData)) return;
  function cargar(urls, fin) {
    var i = 0;
    (function sig() {
      if (i >= urls.length) return fin(true);
      var s = document.createElement('script');
      s.src = urls[i++]; s.onload = sig; s.onerror = function () { fin(false); };
      document.head.appendChild(s);
    })();
  }
  function iniciar() {
    cargar(['js/vendor/three.min.js', 'js/vendor/SVGLoader.js', 'js/vendor/BufferGeometryUtils.js', 'js/logo3d-volumen.js'], function (ok) {
      if (!ok || !window.initLogo3D) return; /* queda el pie plano */
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="96 126 164 312"><g fill="#2a7ae4"><path d="M180 200C140 205 128 255 134 310C140 370 156 430 196 432C236 432 252 380 250 330C248 280 240 230 214 205C204 197 192 198 180 200Z"/><circle cx="226" cy="158" r="28"/><circle cx="178" cy="152" r="18"/><circle cx="146" cy="170" r="15"/><circle cx="122" cy="198" r="13"/><circle cx="108" cy="232" r="11"/></g></svg>';
      try {
        var api = window.initLogo3D(mount, { reduce: true, svg: svg, minimal: true, detail: true, yaw: .15, zoom: 1.35 });
        if (api && api.play) { api.play(); document.querySelector('.portada-pie').classList.add('con3d'); }
      } catch (e) { /* queda el pie plano */ }
    });
  }
  if (document.readyState === 'complete') (window.requestIdleCallback || setTimeout)(iniciar);
  else addEventListener('load', function () { (window.requestIdleCallback || setTimeout)(iniciar); });
})();
