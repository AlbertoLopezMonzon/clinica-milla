/*
  Lo específico de una clínica de podología:
  - Mapa del dolor: un pie donde se toca la zona que molesta y salen posibles causas y tratamiento.
  - Prueba de la huella mojada: un control que cambia la huella entre pie cavo, normal y plano.
  - Indicador "abierto ahora" según el horario.
  Los textos son orientativos y de ejemplo: los tiene que revisar el podólogo antes de publicar.
*/
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Mapa del dolor ---------- */
  /* x e y en % sobre el dibujo del pie (vista desde arriba, dedos arriba) */
  var ZONAS = [
    { nombre: 'Dedos y uñas', x: 46.7, y: 9.6, servicio: 'Uña encarnada',
      causas: ['Uña encarnada', 'Hongos en la uña', 'Callos y durezas entre los dedos', 'Dedos en garra o en martillo'],
      hacemos: 'Tratamos la uña de forma rápida y sin dolor, hacemos quiropodia y valoramos si hay una deformidad que corregir con ortesis de silicona.' },
    { nombre: 'Juanete (base del dedo gordo)', x: 18, y: 27, servicio: 'Estudio de la pisada',
      causas: ['Hallux valgus (juanete)', 'Bursitis o inflamación de la articulación', 'Calzado demasiado estrecho'],
      hacemos: 'Valoramos la articulación, aliviamos la presión con ortesis y plantillas y te aconsejamos el calzado. Si el caso lo requiere, te orientamos hacia el especialista.' },
    { nombre: 'Bola del pie (antepié)', x: 54, y: 36.5, servicio: 'Estudio de la pisada',
      causas: ['Metatarsalgia (sobrecarga)', 'Neuroma de Morton', 'Calzado con tacón o sin amortiguación', 'Callosidades por presión'],
      hacemos: 'Con un estudio de la pisada vemos dónde se concentra la carga y la repartimos con plantillas a medida, además de tratar las durezas.' },
    { nombre: 'Empeine', x: 54, y: 54, servicio: 'Otro motivo / no lo sé',
      causas: ['Presión de los cordones o del calzado', 'Tendinitis de los extensores', 'Pequeños bultos o quistes'],
      hacemos: 'Exploramos la zona, revisamos el calzado y la forma de caminar y te damos pautas para que desaparezca la molestia.' },
    { nombre: 'Arco (parte interna de la planta)', x: 26, y: 65.4, servicio: 'Plantillas a medida',
      causas: ['Pie plano o pie cavo', 'Fascitis plantar', 'Sobrecarga del tibial posterior'],
      hacemos: 'Hacemos un estudio biomecánico y, si hace falta, unas plantillas a medida que sujetan el arco y reparten el peso.' },
    { nombre: 'Talón', x: 54, y: 88.5, servicio: 'Plantillas a medida',
      causas: ['Fascitis plantar o espolón calcáneo', 'Enfermedad de Sever en niños', 'Grietas e hiperqueratosis (piel dura)'],
      hacemos: 'Tratamos la piel, valoramos el apoyo y proponemos plantillas y ejercicios de estiramiento. En niños hacemos un seguimiento adaptado.' }
  ];

  var mapa = $('#footMap');
  if (mapa) {
    var panel = $('#zonaInfo'), nombre = $('#zonaNombre'), lista = $('#zonaCausas'), hacemos = $('#zonaHacemos'), cta = $('#zonaCta');
    var botones = ZONAS.map(function (z, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'hot'; b.style.left = z.x + '%'; b.style.top = z.y + '%';
      b.setAttribute('aria-label', z.nombre); b.setAttribute('aria-pressed', 'false'); b.title = z.nombre;
      b.addEventListener('click', function () { mostrar(i); });
      mapa.appendChild(b);
      return b;
    });
    var actual = -1;
    function mostrar(i) {
      if (i === actual) return;
      actual = i;
      var z = ZONAS[i];
      botones.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      panel.classList.add('swap');
      setTimeout(function () {
        nombre.textContent = z.nombre;
        lista.replaceChildren();
        z.causas.forEach(function (c) { var li = document.createElement('li'); li.textContent = c; lista.appendChild(li); });
        hacemos.textContent = z.hacemos;
        cta.dataset.servicio = z.servicio;
        panel.classList.remove('swap');
      }, 140);
    }
    cta.addEventListener('click', function () { elegirServicio(cta.dataset.servicio); });
    mostrar(5);
  }

  /* ---------- Rellenar el motivo de la cita desde otros botones ---------- */
  function elegirServicio(valor) {
    var sel = $('#formServicio');
    if (!sel || !valor) return;
    $$('option', sel).forEach(function (o) { if (o.value === valor) sel.value = valor; });
  }
  $$('[data-servicio]').forEach(function (el) {
    if (el.id === 'zonaCta') return;
    el.addEventListener('click', function () { elegirServicio(el.dataset.servicio); });
  });

  /* ---------- Prueba de la huella mojada ---------- */
  var rango = $('#arco');
  if (rango) {
    var medio = $('#huellaMedio'), titulo = $('#huellaTitulo'), texto = $('#huellaTexto');
    var TIPOS = {
      cavo: { t: 'Pie cavo (arco alto)', d: 'Apoyas sobre todo el talón y la bola del pie. Esas zonas cargan más y pueden dar dolor de talón, juanetes del quinto dedo o inestabilidad de tobillo. Una plantilla a medida reparte mejor la presión.' },
      normal: { t: 'Pie normal', d: 'El arco se apoya de forma equilibrada. Aun así, si notas molestias al caminar o al hacer deporte, un estudio de la pisada puede detectar pequeños desajustes antes de que den problemas.' },
      plano: { t: 'Pie plano (arco bajo)', d: 'Apoyas casi toda la planta. Puede cansar el pie y la pierna, o dar dolor en el arco y en el talón. En niños es frecuente y suele vigilarse; en adultos se valora con un estudio de la pisada.' }
    };
    var pintar = function () {
      var v = +rango.value, w = 3 + v * 0.36;
      medio.setAttribute('x', (78 - w).toFixed(1)); medio.setAttribute('width', w.toFixed(1));
      medio.setAttribute('rx', Math.min(w / 2, 16).toFixed(1));
      var tipo = v < 28 ? 'cavo' : (v < 72 ? 'normal' : 'plano');
      titulo.textContent = TIPOS[tipo].t; texto.textContent = TIPOS[tipo].d;
      rango.setAttribute('aria-valuetext', TIPOS[tipo].t);
    };
    rango.addEventListener('input', pintar);
    pintar();
  }

  /* ---------- Abierto ahora ---------- */
  var TRAMOS = [[9 * 60 + 30, 13 * 60 + 30], [16 * 60 + 30, 20 * 60]];
  function hora(min) { return Math.floor(min / 60) + ':' + ('0' + (min % 60)).slice(-2); }
  function estado() {
    var d = new Date(), dia = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
    if (dia === 0) return { abierto: false, texto: 'Cerrado hoy · abre el lunes a las ' + hora(TRAMOS[0][0]) };
    if (dia === 6) return { abierto: false, texto: 'Hoy solo con cita previa' };
    for (var i = 0; i < TRAMOS.length; i++) {
      if (min >= TRAMOS[i][0] && min < TRAMOS[i][1]) return { abierto: true, texto: 'Abierto ahora · cierra a las ' + hora(TRAMOS[i][1]) };
      if (min < TRAMOS[i][0]) return { abierto: false, texto: 'Cerrado ahora · abre a las ' + hora(TRAMOS[i][0]) };
    }
    return { abierto: false, texto: 'Cerrado · abre ' + (dia === 5 ? 'el lunes' : 'mañana') + ' a las ' + hora(TRAMOS[0][0]) };
  }
  function pintarEstado() {
    var e = estado();
    $$('[data-abierto]').forEach(function (el) {
      el.textContent = e.texto;
      el.classList.toggle('abierto', e.abierto);
      el.classList.toggle('cerrado', !e.abierto);
    });
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);
})();
