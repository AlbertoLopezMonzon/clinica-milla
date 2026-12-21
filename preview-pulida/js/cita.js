/* Formulario «déjanos tu teléfono» · preview-pulida
 *
 * ─── ÚNICO PUNTO DE CONFIGURACIÓN ───────────────────────────────────────────────
 * FORM_ENDPOINT: URL del servicio de envío que decida Alberto. Mientras esté vacío,
 * el formulario NO transmite, NO guarda y NO registra nada (falla cerrado).
 * FORM_KEY: solo una clave PÚBLICA si el servicio la exige. Nunca una clave secreta:
 * este archivo lo puede leer cualquiera.
 * Al conectarlo hará falta además: casilla de privacidad sin premarcar enlazada a una
 * política de privacidad completa, y actualizar esa política. Ver pendientes.
 */
var FORM_ENDPOINT = '';
var FORM_KEY = '';
/* ─────────────────────────────────────────────────────────────────────────────── */

(function () {
  var form = document.getElementById('formCita');
  if (!form) return;
  var estado = document.getElementById('formEstado');
  var TEL = '<a href="tel:+34659193301">659 19 33 01</a>';

  function mostrar(html) {
    estado.innerHTML = html;
    estado.hidden = false;
    estado.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    if (!FORM_ENDPOINT) {
      /* Sin conectar: no se envía nada; se borran los campos y se dice claramente. */
      form.reset();
      mostrar('<strong>No se ha enviado.</strong> El formulario todavía no está conectado y tus datos no han llegado a la clínica (los hemos borrado de la pantalla). Para pedir cita, llama al ' + TEL + '.');
      return;
    }

    /* Conectado: éxito solo si el servicio responde bien; nunca se simula. */
    var datos = new FormData(form);
    if (FORM_KEY) datos.append('key', FORM_KEY);
    var boton = form.querySelector('button[type="submit"]');
    boton.disabled = true;
    fetch(FORM_ENDPOINT, { method: 'POST', body: datos, headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.reset();
        mostrar('<strong>Recibido.</strong> La clínica te llamará. Si es urgente, llama al ' + TEL + '.');
      })
      .catch(function () {
        mostrar('<strong>No se ha podido enviar.</strong> Tus datos no han llegado. Llama al ' + TEL + '.');
      })
      .then(function () { boton.disabled = false; });
  });
})();
