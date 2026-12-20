/* Clínica Milla · v4 (vista previa). Sin dependencias. */
(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = window.matchMedia("(min-width: 900px)");
  const clamp01 = (n) => Math.min(1, Math.max(0, n));

  /* ---------- La palabra ocupa todo el ancho ---------- */
  function fitWord() {
    const word = document.querySelector("[data-fit]");
    if (!word) return;
    const stage = word.closest(".hero-stage");
    // Medir el texto real (no la caja de bloque) a 100 px y escalar al ancho útil.
    word.style.setProperty("--fit", "100px");
    word.style.display = "inline-block";
    const natural = word.getBoundingClientRect().width;
    word.style.removeProperty("display");
    const edge = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--edge")) || 20;
    const target = (stage.clientWidth - edge * 2) * 0.97; // margen para los apoyos laterales de las letras
    const size = `${Math.floor((target / natural) * 100)}px`;
    word.style.removeProperty("--fit");
    document.documentElement.style.setProperty("--fit", size);
  }

  /* ---------- Escenas fijadas: un único bucle de progreso ---------- */
  function initScenes() {
    const heroStage = document.querySelector(".hero-stage");
    const hero = document.querySelector(".hero");
    const treat = document.querySelector(".treat");
    const treatItems = treat ? Array.from(treat.querySelectorAll("[data-step]")) : [];
    const tour = document.querySelector("[data-tour]");
    const track = tour?.querySelector("[data-track]");
    const rooms = track ? Array.from(track.children) : [];
    let travel = 0;
    let ticking = false;

    const progress = (section) => {
      const r = section.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      return span > 0 ? clamp01(-r.top / span) : 0;
    };

    const sizeTour = () => {
      if (!tour || !track) return;
      if (reduce.matches) { tour.style.removeProperty("height"); travel = 0; return; }
      travel = Math.max(0, track.scrollWidth - window.innerWidth);
      // Distancia vertical = recorrido lateral, más un respiro al entrar y al salir.
      tour.style.height = `${travel + window.innerHeight * 1.35}px`;
    };

    let activeStep = -1;
    const update = () => {
      ticking = false;
      if (reduce.matches) return;
      if (hero && heroStage) heroStage.style.setProperty("--p", progress(hero).toFixed(4));

      if (treat && treatItems.length) {
        const step = Math.min(treatItems.length - 1, Math.floor(progress(treat) * treatItems.length));
        if (step !== activeStep) {
          activeStep = step;
          treatItems.forEach((li, i) => li.classList.toggle("is-active", i === step));
        }
      }

      if (tour && track) {
        const p = progress(tour);
        // Respiro: el recorrido empieza al 12 % y termina al 88 % del tramo fijado.
        const x = clamp01((p - 0.12) / 0.76) * travel;
        track.style.setProperty("--tx", (-x).toFixed(1));
        const vw = window.innerWidth;
        rooms.forEach((room) => {
          const left = room.getBoundingClientRect().left;
          room.style.setProperty("--r", clamp01((vw - left) / (vw * 0.38)).toFixed(3));
        });
      }
    };

    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };

    if (treatItems.length) treatItems[0].classList.add("is-active");
    sizeTour();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { fitWord(); sizeTour(); onScroll(); }, { passive: true });
    reduce.addEventListener("change", () => { sizeTour(); treatItems.forEach((li) => li.classList.remove("is-active")); onScroll(); });
  }

  /* ---------- Barra: menú que expande el mismo elemento + píldora que se desliza ---------- */
  function initDock() {
    const dock = document.querySelector("[data-dock]");
    if (!dock) return;
    const btn = dock.querySelector("[data-dock-btn]");
    const label = btn.querySelector(".dock-menu-label");
    const tabs = Array.from(dock.querySelectorAll("[data-tab]"));
    const pill = dock.querySelector("[data-pill]");
    const sections = tabs.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

    const setOpen = (open, { focus = true } = {}) => {
      dock.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      label.textContent = open ? "Cerrar" : "Menú";
      tabs.forEach((a) => { a.tabIndex = open || desktop.matches ? 0 : -1; });
      if (open && focus) tabs[0].focus({ preventScroll: true });
      if (!open && focus) btn.focus({ preventScroll: true });
    };

    btn.addEventListener("click", () => setOpen(!dock.classList.contains("is-open")));
    dock.addEventListener("click", (e) => {
      if (e.target.closest("[data-tab]") && !desktop.matches) setOpen(false, { focus: false });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dock.classList.contains("is-open")) setOpen(false);
    });
    document.addEventListener("click", (e) => {
      if (dock.classList.contains("is-open") && !dock.contains(e.target)) setOpen(false, { focus: false });
    });
    desktop.addEventListener("change", () => setOpen(false, { focus: false }));
    setOpen(false, { focus: false });

    const movePill = (a) => {
      if (!pill) return;
      if (!a || !desktop.matches) { pill.style.setProperty("--po", "0"); return; }
      pill.style.setProperty("--px", `${a.offsetLeft}px`);
      pill.style.setProperty("--pw", `${a.offsetWidth}px`);
      pill.style.setProperty("--po", "1");
    };

    let current = null;
    const spy = () => {
      const mid = window.innerHeight * 0.45;
      let found = null;
      sections.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) found = tabs[i];
      });
      if (found === current) return;
      current = found;
      tabs.forEach((a) => (a === found ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      movePill(found);
    };
    let raf = 0;
    window.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(spy); }, { passive: true });
    window.addEventListener("resize", () => movePill(current), { passive: true });
    spy();
  }

  /* ---------- Dudas: el mismo elemento se expande ---------- */
  function initFaq() {
    document.querySelectorAll("[data-faq] .qa").forEach((qa) => {
      const button = qa.querySelector("button");
      button.addEventListener("click", () => {
        const open = !qa.classList.contains("is-open");
        qa.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ---------- Copiar dirección: pulso de confirmación + iconos que se funden ---------- */
  function initCopy() {
    const button = document.querySelector("[data-copy]");
    const text = document.querySelector("[data-address]")?.textContent.trim();
    const status = document.querySelector("[data-copy-status]");
    if (!button || !text) return;
    const label = button.querySelector(".chip-label");
    let timer = 0;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        status.textContent = "No se ha podido copiar. La dirección es: " + text;
        return;
      }
      button.classList.remove("is-done");
      void button.offsetWidth; // reinicia el pulso si se pulsa dos veces
      button.classList.add("is-done");
      label.textContent = "Copiada";
      status.textContent = "Dirección copiada";
      clearTimeout(timer);
      timer = setTimeout(() => { button.classList.remove("is-done"); label.textContent = "Copiar dirección"; status.textContent = ""; }, 1800);
    });
  }

  /* ---------- Fotos: hueco exacto y relevo ---------- */
  function initPhotos() {
    document.querySelectorAll(".room .frame img").forEach((img) => {
      const frame = img.closest(".frame");
      const done = () => frame.classList.add("is-loaded");
      if (img.complete) { img.naturalWidth > 0 ? done() : frame.classList.add("is-error"); return; }
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", () => frame.classList.add("is-error"), { once: true });
    });
  }

  /* ---------- Formulario: validación clara y botón que pasa a progreso ---------- */
  function initForm() {
    const form = document.querySelector("[data-form]");
    if (!form) return;
    const submit = form.querySelector("[data-submit]");
    const label = submit.querySelector(".submit-label");
    const status = form.querySelector("[data-status]");
    const original = label.textContent;
    const rules = [
      [form.nombre, "e-name", (el) => el.value.trim().length >= 2],
      [form.telefono, "e-tel", (el) => el.value.replace(/\D/g, "").replace(/^34/, "").length === 9],
      [form.motivo, "e-motivo", (el) => el.value !== ""],
      [form.privacidad, "e-ok", (el) => el.checked],
    ];
    const check = ([input, id, ok]) => {
      const valid = ok(input);
      const err = document.getElementById(id);
      input.setAttribute("aria-invalid", String(!valid));
      valid ? input.removeAttribute("aria-errormessage") : input.setAttribute("aria-errormessage", id);
      err.hidden = valid;
      return valid;
    };
    rules.forEach((rule) => {
      const [input] = rule;
      const evt = input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "blur";
      input.addEventListener(evt, () => { if (input.hasAttribute("aria-invalid")) check(rule); });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (submit.classList.contains("is-sending")) return;
      const results = rules.map(check);
      const bad = results.indexOf(false);
      if (bad !== -1) { rules[bad][0].focus(); return; }

      submit.classList.add("is-sending");
      submit.setAttribute("aria-disabled", "true");
      label.textContent = "Enviando…";
      status.classList.remove("is-info");
      status.textContent = "";
      setTimeout(() => {
        submit.classList.replace("is-sending", "is-done");
        label.textContent = "No enviado (vista previa)";
        status.classList.add("is-info");
        // Vista previa: el formulario aún no está conectado. No se finge un envío.
        status.textContent = "Este formulario todavía no está conectado, así que tu solicitud no ha llegado a la clínica. Para pedir cita, llama al 659 19 33 01.";
        setTimeout(() => { submit.classList.remove("is-done"); submit.removeAttribute("aria-disabled"); label.textContent = original; }, 2400);
      }, reduce.matches ? 0 : 1200);
    });
  }

  fitWord();
  document.fonts?.ready.then(fitWord);
  initScenes();
  initDock();
  initFaq();
  initCopy();
  initPhotos();
  initForm();
})();
