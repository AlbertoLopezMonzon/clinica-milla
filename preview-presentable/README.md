# Preview final presentable · Clínica Podológica Juan Vicente Milla

Vista previa `noindex`. No es la web definitiva: faltan los datos de la lista de pendientes. La raíz (v2) no depende de esta carpeta.

## Idea
La sala de la clínica: pared azul, rodapié blanco y tarima. El pie se apoya y levanta el talón; de él salen la huella, el mapa de presión y la foto de la recepción. La huella, el contorno y los 26 huesos vienen del mismo cuerpo, por eso encajan.

## Marca
El rótulo está **redibujado sobre la foto de la pared de la clínica** (`#marca` y `#rotulo` en `index.html`). Sirve para la vista previa; hay que cambiarlo por el vectorial original cuando la clínica lo facilite.

## Colores
No hay manual corporativo ni logo vectorial. Los colores están **medidos en las fotos** y llevados al mismo tono (214-218º). No es una identidad oficial.

| Token | Hex | Origen |
|---|---|---|
| `--azul-logo` | #86a0c9 | huella del rótulo; #67778c en bruto (recepción), corregido con el blanco de la pared |
| `--azul-marca` | #6f8bb8 | la misma huella con más cuerpo, para verse sobre blanco |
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
| A1 | entrada del nombre (200 ms, siempre visible) | carga | quieto |
| A2 | el talón se levanta (32 fotogramas) | scroll | foto fija |
| A3 | dibujo fijo → 3D de la pisada | al acercarse, en una pausa del scroll | dibujo fijo |
| A4 | zona activa: huesos encendidos y presión | scroll, toque | sin suavizado / textos seguidos |
| A5 | rastro de calor bajo el dedo o el ratón | arrastre, toque | se conserva, lo mueve la persona |
| A6 | menú | toque | sin transición / oculto |
| A7 | servicio abierto y zonas de la huella | toque, ratón | sin transición / todo abierto |
| A8 | línea de la primera visita | scroll | línea fija |
| A9 | la foto se abre desde la huella | scroll | foto entera |
| A10 | barra Llamar / Pedir cita | posición; se aparta en portada, avisos, cita y pie | sin transición / al final de la página |
| A11 | resumen del formulario | botón | igual / formulario desactivado |

## Portada
Imagen y fotogramas renderizados con Blender 4.2 (Cycles). `img/paso-*.webp` es la foto fija; `img/paso/*.webp`, solo el trozo que cambia; `js/paso-datos.js` dice dónde va. Es una ilustración 3D, no una foto de un paciente.

## Formulario
Un solo punto de configuración: `js/config.js` → `endpoint`. Vacío = no envía nada, no exige ni preselecciona ningún dato y solo prepara un resumen para la llamada (lo que falta sale como «Sin indicar»). Con dirección, nombre y teléfono pasan a ser obligatorios. `js/form.js` se carga aparte: si falla otro archivo, el formulario sigue; si falla él, queda bloqueado y dice que llames. Un enlace `<a href="#form-cita" data-servicio="Nombre">` deja ese servicio elegido en el formulario. Antes de activarlo: servicio elegido por la clínica, contrato de encargado del tratamiento, textos legales completos y retirar `#form-aviso` del HTML (si se olvida, `form.js` lo quita).

## Compilar el 3D
`src/scene.js` → `js/scene.js` con esbuild (`--bundle --minify --format=esm`), three 0.170.

Sin WebGL, con ahorro de datos o con 2 GB de memoria no se baja el motor: la escena no se fija y cada zona enseña su dibujo (`img/pisada-0…3.webp`, sacados del mismo motor sobre `--azul-noche`).

## Licencias
- Esqueleto y contorno: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Adaptado: pie derecho aislado, girado y comprimido.
- Pie de la portada: MakeHuman (malla y piel), CC0. Tarima y tela: Poly Haven, CC0. three.js: MIT (`js/LICENSE-three.txt`). GSAP: licencia estándar gratuita.
- Bricolage Grotesque e Inter: OFL 1.1 (`fonts/OFL-*.txt`). Fotos: de la clínica, con el blanco corregido.

## Textos sin confirmar
- «¿Qué llevo a la consulta?» se ha retirado: la respuesta (calzado, plantillas, informes) no la ha confirmado la clínica. Si la confirma, va en `.faq`, dentro de `#visita`.
- Los cuatro pasos de «Tu primera visita» y la lista de «No esperes si notas esto» son generales y prudentes. La clínica tiene que revisarlos.
- Los nombres «Gabinete de quiropodia» y «Gabinete de podología» se han quitado de los pies de foto hasta que la clínica diga cómo los llama.

## Bloquea la publicación real
Mientras falte algo de esta lista, la página sigue como vista previa `noindex`:
- Servicios que ofrece la clínica y sus descripciones.
- Textos legales: aviso legal, privacidad y cookies.
- Titular, NIF, correo, número de colegiado y horario.
- Servicio de envío del formulario. Hoy no envía nada.
- Logotipo original en vectorial.

También pendientes, sin bloquear: textos de primera visita y avisos, foto profesional y dominio.
