/* Formulario de cita · preview-pulida
 *
 * ─── ÚNICO PUNTO DE CONFIGURACIÓN ────────────────────────────────────────────────
 * Cuando Alberto decida el servicio de envío, pega aquí su URL de recepción
 * (por ejemplo la del formulario en Formspree, Getform o un servidor propio).
 * Si el servicio pide una clave pública, va en FORM_KEY; NUNCA pongas aquí una
 * clave secreta: este archivo lo puede leer cualquiera que visite la web.
 * Mientras FORM_ENDPOINT esté vacío, el formulario NO envía nada y lo dice.
 * Al conectarlo, actualizar también privacidad.html (apartado «Destinatarios»).
 */
var FORM_ENDPOINT = '';   // p. ej. 'https://formspree.io/f/XXXXXXXX'  (vacío = sin conectar)
var FORM_KEY = '';        // solo si el servicio exige una clave pública; si no, dejar vacío
/* ─────────────────────────────────────────────────────────────────────────────── */

(function () {
  var form = document.getElementById('formCita');
  if (!form) return;
  var estado = document.getElementById('formEstado');
  var boton = form.querySelector('button[type="submit"]');
  var TEL = '<a href="tel:+34659193301">659 19 33 01</a>';

  function mostrar(tipo, html) {
    estado.className = 'form-estado form-estado--' + tipo;
    estado.innerHTML = html;
    estado.hidden = false;
    estado.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    /* Sin servicio conectado: se dice claramente, sin fingir que se ha enviado. */
    if (!FORM_ENDPOINT) {
      mostrar('aviso', '<strong>Este formulario todavía no está conectado.</strong> Tu mensaje no ha llegado a la clínica. Para pedir cita, llama al ' + TEL + '.');
      return;
    }

    /* Con servicio conectado: éxito solo si el servicio responde bien. */
    var datos = new FormData(form);
    if (FORM_KEY) datos.append('key', FORM_KEY);
    boton.disabled = true; boton.setAttribute('aria-busy', 'true');
    mostrar('enviando', 'Enviando…');
    fetch(FORM_ENDPOINT, { method: 'POST', body: datos, headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.reset();
        mostrar('ok', '<strong>Solicitud enviada.</strong> La clínica te llamará para darte cita. Si es urgente, llama al ' + TEL + '.');
      })
      .catch(function () {
        mostrar('error', '<strong>No se ha podido enviar.</strong> Tu mensaje no ha llegado. Llama al ' + TEL + ' o inténtalo de nuevo más tarde.');
      })
      .then(function () { boton.disabled = false; boton.removeAttribute('aria-busy'); });
  });
})();
