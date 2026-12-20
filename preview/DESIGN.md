# Clínica Podológica Juan Vicente Milla · Diseño v3 (vista previa)

## Para quién y para qué
Vecinos de Massanassa y alrededores, muchos mayores o con niños, que buscan podólogo en el móvil.
Modo **Persuade**: en 3 segundos deben saber qué es, dónde está y cómo pedir cita (llamar).
Acción principal: **llamar al 659 19 33 01**. Secundaria: «Cómo llegar» y el formulario.

## Mundo visual
Sale del propio local (fotos reales), no de una plantilla:
- **Papel** `#f6f4ef`: pared blanca con luz cálida. Superficies `#fffdf9`.
- **Pizarra** `#3f5878`: la pared azul de la recepción y el gabinete. Color de marca, enlaces y botón principal (6,6:1 sobre papel).
- **Huella** `#8aa3c4`: el azul claro del logo de la pared. Solo decorativo (nunca texto).
- **Roble** `#7a5a3c`: el suelo de madera. Acento mínimo (detalles de estado, subrayados).
- **Tinta** `#1d2733` y **tinta suave** `#56606b` (5,8:1).
- Sin degradados de color, sin cristal, sin brillos, sin sombras de color.

Tipografía (autoalojada, ya en el repo): **Bricolage Grotesque** para titulares (500–800), **Inter** para texto.
Escala: display `clamp(3.6rem, 13vw, 11rem)` solo en el hero; h2 `clamp(2rem, 4.6vw, 3.4rem)`; texto 1.0625rem, medida ≤ 68ch.

Marca: la clínica ya tiene logo (rótulo «CLÍNICA MILLA · PODÓLOGO» con huella). No se rediseña.
Se usa la huella de la v2 como marca pequeña y el nombre oficial en texto. Pendiente: logo vectorial original.

## Hero (sobrio premium)
- Una palabra enorme: **«Podología»**, con «en Massanassa» debajo en tamaño de texto grande.
- Protagonista: foto real del **gabinete de quiropodia** (el servicio), recortada en vertical, mucho aire alrededor.
- Datos en las esquinas: arriba izq. «Massanassa · Valencia»; arriba der. teléfono; abajo izq. dirección; abajo der. «Cómo llegar».
- **Un solo movimiento**: la foto se descubre una vez al cargar (clip-path de abajo arriba, 900 ms, ease-out exponencial). Con `prefers-reduced-motion` aparece directamente.

## Secciones (8 + pie)
1. Hero.
2. Qué tratamos: 6 servicios como lista editorial (nombre grande + una frase), sin iconos ni numeración.
3. «No esperes si notas…»: señales para llamar ya (contenido sanitario útil de la v2).
4. Primera visita: 4 pasos. Lista ordenada porque el orden sí informa (no numeración decorativa).
5. La clínica: 6 fotos reales con **skeleton handoff** (hueco del tamaño exacto → foto al cargar, sin saltos).
6. Dudas frecuentes: `<details>` nativos.
7. Contacto: dirección, teléfono, horario (**hueco visible**: pendiente), Cómo llegar (39.411802,-0.399875).
8. Pedir cita: formulario mínimo con **botón → progreso**.

## Transiciones (pocas y con oficio)
- **Menú que crece desde el botón**: el panel nace del botón con `clip-path: circle()` centrado en él; 320 ms ease-out al abrir, 200 ms al cerrar; Esc cierra y devuelve el foco; interrumpible.
- **Skeleton handoff**: cada foto tiene `aspect-ratio` fijo y fondo de papel tostado; al `load` la imagen entra con opacidad+desenfoque 4px→0 en 280 ms. Sin CLS.
- **Botón a progreso**: al enviar, el botón conserva su sitio, el texto pasa a «Enviando…» y una barra recorre su ancho; luego muestra el resultado en una región `aria-live`. En la vista previa el formulario no está conectado y lo dice con claridad (no se simula un éxito).
- Nada más se anima. Ni fundidos al hacer scroll, ni contadores, ni cursor.

## UX
- **Fitts**: botón «Llamar» fijo abajo en móvil (zona del pulgar, 56 px de alto, ancho completo); objetivos ≥ 44 px.
- **Hick**: menú con 4 entradas; formulario con 3 campos obligatorios; 6 servicios máximo.
- **Doherty**: toda respuesta a una acción < 400 ms (menú 320 ms, detalles inmediatos, feedback del botón en el mismo frame).

## Legal España
Aviso legal, privacidad y cookies enlazados en el pie. Casilla de privacidad **sin premarcar** y obligatoria.
Solo datos necesarios: nombre, teléfono, motivo; mensaje opcional con aviso de no dar más datos de salud de los necesarios.
Sin cookies ni terceros al cargar (sin CDN, sin mapas incrustados, fuentes locales) → no hace falta banner.
Accesibilidad: saltar al contenido, foco visible, teclado completo, `alt` descriptivo, contraste AA.

## Huecos de datos (no inventar)
Horario · número de colegiado y colegio · titular y NIF · correo · servicio del formulario · logo vectorial · tarifas · WhatsApp (no existe en la web).
