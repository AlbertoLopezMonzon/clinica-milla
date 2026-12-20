# Clínica Milla · v6 «Pisada» · diseño antes de código

Referencia de nivel (no de marca): landonorris.com, estudiada en vivo con Agent Browser el 20-12-2026.
Alberto: «no copiar ni igualar su complejidad; tomar la ambición visual y el acabado, adaptado a una clínica».

## Qué tiene la referencia y cómo se traslada
| landonorris.com | Clínica Milla v6 |
|---|---|
| Curvas topográficas finas en todo el fondo | **Mapa de presión plantar**: curvas de nivel concéntricas sacadas de la huella del rótulo real (lo que mide un estudio de la pisada) |
| Casco que se revela bajo el cursor (móvil: «tap to lock») | **La lupa del gabinete**: una lente circular que deja ver la sala real; sigue al cursor con inercia; en móvil se fija tocando |
| Serif ancha en mayúsculas (color de acento) mezclada con grotesca en negrita dentro de la misma frase | Instrument Serif en mayúsculas (acento azul huella) + Archivo estrecha 800 (OFL, autoalojada) |
| Oliva casi negro `#282C20`, blanco roto `#F4F4ED`, lima ácida solo en CTA | Pizarra noche `#151c25` (de la pared azul), papel `#f2efe8`, **azul huella luminoso `#9cbcf0`** solo en acentos y CTA |
| Marquesina con foto en el centro | Marquesina de tratamientos reales con la recepción en el centro |
| Collage disperso con pies de foto pequeños; la foto se colorea al centrarse | Collage de las 6 salas reales con parallax a distintas velocidades; se colorean al centrarse |
| Cabecera: firma en dos líneas, CTA destacado, botón cuadrado de menú | «CLÍNICA / MILLA» en dos líneas, «LLAMAR» destacado, botón cuadrado; menú que nace del botón |

## Grill Me (respondido por delegación)
❓ **Q1** ¿Hero claro u oscuro? ➡️ Claro, como la referencia: papel con curvas plantares y la lente con la sala; después todo pasa a noche.
❓ **Q2** ¿Copiar tipografías? ➡️ No: Archivo en vez de Mona Sans e Instrument Serif en vez de Brier. Mismo lenguaje (mezcla serif/sans en mayúsculas), otra voz.
❓ **Q3** ¿Neón como la lima? ➡️ No (Anti UI Slop: neón por defecto). El acento sale del logo y la pared de la clínica, aclarado hasta 9:1 sobre noche.
❓ **Q4** ¿Smooth scroll tipo Lenis? ➡️ No: scroll nativo (accesibilidad, Doherty). El acabado viene de parallax ligero y escenas.
❓ **Q5** ¿Qué se fija con el scroll? ➡️ Solo el manifiesto (palabras que se encienden). Collage y marquesina se mueven con el scroll sin bloquearlo.
❓ **Q6** ¿Datos? ➡️ Solo reales. Huecos visibles para horario, colegiado y titular.

## Sistema
Colores: noche `#151c25`, noche-2 `#1e2732`, papel `#f2efe8`, tinta `#141a21`, tinta suave `#525b65`, acento `#9cbcf0`, pizarra `#3f5878`.
Tipos: Archivo (wdth 72 %, 800) mayúsculas tracking -0,01em; Instrument Serif mayúsculas para acentos; Inter para texto corrido.
Movimiento (Emil): `--ease-out: cubic-bezier(.23,1,.32,1)`, UI ≤ 300 ms, pulsación `.97`/100 ms, origen en el disparador, hover solo con ratón, reducido = sin parallax ni lente móvil.
