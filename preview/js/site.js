/* Clínica Podológica Juan Vicente Milla · v3 (vista previa). Sin dependencias. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Menú que crece desde el botón ---------- */
  function initMenu() {
    const button = document.querySelector("[data-menu-btn]");
    const menu = document.querySelector("[data-menu]");
    if (!button || !menu) return;

    menu.hidden = false; // con JS, la visibilidad la controla la clase is-open
    const label = button.querySelector(".menu-btn-label");
    const focusables = () => Array.from(menu.querySelectorAll("a[href]"));

    const setOrigin = () => {
      const r = button.getBoundingClientRect();
      menu.style.setProperty("--mx", `${r.left + r.width / 2}px`);
      menu.style.setProperty("--my", `${r.top + r.height / 2}px`);
    };

    const open = () => {
      setOrigin();
      menu.classList.add("is-open");
      document.body.classList.add("menu-open");
      button.setAttribute("aria-expanded", "true");
      label.textContent = "Cerrar";
      focusables()[0]?.focus({ preventScroll: true });
    };

    const close = ({ returnFocus = true } = {}) => {
      setOrigin();
      menu.classList.remove("is-open");
      document.body.classList.remove("menu-open");
      button.setAttribute("aria-expanded", "false");
      label.textContent = "Menú";
      if (returnFocus) button.focus({ preventScroll: true });
    };

    const isOpen = () => menu.classList.contains("is-open");

    button.addEventListener("click", () => (isOpen() ? close() : open()));

    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) close({ returnFocus: false });
    });

    document.addEventListener("keydown", (event) => {
      if (!isOpen()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      // Mantener el foco entre el botón y los enlaces del menú.
      const items = [button, ...focusables()];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("resize", () => { if (isOpen()) setOrigin(); }, { passive: true });
  }

  /* ---------- Fotos: hueco exacto y relevo a la imagen ---------- */
  // El navegador carga las fotos en diferido (loading="lazy"); aquí solo se
  // hace el relevo del hueco a la foto cuando llega, sin mover nada.
  function initGallery() {
    document.querySelectorAll(".frame img").forEach((img) => {
      const frame = img.closest(".frame");
      const done = () => frame.classList.add("is-loaded");
      if (img.complete) {
        if (img.naturalWidth > 0) done();
        else frame.classList.add("is-error");
        return;
      }
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", () => frame.classList.add("is-error"), { once: true });
    });
  }

  /* ---------- Formulario: validación clara y botón que pasa a progreso ---------- */
  const PHONE_DIGITS = 9;
  const SEND_FEEDBACK_MS = 1200;

  function validateField(input, errorEl, isValid) {
    const ok = isValid(input);
    input.setAttribute("aria-invalid", String(!ok));
    if (ok) input.removeAttribute("aria-describedby");
    else input.setAttribute("aria-describedby", errorEl.id);
    errorEl.hidden = ok;
    return ok;
  }

  function initForm() {
    const form = document.querySelector("[data-form]");
    if (!form) return;

    const submit = form.querySelector("[data-submit]");
    const label = submit.querySelector(".submit-label");
    const status = form.querySelector("[data-status]");
    const originalLabel = label.textContent;

    const rules = [
      [form.nombre, "e-name", (el) => el.value.trim().length >= 2],
      [form.telefono, "e-tel", (el) => el.value.replace(/\D/g, "").replace(/^34/, "").length === PHONE_DIGITS],
      [form.motivo, "e-motivo", (el) => el.value !== ""],
      [form.privacidad, "e-ok", (el) => el.checked],
    ];

    rules.forEach(([input, errorId, isValid]) => {
      const errorEl = document.getElementById(errorId);
      const evt = input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "blur";
      input.addEventListener(evt, () => {
        if (input.getAttribute("aria-invalid") !== null) validateField(input, errorEl, isValid);
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (submit.classList.contains("is-sending")) return;

      const results = rules.map(([input, errorId, isValid]) =>
        validateField(input, document.getElementById(errorId), isValid));
      const firstBad = rules[results.indexOf(false)];
      if (firstBad) {
        firstBad[0].focus();
        status.textContent = "";
        status.classList.remove("is-info");
        return;
      }

      // Respuesta inmediata (mismo frame): el botón pasa a progreso.
      submit.classList.add("is-sending");
      submit.setAttribute("aria-disabled", "true");
      label.textContent = "Enviando…";
      status.classList.remove("is-info");
      status.textContent = "";

      const wait = reduceMotion.matches ? 0 : SEND_FEEDBACK_MS;
      window.setTimeout(() => {
        submit.classList.remove("is-sending");
        submit.classList.add("is-done");
        // Vista previa: el formulario aún no está conectado. No fingimos un envío.
        label.textContent = "No enviado (vista previa)";
        status.classList.add("is-info");
        status.textContent = "Este formulario todavía no está conectado, así que tu solicitud no ha llegado a la clínica. Para pedir cita, llama al 659 19 33 01.";
        window.setTimeout(() => {
          submit.classList.remove("is-done");
          submit.removeAttribute("aria-disabled");
          label.textContent = originalLabel;
        }, 2400);
      }, wait);
    });
  }

  /* ---------- Botón de llamar fijo: solo cuando el del hero ya no se ve ---------- */
  function initCallBar() {
    const bar = document.querySelector(".call-bar");
    const heroActions = document.querySelector(".hero-actions");
    if (!bar || !heroActions || !("IntersectionObserver" in window)) {
      bar?.classList.add("is-visible");
      return;
    }
    const setVisible = (visible) => {
      bar.classList.toggle("is-visible", visible);
      // Oculto fuera de pantalla: que tampoco lo alcance el teclado ni el lector.
      bar.tabIndex = visible ? 0 : -1;
      bar.setAttribute("aria-hidden", String(!visible));
    };
    setVisible(false);
    new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    }).observe(heroActions);
  }

  initMenu();
  initGallery();
  initForm();
  initCallBar();
})();
