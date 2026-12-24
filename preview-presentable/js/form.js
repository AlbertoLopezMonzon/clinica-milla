import { FORM } from './config.js';

const PHONE = '659 19 33 01';
const PHONE_DIGITS = /^(?:\+?34)?[6-9]\d{8}$/;   // móvil o fijo español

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

function render(out, title, text, data) {
  const list = el('dl');
  for (const [k, v] of data) list.append(el('dt', { textContent: k }), el('dd', { textContent: v }));
  out.replaceChildren(el('strong', { textContent: title }), el('p', { textContent: text }), list, el('a', { className: 'btn btn--main', href: 'tel:+34659193301', textContent: `Llamar al ${PHONE}` }));
  out.focus({ preventScroll: true });
  out.scrollIntoView({ block: 'nearest' });
}

async function send(body) {
  const res = await fetch(FORM.endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body, signal: AbortSignal.timeout(FORM.timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export function setupForm() {
  const form = document.getElementById('form-cita');
  const out = document.getElementById('form-salida');
  const button = form.querySelector('.form__send');
  form.querySelector('.form__body').disabled = false;
  // sin conexión con la clínica no se exige ningún dato: solo se prepara un resumen
  const inputs = FORM.endpoint ? Object.keys(RULES).map((n) => form.elements[n]) : [];
  if (FORM.endpoint) { button.textContent = 'Enviar solicitud'; inputs.forEach((i) => { i.required = true; }); }

  inputs.forEach((i) => i.addEventListener('input', () => { if (i.hasAttribute('aria-invalid')) showError(i, RULES[i.name](i.value)); }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    out.replaceChildren();
    inputs.forEach((i) => showError(i, RULES[i.name](i.value)));
    const bad = inputs.find((i) => i.hasAttribute('aria-invalid'));
    if (bad) { bad.focus(); return; }
    const d = new FormData(form);
    const data = [['Nombre', d.get('nombre').trim()], ['Teléfono', d.get('telefono').trim()], ['Motivo', d.get('motivo')], ['Horario', d.get('franja')]].filter(([, v]) => v);
    if (!FORM.endpoint) {
      render(out, 'Tu resumen para la llamada', 'No se ha enviado a la clínica. Llama y di esto:', data);
      return;
    }
    button.disabled = true;
    try {
      await send(d);
      render(out, 'Solicitud enviada', 'La clínica te llamará para confirmar. La cita no está confirmada hasta entonces.', data);
      form.reset();
    } catch {
      render(out, 'No se ha podido enviar', 'Llama a la clínica y di estos datos:', data);
    } finally {
      button.disabled = false;
    }
  });
}
