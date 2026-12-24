// ÚNICO punto de configuración del formulario.
// Mientras `endpoint` esté vacío, el formulario NO envía nada y lo dice.
// Para activarlo: dirección HTTPS del servicio que elija la clínica, con contrato de encargado del
// tratamiento, y textos legales completos. Al activarlo hay que retirar el aviso #form-aviso del HTML.
export const FORM = Object.freeze({
  endpoint: '',
  timeoutMs: 12000,
});
