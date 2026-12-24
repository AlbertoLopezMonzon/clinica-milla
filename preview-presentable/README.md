# Preview final presentable · Clínica Podológica Juan Vicente Milla

Vista previa `noindex`. No es la web definitiva: faltan los datos de la lista de pendientes. La raíz (v2) no depende de esta carpeta.

## Idea
La sala de la clínica: pared azul, rodapié blanco y suelo de roble. El pie se apoya, levanta el talón y deja la huella. Todo lo demás sale de esa huella: servicios, presión y foto.

## Colores
No hay manual corporativo ni logo vectorial. Los colores están **medidos en las fotos** y llevados al mismo tono (214-218º). No es una identidad oficial.

| Token | Hex | Origen |
|---|---|---|
| `--azul-logo` | #86a0c9 | huella del rótulo; #67778c en bruto (recepción), corregido con el blanco de la pared |
| `--azul-pared` | #41587f | pared de recepción y gabinetes; #2e4057 a #5f7189 en bruto |
| `--azul-pared-luz` | #54709c | la misma pared iluminada |
| `--azul-noche` | #17233a | mismo tono, escena de la pisada |
| `--azul-accion` | #2f5596 | mismo tono, oscurecido para botones y enlaces (AA) |
| `--roble` | #b98f67 | suelo y mostrador; #947966 en bruto |
| `--cobre` | #8a4520 | lámparas; solo avisos |
| `--tinta` | #1b2638 | letras del rótulo |

## Animaciones
| ID | Qué | Disparo | Sin movimiento / sin JS |
|---|---|---|---|
| A1 | entrada del nombre (450 ms, siempre visible) | carga | quieto |
| A2 | el nombre encoge hasta ser la marca | scroll | se conserva, 1:1 con el scroll / nombre fijo arriba |
| A3 | el talón se levanta | scroll | pie apoyado |
| A4 | póster → 3D | carga diferida | póster |
| A5 | menú | toque | sin transición / oculto |
| A6 | servicio abierto y zonas de la huella | toque, ratón | sin transición / todo abierto |
| A7 | zona de la pisada | toque | sin transición / textos seguidos |
| A8 | mapa de presión y barrido | scroll | mapa completo |
| A9 | rastro de calor bajo el dedo o el ratón | arrastre | se conserva, lo mueve la persona |
| A10 | línea de la primera visita | scroll | línea fija |
| A11 | la foto se abre desde la huella | scroll | foto entera |
| A12 | barra Llamar / Pedir cita | posición | sin transición / siempre visible |
| A13 | respuesta del formulario | envío | igual / formulario desactivado |

## Formulario
Un solo punto de configuración: `js/config.js` → `endpoint`. Vacío = no envía nada y lo dice. Antes de activarlo: servicio elegido por la clínica, contrato de encargado del tratamiento, textos legales completos y retirar `#form-aviso`.

## Compilar el 3D
`src/scene.js` → `js/scene.js` con esbuild (`--bundle --minify --format=esm`), three 0.170.

## Licencias
- Huesos: «Foot Bones_Human Skeleton», My Segmenter, NIH 3D (3DPX-016821), CC BY 4.0. Adaptado: reducido, comprimido y reflejado.
- Pie: MakeHuman, CC0. three.js: MIT (`js/LICENSE-three.txt`). GSAP: licencia estándar gratuita.
- Bricolage Grotesque e Inter: OFL 1.1 (`fonts/OFL-*.txt`). Fotos: de la clínica, con el blanco corregido.

## Pendiente de la clínica
Ver el informe de entrega: titular y NIF, correo, nº de colegiado, horario, lista de servicios, textos de primera visita y avisos, servicio del formulario, logo vectorial, foto profesional, dominio.
