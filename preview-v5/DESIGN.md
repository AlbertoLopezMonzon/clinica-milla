# Clínica Milla · v5 «Luz» · diseño antes de código

## Por qué la v4 era floja (autocrítica de partida)
Una sola sans pesada, un recorte pequeño (425 px) que parecía render barato, todo centrado, fotos sin tratar y secciones que eran listas. Correcto, no memorable.

## Referentes estudiados (capturados con Agent Browser, 20-12-2026)
- **Aventura Dental Arts** (Site of the Day 19-03-2026, 7,41): serif de alto contraste gigante (Instrument Serif + Inter Tight) que cruza un hero partido; la parte sobre la foto cambia de color; cursiva como acento; la foto acaba ocupando la pantalla al hacer scroll. Esquinas con datos mínimos.
- **Dębski Clinic** (Honorable Mention 2023): serif editorial (Heldane) en titular escalonado, foto grande con recorte orgánico, CTA «Umów wizytę» repetido.
- **Namaha / Medwest** (Honorable Mention): fotografía grande, transiciones de página, microinteracciones.
Relación que tomamos prestada: **serif protagonista + foto real grande + composición asimétrica + la foto que gana espacio con el scroll**. Lo que no copiamos: el corte vertical de Aventura (aquí es una rendija inclinada de luz, dirección «light» de Taste).

## Grill Me (árbol de decisiones; respondo yo por delegación de Alberto)
❓ **Q1 Mundo:** ¿oscuro o claro? ➡️ Abrir **oscuro** (rendija de luz sobre el gabinete real) y volver a página clara. Taste «light»: «Use light text and return to a light page below».
❓ **Q2 Tipografía:** ¿sans o serif? ➡️ **Instrument Serif** (titulares, cursiva solo en la segunda línea) + **Inter** (texto). Los dos referentes premiados usan serif; Bricolage se retira.
❓ **Q3 Palabra/frase del hero:** ¿CAMINA (v4), MOVIMIENTO o la frase propia de la clínica? ➡️ «**Pisa fuerte.** *Cuida tus pies.*», el lema real de la v2: no es inventado y tiene ritmo de cartel.
❓ **Q4 Imagen protagonista:** ¿recorte o foto entera? ➡️ Foto entera **gradada** del gabinete de quiropodia dentro de una rendija inclinada. El recorte de la v4 delataba la baja resolución; la rendija usa la foto a su tamaño nativo.
❓ **Q5 Escenas de scroll:** ¿cuántas fijadas? ➡️ Dos: el hero (la rendija se endereza y se abre) y la clínica (recorrido lateral, el pico). El resto quieto, para que el pico se note.
❓ **Q6 Vidrio:** ¿dónde aporta? ➡️ Solo en la cabecera compacta que aparece al salir del hero (pasa sobre fotos y texto). Anti UI Slop: máximo 1-2 elementos.
❓ **Q7 Movimiento firma:** ➡️ **La huella del rótulo**: los 5 dedos del logo de la pared se rellenan según avanzas por la web (progreso real de lectura).
❓ **Q8 CTA:** ¿formulario o teléfono? ➡️ Teléfono primero: cierre con **659 19 33 01** a tamaño de cartel (enlace tel:), formulario como alternativa.
❓ **Q9 Datos:** ➡️ Solo reales. Horario, colegiado, titular: huecos visibles.

## Sistema
- Colores (del local): noche `#0e1319`, papel `#efe9df`, tinta `#141a21`, tinta suave `#535c66`, pizarra `#3f5878`, azul huella `#8aa3c4` (decorativo).
- Tipos: Instrument Serif 400 (+ cursiva), Inter 400–600. Display máx. por línea `clamp(3.2rem, 9vw, 10rem)`.
- Movimiento (Emil): `--ease-out: cubic-bezier(.23,1,.32,1)`; UI ≤ 300 ms; pulsación `scale(.97)` 100 ms; origen en el disparador; hover solo con `(hover:hover) and (pointer:fine)`; escalonado 50 ms; movimiento reducido = sin fijados, solo fundidos.
- Radios: 2 (12 px tarjetas/fotos, 999 px solo botones). Sombras: solo la cabecera elevada.

## Secuencia
1. Hero oscuro con rendija de luz (fijado). 2. Manifiesto: frase serif que se ilumina palabra a palabra. 3. Tratamientos: índice editorial; en escritorio la foto de una sala sigue al cursor. 4. No esperes (pizarra). 5. La clínica (fijado, pico). 6. Primera visita. 7. Dudas. 8. Cierre: teléfono gigante, dirección, formulario.
