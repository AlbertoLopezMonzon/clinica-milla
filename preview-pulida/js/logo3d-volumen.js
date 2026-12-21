/*
  Logo en 3D: toma un SVG (vectores), lo extruye con Three.js y lo deja como esmalte brillante
  con luz de estudio, una luz que lo recorre, halo, sombra de contacto y partículas en órbita.
  Se carga desde main.js solo después de la página y se pausa cuando no se ve.

  Todo cuelga de un grupo "raíz" que se escala solo para caber siempre en el lienzo,
  así el halo, los anillos y las partículas nunca se cortan en los bordes.

  PARA PONER EL LOGO REAL: sustituye LOGO_SVG por el SVG del rótulo (viewBox incluido).
  Vale cualquier SVG con <path>, <circle>, <rect>, <polygon>... con relleno (fill).
  Cada color distinto del SVG se convierte en un material distinto.
*/
(function () {
  var LOGO_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="96 126 164 312"><g fill="#1b74e4">' +
    '<path d="M180 200C140 205 128 255 134 310C140 370 156 430 196 432C236 432 252 380 250 330C248 280 240 230 214 205C204 197 192 198 180 200Z"/>' +
    '<circle cx="226" cy="158" r="28"/><circle cx="178" cy="152" r="18"/><circle cx="146" cy="170" r="15"/>' +
    '<circle cx="122" cy="198" r="13"/><circle cx="108" cy="232" r="11"/>' +
    '</g></svg>';

  /* dibuja en un canvas y lo devuelve como textura */
  function textura(THREE, ancho, alto, pintar) {
    var c = document.createElement('canvas'); c.width = ancho; c.height = alto;
    pintar(c.getContext('2d'), ancho, alto);
    return new THREE.CanvasTexture(c);
  }

  window.initLogo3D = function (mount, opts) {
    opts = opts || {};
    var THREE = window.THREE;
    if (!THREE || !THREE.SVGLoader || !mount) return null;

    /* color bien gestionado: los hex del SVG se ven como en la web */
    if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { return null; }

    var small = matchMedia('(max-width: 759px)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    var canvas = renderer.domElement;
    canvas.style.cssText = 'width:100%;height:100%;display:block';
    mount.appendChild(canvas);

    var css = getComputedStyle(document.documentElement);
    var acento = (css.getPropertyValue('--accent') || '').trim() || '#1b74e4';
    var acento2 = '#8cc4ff';

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
    camera.position.set(0, .15, 9);
    var root = new THREE.Group(); scene.add(root); /* se escala para caber siempre en el lienzo */

    var liberar = []; /* texturas para soltar al destruir */

    /* ---------- reflejos: estudio con cajas de luz pintado en un canvas ---------- */
    var envTex = textura(THREE, 1024, 512, function (g, w, h) {
      var fondo = g.createLinearGradient(0, 0, 0, h);
      fondo.addColorStop(0, '#dcecff'); fondo.addColorStop(.45, '#7fa9dd'); fondo.addColorStop(.62, '#35527f'); fondo.addColorStop(1, '#07101d');
      g.fillStyle = fondo; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.96)'; g.fillRect(150, 50, 230, 90); g.fillRect(660, 70, 190, 70); /* cajas de luz */
      g.fillStyle = 'rgba(255,240,215,.85)'; g.fillRect(430, 30, 120, 40);                              /* luz cálida cenital */
      g.fillStyle = 'rgba(150,205,255,.8)'; g.fillRect(40, 190, 70, 140); g.fillRect(900, 200, 70, 120); /* rebotes laterales */
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 262, w, 5);                                   /* horizonte */
    });
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.encoding = THREE.sRGBEncoding;
    scene.environment = envTex;
    liberar.push(envTex);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x1b3a66, .55));
    var key = new THREE.DirectionalLight(0xfff4e6, 1.5); key.position.set(3, 4, 6); scene.add(key);
    var relleno = new THREE.DirectionalLight(0x9cc8ff, .6); relleno.position.set(-5, -1, 3); scene.add(relleno);
    var contra = new THREE.PointLight(0x5ab0ff, 1.6, 20); contra.position.set(-3, 2, -4); scene.add(contra);
    var mov = new THREE.PointLight(0xffffff, 1.4, 18); scene.add(mov); /* la luz que recorre el logo */

    /* ---------- halo y sombra de contacto (siempre dentro del lienzo) ---------- */
    var texHalo = textura(THREE, 256, 256, function (g, w) {
      var r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.3)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    });
    liberar.push(texHalo);
    var haloTam = small ? 3.6 : 4.6;
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color: new THREE.Color().setStyle(acento), transparent: true, opacity: .28, depthWrite: false }));
    halo.scale.set(haloTam, haloTam, 1); halo.position.set(0, 0, -2.2); root.add(halo); halo.visible = !opts.minimal; /* sin halo brillante en modo minimal */
    var sombra = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color: 0x000000, transparent: true, opacity: .3, depthWrite: false }));
    sombra.scale.set(2.8, .5, 1); sombra.position.set(0, -1.95, -.4); root.add(sombra);
    if (opts.detail) { sombra.scale.set(2.1, .34, 1); sombra.material.opacity = .5; } /* R2-3: sombra de contacto más firme */

    /* ---------- vectores -> formas -> volumen ---------- */
    var data = new THREE.SVGLoader().parse(opts.svg || LOGO_SVG);
    var mats = {}, geos = [], piezas = [];
    var inner = new THREE.Group();
    data.paths.forEach(function (p) {
      var fill = p.userData && p.userData.style && p.userData.style.fill;
      if (!fill || fill === 'none') return;
      if (!mats[fill]) {
        mats[fill] = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color().setStyle(fill), metalness: .12, roughness: .24,
          clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.25,
          sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color(0x9cc8ff)
        });
      }
      THREE.SVGLoader.createShapes(p).forEach(function (shape) {
        var geo = new THREE.ExtrudeGeometry(shape, opts.detail ? {
          /* R2-3: canto rodado (bisel ancho y redondo) para acabado de objeto real */
          depth: 14, curveSegments: 96,
          bevelEnabled: true, bevelThickness: 10, bevelSize: 8, bevelOffset: -6, bevelSegments: 16
        } : {
          depth: opts.depth || 24, curveSegments: 36,
          bevelEnabled: true, bevelThickness: 6, bevelSize: 5, bevelOffset: -5, bevelSegments: 8
        });
        if (opts.detail && THREE.BufferGeometryUtils) {
          /* superficie lisa: se fusionan los vértices de las costuras y se recalculan las normales */
          geo.deleteAttribute('uv');
          /* R3: caras abombadas (canto rodado): la luz dibuja el volumen en la cara frontal */
          geo.computeBoundingBox();
          var bb = geo.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2;
          var rx = (bb.max.x - bb.min.x) / 2, ry = (bb.max.y - bb.min.y) / 2, alto = Math.min(rx, ry) * .55;
          var pos = geo.attributes.position;
          for (var vi = 0; vi < pos.count; vi++) {
            var dx = (pos.getX(vi) - cx) / rx, dy = (pos.getY(vi) - cy) / ry, k = Math.max(0, 1 - (dx * dx + dy * dy));
            pos.setZ(vi, pos.getZ(vi) + (pos.getZ(vi) >= cz ? 1 : -1) * alto * k * k);
          }
          geo = THREE.BufferGeometryUtils.mergeVertices(geo, 1e-3);
          geo.computeVertexNormals();
        }
        geos.push(geo);
        /* cada pieza un poco más clara, para que el logo no se vea plano */
        var mat = mats[fill].clone();
        mat.color.offsetHSL(0, 0, Math.min(piezas.length * .012, .07));
        mats[fill + '#' + piezas.length] = mat;
        var malla = new THREE.Mesh(geo, mat);
        piezas.push(malla);
        inner.add(malla);
      });
    });
    if (!inner.children.length) { renderer.dispose(); canvas.remove(); return null; }

    inner.scale.y = -1; /* el SVG tiene el eje Y hacia abajo */
    var box = new THREE.Box3().setFromObject(inner);
    var size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    inner.position.copy(center).negate();
    var pivot = new THREE.Group(); pivot.add(inner); root.add(pivot);
    var base = 3.2 / Math.max(size.x, size.y);
    pivot.scale.setScalar(.001);

    /* ---------- anillos y partículas en órbita (no en móvil, para dejar espacio) ---------- */
    var orbita = new THREE.Group(); orbita.visible = !small && !opts.minimal; root.add(orbita); /* Anti UI Slop: sin órbitas ni partículas decorativas en modo minimal */
    var matAnillo = new THREE.MeshBasicMaterial({ color: new THREE.Color().setStyle(acento2), transparent: true, opacity: .32 });
    var anillos = [];
    [[2.2, 1.15, .35, .011], [2.45, 1.45, -.5, .008]].forEach(function (a) {
      var g = new THREE.TorusGeometry(a[0], a[3], 8, 160); geos.push(g);
      var m = new THREE.Mesh(g, matAnillo); m.rotation.x = a[1]; m.rotation.y = a[2]; orbita.add(m); anillos.push(m);
    });
    var N = 60, pos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), r = 1.9 + Math.random() * .5;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph) * .8; pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    var gPts = new THREE.BufferGeometry(); gPts.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geos.push(gPts);
    var matPts = new THREE.PointsMaterial({ color: new THREE.Color().setStyle(acento), size: .05, transparent: true, opacity: .85, depthWrite: false });
    orbita.add(new THREE.Points(gPts, matPts));

    /* la escena mide ~5,4 unidades con anillos y ~3,9 sin ellos: se encoge para caber en el lienzo */
    var extension = small ? 3.9 : 5.4;
    function resize() {
      var w = mount.clientWidth || 1, h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      var altoVisible = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var ajuste = Math.min(1, Math.min(altoVisible, altoVisible * camera.aspect) / extension);
      root.scale.setScalar(ajuste);
      if (!raf) renderer.render(scene, camera);
    }

    var tx = 0, ty = 0, cx = 0, cy = 0;
    var onMove = function (e) { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; };
    if (!opts.reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', onMove, { passive: true });

    var raf = 0, started = false, visible = true, playAt = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var t = now / 1000, p = Math.min(1, (now - playAt) / 1900), e = 1 - Math.pow(1 - p, 4);
      cx += (tx - cx) * .06; cy += (ty - cy) * .06;
      var sy = Math.min(window.scrollY || 0, innerHeight);

      pivot.rotation.y = (1 - e) * -Math.PI * 1.8 + .22 + cx * .9 + Math.sin(t * .7) * .2 + sy * .0022;
      pivot.rotation.x = cy * .45 + Math.sin(t * .5) * .05;
      pivot.position.y = Math.sin(t * 1.1) * .08;
      pivot.scale.setScalar(base * (.001 + .999 * e));

      /* cada pieza "respira" un poco en profundidad, como esmalte flotando */
      for (var k = 0; k < piezas.length; k++) piezas[k].position.z = Math.sin(t * 1.3 + k * .9) * 2 * e;

      /* la luz que recorre el logo hace correr el brillo por la superficie */
      var a = t * .7;
      mov.position.set(Math.cos(a) * 4.2, 1.2 + Math.sin(a * .8) * 1.6, 3.2 + Math.sin(a) * 1.4);

      orbita.rotation.y = t * .12; orbita.rotation.x = Math.sin(t * .2) * .12;
      anillos[0].rotation.z = t * .25; anillos[1].rotation.z = -t * .18;
      orbita.scale.setScalar(.001 + .999 * e);
      halo.material.opacity = (.22 + Math.sin(t * 1.3) * .05) * e;
      sombra.scale.x = 2.8 - Math.sin(t * 1.1) * .16; sombra.material.opacity = .3 * e;

      renderer.render(scene, camera);
    }
    function update() {
      var go = started && visible && !document.hidden && !opts.reduce;
      if (go && !raf) raf = requestAnimationFrame(frame);
      else if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); });
    io.observe(mount);
    var ro = new ResizeObserver(resize); ro.observe(mount);
    document.addEventListener('visibilitychange', update);
    resize();

    return {
      play: function () {
        started = true; playAt = performance.now();
        mount.classList.add('on');
        if (opts.reduce) {
          pivot.rotation.set(0, opts.yaw != null ? opts.yaw : .45, 0); pivot.scale.setScalar(base * (opts.zoom || 1)); /* preview-pulida: pose estática frontal y escala */ orbita.scale.setScalar(1);
          halo.material.opacity = .24; mov.position.set(3, 2, 4);
          renderer.render(scene, camera);
        }
        update();
      },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf); raf = 0;
        io.disconnect(); ro.disconnect();
        removeEventListener('pointermove', onMove);
        document.removeEventListener('visibilitychange', update);
        geos.forEach(function (x) { x.dispose(); });
        Object.keys(mats).forEach(function (k) { mats[k].dispose(); });
        matAnillo.dispose(); matPts.dispose(); halo.material.dispose(); sombra.material.dispose();
        liberar.forEach(function (x) { x.dispose(); });
        renderer.dispose(); canvas.remove();
      }
    };
  };
})();
