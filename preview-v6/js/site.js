/* Clínica Milla · v6 «Pisada» (vista previa). Sin dependencias. */
(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Teléfono del cierre a todo el ancho ---------- */
  function fitPhone() {
    const el = $("[data-fit-phone]");
    if (!el) return;
    el.style.setProperty("--fit-phone", "100px");
    el.style.display = "inline-block";
    const natural = el.getBoundingClientRect().width;
    el.style.removeProperty("display");
    el.style.setProperty("--fit-phone", `${Math.floor((el.parentElement.clientWidth * 0.99 / natural) * 100)}px`);
  }

  /* ---------- Manifiesto: palabras, conservando las de serif ---------- */
  function splitWords() {
    const p = $("[data-words]");
    if (!p) return [];
    p.setAttribute("aria-label", p.textContent.replace(/\s+/g, " ").trim());
    const nodes = Array.from(p.childNodes);
    p.textContent = "";
    nodes.forEach((node) => {
      const serif = node.nodeType === 1 && node.classList.contains("serif");
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { p.append(" "); return; }
        const span = document.createElement("span");
        span.className = serif ? "w serif" : "w";
        span.setAttribute("aria-hidden", "true");
        span.textContent = part;
        p.append(span);
      });
    });
    return $$(".w", p);
  }

  /* ---------- Bucle de scroll: cabecera, manifiesto, marquesina, collage ---------- */
  function initScroll() {
    const head = $("[data-head]");
    const thumb = $("[data-thumb]");
    const hero = $(".hero");
    const darks = $$(".manifest, .marquee, .collage, .urgent, .finale, .footer");
    const manifest = $("[data-manifest]");
    const words = splitWords();
    const rows = $$("[data-mq]");
    const marquee = $("[data-marquee]");
    const pieces = $$(".piece");
    let ticking = false;
    let lastY = window.scrollY;

    const update = () => {
      ticking = false;
      // Cabecera: se esconde al bajar y vuelve al subir (o cerca del inicio).
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 6) { head?.classList.toggle("is-hidden", y > lastY && y > window.innerHeight * 0.6); lastY = y; }
      const vh = window.innerHeight;
      const headY = 40;
      const onDark = darks.some((s) => { const r = s.getBoundingClientRect(); return r.top <= headY && r.bottom > headY; });
      head?.classList.toggle("on-dark", onDark);

      const past = hero ? hero.getBoundingClientRect().bottom < vh * 0.4 : true;
      thumb?.classList.toggle("is-shown", past);
      if (thumb) thumb.tabIndex = past ? 0 : -1;

      if (words.length && manifest) {
        const r = manifest.getBoundingClientRect();
        const span = r.height - vh;
        const p = reduce.matches ? 1 : clamp01((-r.top + vh * 0.25) / Math.max(1, span * 0.85));
        const lit = p * words.length;
        words.forEach((w, i) => w.style.setProperty("--o", (0.14 + 0.86 * clamp01(lit - i)).toFixed(3)));
      }
      if (reduce.matches) return;

      if (marquee && rows.length) {
        const r = marquee.getBoundingClientRect();
        const t = (vh - r.top) / (vh + r.height); // 0→1 mientras cruza la pantalla
        rows.forEach((row) => {
          const half = row.scrollWidth / 2;
          const dir = Number(row.dataset.mq);
          const x = dir > 0 ? -t * half * 0.6 : -half * 0.6 + t * half * 0.6;
          row.style.setProperty("--mx", `${x.toFixed(1)}px`);
        });
      }

      pieces.forEach((piece) => {
        const r = piece.getBoundingClientRect();
        const center = r.top + r.height / 2 - vh / 2;
        piece.style.setProperty("--py", `${(-center * Number(piece.dataset.speed || 0)).toFixed(1)}px`);
        piece.style.setProperty("--c", (1 - clamp01(Math.abs(center) / (vh * 0.55))).toFixed(3));
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { fitPhone(); onScroll(); }, { passive: true });
  }

  /* ---------- La lupa: sigue al cursor con inercia; en táctil se fija tocando ---------- */
  function initLens() {
    const hero = $(".hero");
    const wrap = $("[data-lens-wrap]");
    const lens = $("[data-lens]");
    const hint = $("[data-lens-hint]");
    if (!hero || !wrap || !lens) return;
    const s = { x: 0, y: 0, tx: 0, ty: 0 };
    let running = false;
    const loop = () => {
      s.x += (s.tx - s.x) * 0.1; // desde el valor actual: siempre interrumpible
      s.y += (s.ty - s.y) * 0.1;
      wrap.style.setProperty("--lx", `${s.x.toFixed(1)}px`);
      wrap.style.setProperty("--ly", `${s.y.toFixed(1)}px`);
      lens.style.setProperty("--ix", `${(-s.x * 0.35).toFixed(1)}px`); // la sala se desplaza al revés: profundidad
      lens.style.setProperty("--iy", `${(-s.y * 0.35).toFixed(1)}px`);
      if (Math.abs(s.tx - s.x) > 0.3 || Math.abs(s.ty - s.y) > 0.3) requestAnimationFrame(loop); else running = false;
    };
    const aim = (cx, cy, strength) => {
      if (reduce.matches) return;
      const r = hero.getBoundingClientRect();
      s.tx = (cx - r.left - r.width / 2) * strength;
      s.ty = (cy - r.top - r.height * 0.47) * strength;
      if (!running) { running = true; requestAnimationFrame(loop); }
    };
    hero.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") aim(e.clientX, e.clientY, 0.16); });
    hero.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") aim(hero.getBoundingClientRect().left + hero.clientWidth / 2, hero.getBoundingClientRect().top + hero.clientHeight * 0.47, 0); });
    hero.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && !e.target.closest("a, button")) aim(e.clientX, e.clientY, 0.22); });
    if (hint && fine.matches) hero.addEventListener("pointermove", () => hint.style.opacity = "0", { once: true });
  }

  /* ---------- Menú: nace del botón cuadrado ---------- */
  function initMenu() {
    const btn = $("[data-menu-btn]");
    const menu = $("[data-menu]");
    const head = $("[data-head]");
    if (!btn || !menu) return;
    const links = $$("a", menu);
    const set = (open, focus = true) => {
      menu.classList.toggle("is-open", open);
      head.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      if (open && focus) links[0].focus({ preventScroll: true });
      if (!open && focus) btn.focus({ preventScroll: true });
    };
    btn.addEventListener("click", () => set(!menu.classList.contains("is-open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false, false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("is-open")) set(false); });
    document.addEventListener("click", (e) => { if (menu.classList.contains("is-open") && !menu.contains(e.target) && !btn.contains(e.target)) set(false, false); });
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

  /* ---------- Copiar dirección ---------- */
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

  /* ---------- Formulario ---------- */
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
      label.textContent = "ENVIANDO…";
      status.classList.remove("is-info");
      status.textContent = "";
      setTimeout(() => {
        submit.classList.replace("is-sending", "is-done");
        label.textContent = "NO ENVIADO (VISTA PREVIA)";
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
  initLens();
  initMenu();
  initFaq();
  initCopy();
  initForm();
})();
