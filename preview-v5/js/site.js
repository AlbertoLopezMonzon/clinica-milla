/* Clínica Milla · v5 «Luz» (vista previa). Sin dependencias. */
(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /** Progreso 0–1 de una sección fijada (cuánto se ha recorrido su tramo). */
  const pinProgress = (section) => {
    const r = section.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    return span > 0 ? clamp01(-r.top / span) : 0;
  };

  /* ---------- El teléfono del cierre ocupa el ancho ---------- */
  function fitPhone() {
    const el = $("[data-fit-phone]");
    if (!el) return;
    el.style.setProperty("--fit-phone", "100px");
    el.style.display = "inline-block";
    const natural = el.getBoundingClientRect().width;
    el.style.removeProperty("display");
    const target = el.parentElement.clientWidth * 0.99;
    el.style.setProperty("--fit-phone", `${Math.floor((target / natural) * 100)}px`);
  }

  /* ---------- Manifiesto: palabras que se iluminan al leer ---------- */
  function splitWords() {
    const p = $("[data-words]");
    if (!p) return [];
    const words = p.textContent.trim().split(/\s+/);
    p.setAttribute("aria-label", p.textContent.trim());
    p.textContent = "";
    words.forEach((w, i) => {
      const span = document.createElement("span");
      span.className = "w";
      span.setAttribute("aria-hidden", "true");
      span.textContent = w;
      p.append(span, i < words.length - 1 ? " " : "");
    });
    return $$(".w", p);
  }

  /* ---------- Un único bucle de scroll ---------- */
  function initScroll() {
    const hero = $("[data-scene]");
    const heroStage = $(".hero-stage");
    const tour = $("[data-tour]");
    const track = $("[data-track]");
    const rooms = track ? Array.from(track.children) : [];
    const tourBar = $("[data-tour-bar]");
    const manifest = $("[data-manifest]");
    const words = splitWords();
    const bar = $("[data-bar]");
    const thumb = $("[data-thumb]");
    const toes = $$(".print .toe");
    let travel = 0;
    let ticking = false;

    const sizeTour = () => {
      if (!tour || !track) return;
      if (reduce.matches) { tour.style.removeProperty("height"); travel = 0; return; }
      travel = Math.max(0, track.scrollWidth - window.innerWidth);
      tour.style.height = `${travel + window.innerHeight * 1.4}px`;
    };

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      // Cabecera y botón del pulgar: aparecen al salir del hero.
      const pastHero = hero ? hero.getBoundingClientRect().bottom < vh * 0.55 : true;
      bar?.classList.toggle("is-shown", pastHero);
      thumb?.classList.toggle("is-shown", pastHero);
      if (thumb) thumb.tabIndex = pastHero ? 0 : -1;

      // Huella: los dedos se encienden con el progreso real de lectura.
      const doc = document.documentElement;
      const read = clamp01(window.scrollY / Math.max(1, doc.scrollHeight - vh));
      toes.forEach((toe, i) => toe.classList.toggle("is-on", read >= (i + 1) / (toes.length + 1)));

      if (words.length && manifest) {
        const r = manifest.getBoundingClientRect();
        const p = reduce.matches ? 1 : clamp01((vh * 0.85 - r.top) / (r.height * 0.75));
        const lit = p * words.length;
        words.forEach((w, i) => w.style.setProperty("--o", (0.16 + 0.84 * clamp01(lit - i)).toFixed(3)));
      }

      if (reduce.matches) return;
      if (hero && heroStage) heroStage.style.setProperty("--p", pinProgress(hero).toFixed(4));

      if (tour && track) {
        const p = pinProgress(tour);
        const t = clamp01((p - 0.1) / 0.8);
        track.style.setProperty("--tx", (-t * travel).toFixed(1));
        tourBar?.style.setProperty("--tp", t.toFixed(3));
        rooms.forEach((room) => {
          const left = room.getBoundingClientRect().left;
          room.style.setProperty("--rv", clamp01((vw - left) / (vw * 0.4)).toFixed(3));
        });
      }
    };

    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    sizeTour();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { sizeTour(); fitPhone(); onScroll(); }, { passive: true });
    reduce.addEventListener("change", () => { sizeTour(); onScroll(); });
  }

  /* ---------- Menú móvil: nace del botón ---------- */
  function initMenu() {
    const btn = $("[data-menu-btn]");
    const menu = $("[data-menu]");
    if (!btn || !menu) return;
    const links = $$("a", menu);
    const set = (open, focus = true) => {
      menu.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Cerrar" : "Menú";
      if (open && focus) links[0].focus({ preventScroll: true });
      if (!open && focus) btn.focus({ preventScroll: true });
    };
    btn.addEventListener("click", () => set(!menu.classList.contains("is-open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false, false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("is-open")) set(false); });
    document.addEventListener("click", (e) => { if (menu.classList.contains("is-open") && !e.target.closest(".hero-menu")) set(false, false); });
  }

  /* ---------- Pestañas de la cabecera: píldora que se desliza ---------- */
  function initTabs() {
    const tabs = $$("[data-tab]");
    const pill = $("[data-pill]");
    const targets = tabs.map((a) => $(a.getAttribute("href")));
    let current = null;
    const move = (a) => {
      if (!pill) return;
      if (!a) { pill.style.setProperty("--po", "0"); return; }
      pill.style.setProperty("--px", `${a.offsetLeft}px`);
      pill.style.setProperty("--pw", `${a.offsetWidth}px`);
      pill.style.setProperty("--po", "1");
    };
    const spy = () => {
      const mid = window.innerHeight * 0.45;
      const i = targets.findIndex((t) => { const r = t.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
      const found = tabs[i] || null;
      if (found === current) return;
      current = found;
      tabs.forEach((a) => (a === found ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      move(found);
    };
    let raf = 0;
    window.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(spy); }, { passive: true });
    window.addEventListener("resize", () => move(current), { passive: true });
    spy();
  }

  /* ---------- Índice: foto que sigue al cursor (interrumpible, desde el valor actual) ---------- */
  function initCursorPhoto() {
    const list = $("[data-index]");
    const box = $("[data-cursor-photo]");
    if (!list || !box) return;
    const img = $("img", box);
    const pos = { x: 0, y: 0, tx: 0, ty: 0, rot: 0 };
    let running = false;
    let shown = false;
    const loop = () => {
      // Interpolación desde la posición actual: siempre retoma donde está.
      const dx = pos.tx - pos.x;
      pos.x += dx * 0.18;
      pos.y += (pos.ty - pos.y) * 0.18;
      pos.rot += (Math.max(-8, Math.min(8, dx * 0.08)) - pos.rot) * 0.15;
      box.style.setProperty("--cx", `${pos.x.toFixed(1)}px`);
      box.style.setProperty("--cy", `${pos.y.toFixed(1)}px`);
      box.style.setProperty("--rot", `${pos.rot.toFixed(2)}deg`);
      if (shown || Math.abs(dx) > 0.5) requestAnimationFrame(loop); else running = false;
    };
    const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    // Centro del hueco real entre el título más largo y el inicio de las descripciones.
    const gapCenter = () => {
      const items = $$("li", list);
      const titleEnd = Math.max(...items.map((li) => {
        const range = document.createRange();
        range.selectNodeContents($("h3", li));
        return range.getBoundingClientRect().right;
      }));
      const descStart = Math.min(...items.map((li) => $("p", li).getBoundingClientRect().left));
      return (titleEnd + 24 + descStart) / 2; // 24 px: lo que se desplaza el título activo
    };
    let gap = 0; // se mide una vez por entrada en la lista y al cambiar el tamaño
    window.addEventListener("resize", () => { gap = 0; }, { passive: true });
    list.addEventListener("pointerenter", () => { gap = 0; });
    list.addEventListener("pointermove", (e) => {
      if (!finePointer.matches || reduce.matches) return;
      // Anclada en el hueco entre título y descripción: sigue al cursor en vertical
      // y solo se inclina un poco en horizontal, así nunca tapa el título que señala.
      if (!gap) gap = gapCenter();
      pos.tx = gap - box.offsetWidth / 2 + (e.clientX - window.innerWidth / 2) * 0.03;
      pos.ty = e.clientY - box.offsetHeight / 2;
      if (!shown) { pos.x = pos.tx; pos.y = pos.ty; }
      start();
    });
    $$("li", list).forEach((li) => li.addEventListener("pointerenter", () => {
      if (!finePointer.matches || reduce.matches || window.innerWidth < 1200) return;
      if (img.getAttribute("src") !== li.dataset.img) img.src = li.dataset.img;
      shown = true;
      box.classList.add("is-on");
      start();
    }));
    list.addEventListener("pointerleave", () => { shown = false; box.classList.remove("is-on"); });
  }

  /* ---------- Dudas ---------- */
  function initFaq() {
    $$("[data-faq] .qa").forEach((qa) => {
      const b = $("button", qa);
      b.addEventListener("click", () => {
        const open = !qa.classList.contains("is-open");
        qa.classList.toggle("is-open", open);
        b.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ---------- Copiar dirección: pulso + iconos que se funden ---------- */
  function initCopy() {
    const btn = $("[data-copy]");
    const text = $("[data-address]")?.textContent.trim();
    const status = $("[data-copy-status]");
    if (!btn || !text) return;
    const label = $(".chip-label", btn);
    let timer = 0;
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(text); } catch { status.textContent = "No se ha podido copiar. La dirección es: " + text; return; }
      btn.classList.remove("is-done");
      void btn.offsetWidth;
      btn.classList.add("is-done");
      label.textContent = "Copiada";
      status.textContent = "Dirección copiada";
      clearTimeout(timer);
      timer = setTimeout(() => { btn.classList.remove("is-done"); label.textContent = "Copiar dirección"; status.textContent = ""; }, 1800);
    });
  }

  /* ---------- Fotos del recorrido: hueco exacto y relevo ---------- */
  function initPhotos() {
    $$(".room .frame img").forEach((img) => {
      const frame = img.closest(".frame");
      const done = () => frame.classList.add("is-loaded");
      if (img.complete) { if (img.naturalWidth > 0) done(); return; }
      img.addEventListener("load", done, { once: true });
    });
  }

  /* ---------- Formulario: validación y botón que pasa a progreso ---------- */
  function initForm() {
    const form = $("[data-form]");
    if (!form) return;
    const submit = $("[data-submit]", form);
    const label = $(".submit-label", submit);
    const status = $("[data-status]", form);
    const original = label.textContent;
    const rules = [
      [form.nombre, "e-name", (el) => el.value.trim().length >= 2],
      [form.telefono, "e-tel", (el) => el.value.replace(/\D/g, "").replace(/^34/, "").length === 9],
      [form.motivo, "e-motivo", (el) => el.value !== ""],
      [form.privacidad, "e-ok", (el) => el.checked],
    ];
    const check = ([input, id, ok]) => {
      const valid = ok(input);
      input.setAttribute("aria-invalid", String(!valid));
      valid ? input.removeAttribute("aria-errormessage") : input.setAttribute("aria-errormessage", id);
      document.getElementById(id).hidden = valid;
      return valid;
    };
    rules.forEach((rule) => {
      const [input] = rule;
      input.addEventListener(input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "blur", () => { if (input.hasAttribute("aria-invalid")) check(rule); });
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (submit.classList.contains("is-sending")) return;
      const bad = rules.map(check).indexOf(false);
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

  fitPhone();
  document.fonts?.ready.then(fitPhone);
  initScroll();
  initMenu();
  initTabs();
  initCursorPhoto();
  initFaq();
  initCopy();
  initPhotos();
  initForm();
})();
