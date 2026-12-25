// Formulario de la cita. Va aparte de main.js: si el resto falla, esto sigue funcionando.
import { FORM } from './config.js';

const PHONE = '659 19 33 01';
const PHONE_DIGITS = /^(?:\+?34)?[6-9]\d{8}$/;   // móvil o fijo español
const UNSET = 'Sin indicar';

const RULES = {
  nombre: (v) => (v.trim().length >= 2 ? '' : 'Escribe tu nombre.'),
  telefono: (v) => (PHONE_DIGITS.test(v.replace(/[\s().-]/g, '')) ? '' : 'Escribe un teléfono de 9 cifras.'),
};

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

function showError(input, message) {
  const box = document.getElementById(input.getAttribute('aria-describedby'));
  box.textContent = message;
  box.hidden = !message;
  if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
}

// `rows`: pares [nombre, valor]. Lo que falta se dice; nunca se rellena por la persona.
function render(out, title, lead, text, rows = []) {
  const heading = el('h4', { textContent: title, tabIndex: -1 });
  heading.setAttribute('aria-describedby', 'form-salida-texto');
  const list = el('dl');
  for (const [k, v] of rows) list.append(el('dt', { textContent: k }), el('dd', { textContent: v || UNSET, className: v ? '' : 'is-unset' }));
  out.replaceChildren(heading, el('p', { id: 'form-salida-texto' }, ...(lead ? [el('strong', { textContent: lead }), ' '] : []), text), ...(rows.length ? [list] : []), el('a', { className: 'btn btn--main', href: 'tel:+34659193301', textContent: `Llamar al ${PHONE}` }));
  out.scrollIntoView({ block: 'nearest' });
  heading.focus();   // el foco lee el título y si se ha enviado; no hay región viva que lo repita
}

async function send(body) {
  const res = await fetch(FORM.endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body, signal: AbortSignal.timeout(FORM.timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

// enlaces <a href="#form-cita" data-servicio="Nombre">: el servicio aparece elegido y se puede cambiar
function setupServiceLinks(select, box) {
  const add = (name) => { if (![...select.options].some((o) => o.value === name)) select.add(new Option(name, name)); };
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href="#form-cita"][data-servicio]');
    if (!link) return;
    document.querySelectorAll('a[href="#form-cita"][data-servicio]').forEach((a) => add(a.dataset.servicio));
    select.value = link.dataset.servicio;
    box.hidden = false;
  });
}

// con la clínica conectada, nombre y teléfono pasan a ser obligatorios y el aviso de «no se envía» sobra
function requireContact(form, button, notice, inputs) {
  button.textContent = 'Enviar solicitud';
  inputs.forEach((i) => { i.required = true; form.querySelector(`label[for="${i.id}"] .f__opt`)?.remove(); });
  [form, button].forEach((n) => n.removeAttribute('aria-describedby'));
  notice.remove();
}

function setupForm() {
  const form = document.getElementById('form-cita');
  const out = document.getElementById('form-salida');
  const notice = document.getElementById('form-aviso');
  const serviceBox = document.getElementById('f-servicio-caja');
  const button = form.querySelector('.form__send');
  // sin conexión con la clínica no se exige ningún dato: solo se prepara un resumen
  const inputs = FORM.endpoint ? Object.keys(RULES).map((n) => form.elements[n]) : [];

  inputs.forEach((i) => i.addEventListener('input', () => { if (i.hasAttribute('aria-invalid')) showError(i, RULES[i.name](i.value)); }));
  setupServiceLinks(form.elements.servicio, serviceBox);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    out.replaceChildren();
    inputs.forEach((i) => showError(i, RULES[i.name](i.value)));
    const bad = inputs.find((i) => i.hasAttribute('aria-invalid'));
    if (bad) { bad.focus(); return; }
    const d = new FormData(form);
    const value = (name) => (d.get(name) || '').trim();
    const rows = [...(serviceBox.hidden ? [] : [['Servicio', value('servicio')]]), ['Nombre', value('nombre')], ['Teléfono', value('telefono')], ['Motivo', value('motivo')], ['Horario', value('franja')]];
    if (!FORM.endpoint) {
      if (rows.some(([, v]) => v)) render(out, 'Tu resumen para la llamada', 'No se ha enviado a la clínica.', 'Llama y di esto:', rows);
      else render(out, 'No has rellenado nada', '', 'No hace falta: puedes llamar directamente. Si prefieres llevar un resumen, rellena algún campo y vuelve a pulsar «Ver mi resumen».');
      return;
    }
    button.disabled = true;
    try {
      await send(d);
      render(out, 'Solicitud enviada', '', 'La clínica te llamará para confirmar. La cita no está confirmada hasta entonces.', rows);
      form.reset();
    } catch {
      render(out, 'No se ha podido enviar', '', 'Llama a la clínica y di estos datos:', rows);
    } finally {
      button.disabled = false;
    }
  });

  // lo último: solo se desbloquea si todo lo anterior ha ido bien
  if (FORM.endpoint) requireContact(form, button, notice, inputs); else notice.hidden = false;
  document.getElementById('form-bloqueo').remove();
  form.querySelector('.form__body').disabled = false;
}

setupForm();
