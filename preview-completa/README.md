# preview-completa · Clínica Podológica Juan Vicente Milla

Web completa de la clínica, pensada primero para el móvil, con un pie 3D como hilo conductor. Es una preview nueva e independiente: no comparte archivos con la web de la raíz (v2), `preview-luz/`, `preview-noche/`, `preview-3d/` ni `preview-scroll/`.

## Qué contiene (en orden de scroll)

1. **Portada (3D)**: arriba, la mancheta con el nombre de la clínica (H1). En medio, el pie con piel en recorte editorial, de perfil, con «PODOLOGÍA» como textura detrás. Abajo, el lema «Pisa fuerte. Cuida tus pies.», los botones de llamar y WhatsApp y la dirección con enlace a mapas.
2. **Servicios**: quiropodia, estudio de la pisada, plantillas a medida, uña encarnada, pie diabético y podología infantil. Cada uno lleva su enlace para pedir cita.
3. **Si notas esto, llámanos**: las señales de alarma de la v2, el aviso de que la información es orientativa y el 112 para urgencias.
4. **Mira cómo pisas (3D, momento cumbre)**: vista cenital fija. El esqueleto del pie baja hasta la plantilla y el mapa de presiones se enciende del talón (abajo) a los dedos (arriba). El mapa es ilustrativo y la página lo dice.
5. **Prueba en casa: la huella mojada.**
6. **Tu primera visita, paso a paso**: escuchamos, exploramos, tratamos y acompañamos.
7. **Así es la consulta**: las 6 fotos reales de la clínica.
8. **Una clínica de barrio, con atención profesional**.
9. **Dudas habituales**: las 7 preguntas de la v2.
10. **El siguiente paso empieza aquí (sin 3D)**: el nombre como firma, una foto real de la recepción con la huella del mapa como sello, llamada, WhatsApp, dirección, «Cómo llegar» (enlace, sin mapa incrustado) y enlace a la web completa.
11. **Pie de página** con los textos legales de la v2 (`../aviso-legal.html`, `../privacidad.html`, `../cookies.html`).

En móvil hay una barra fija con Llamar y WhatsApp desde que se deja la portada. En escritorio es una píldora flotante. La cabecera tiene el menú «Secciones» (un desplegable accesible; en pantallas anchas, enlaces en línea) y una barra de progreso.

## Técnica

- **Sin build**: HTML, CSS y JavaScript. En local hace falta un servidor (`npx http-server preview-completa`).
- **Funciona sin JavaScript**: todo el contenido está en el HTML. El JS añade el 3D, el menú y los detalles de movimiento.
- **Carga diferida**: Three.js (`js/scene.js`) y el `.glb` se cargan después de pintar la página, con import dinámico y en un momento libre. Mientras tanto se ve un póster.
- **3D solo en dos secciones**: portada (pie con piel) y pisada (esqueleto y plantilla). Las demás tienen fondo sólido y el lienzo se oculta y deja de dibujar. El bucle solo corre mientras algo cambia. Lenis solo se activa con ratón y se duerme al parar el scroll; en táctil el scroll es el nativo.
- **Coste en móvil**: el pixel ratio está limitado a 1,5 en táctil y 1,75 en escritorio. El lienzo mide `100lvh`, así que no se redimensiona cuando aparece o desaparece la barra del navegador.
- **Respaldo**: si no hay WebGL, el `.glb` falla o tarda más de 12 s, el dispositivo tiene ahorro de datos o poca memoria, o se pierde el contexto WebGL, se muestra un póster por escena (`img/escena-*.webp`). Si el contexto se recupera, el 3D vuelve.
- **Movimiento reducido**: sin scroll suave, sin entradas animadas y sin deriva de las palabras gigantes. Cada escena 3D salta a su encuadre fijo.
- **Coreografía**: `js/choreography.js` ancla los fotogramas clave por el id de la sección. Se puede reordenar o reescribir el contenido sin romper la cámara.
- **Varios**: `noindex` (es una preview). JSON-LD `MedicalClinic` con especialidad `Podiatric` y `FAQPage`, sin horario.

## Datos

Todo el texto sale de la v2 de la raíz. Se ha suavizado lo que sonaba a promesa de resultado («¿Duele? No», «salir caminando mejor…», «sin esperas largas»).

**Pendiente de confirmar con la clínica antes de publicar en serio:**
- **Horario**: aparece en la v2, pero el README del repositorio dice que es de ejemplo. Aquí no se muestra.
- **Duración de la primera consulta**: «entre 30 y 45 minutos», según la v2.
- **Anestesia local, ecografía y plataforma de presiones**: constan en la v2; hay que confirmar que siguen siendo así.
- **Papilomas**: no constan en la v2, así que no se mencionan. Si la clínica los trata, se pueden añadir a quiropodia.
- **Para cuando la web sea definitiva**: fotos del profesional, número de colegiado o titulación (si quiere publicarlos), enlace de Google Business, aparcamiento y accesibilidad del local.
- **Textos legales**: hay que revisar que los de la raíz lleven los datos reales del responsable.
- **Dominio**: el JSON-LD usa la URL de GitHub Pages. Al publicar en el dominio real, hay que cambiar `url` y `@id`, quitar `noindex` y añadir `canonical`.

## Iteración 2 (22/12/2026): nombre protagonista y pie menos repetitivo

Feedback de Alberto tras verla en el móvil: el nombre se veía muy pequeño y el pie se repetía.

- **Nombre.** El H1 pasa a ser «Clínica Podológica Juan Vicente Milla · Podólogo en Massanassa», compuesto como una mancheta de revista arriba de la portada. «Juan Vicente» y «Milla» van en dos líneas, con un tamaño de `clamp(2.4rem, 12.4vw, 3.3rem)` en móvil y de hasta 7rem en escritorio. «Pisa fuerte. Cuida tus pies.» queda como lema y «PODOLOGÍA», como textura al 13 % de opacidad. Se quita «en movimiento».
- **Cabecera.** En la portada no muestra la marca, para no duplicarla: queda invisible, `inert` y `aria-hidden`. Al bajar aparece más grande que antes. En el contacto, el nombre funciona como firma.
- **Pie con tres lecturas distintas:**
  1. **Portada:** pie con piel, de perfil y en grande, que entra por la derecha con el talón cortado por el borde. Al bajar camina en horizontal y sale de cuadro.
  2. **Pisada:** vista cenital, con el talón abajo y los dedos arriba. La piel desaparece y queda un esqueleto que baja hasta la plantilla mientras el mapa se enciende.
  3. **Contacto:** sin 3D. Foto real de la recepción, la huella del mapa de presiones como sello y el nombre como firma.

### Modelos de pie revisados para dar variedad

| Fuente | Licencia comprobada en la fuente | ¿Descarga sin cuenta? | Decisión |
|---|---|---|---|
| **NIH 3D «Foot Bones_Human Skeleton»** (3DPX-016821, My Segmenter): https://3d.nih.gov/entries/3DPX-016821/2 | La página muestra «Licensing: CC-BY», enlazado a https://creativecommons.org/licenses/by/4.0/ | Sí: los STL se sirven desde la API pública del NIH (`/api/submissions/22648/files/input/<id>`). Los enlaces directos a S3 dan «Access Denied» | **Usado** en la pisada (`huesos-pie.glb`, 470 KB). Se usó el pie izquierdo (20 huesos), reflejado, orientado, escalado y simplificado con `modelo/huesos_pie.py`. La segmentación original no incluye el astrágalo ni la falange proximal del 5.º dedo. La atribución está en el pie de página |
| OpenGameArt «Human Foot 3D Model» (byzmod3d, 20/03/2026): https://opengameart.org/content/human-foot-3d-model | CC0. El autor dice: «It was modeled using reference images of my own foot. There is no need to provide credits.» | Sí (`pe.obj`) | Válido, pero **no usado**: sería un tercer pie con piel y volvería a ser repetitivo. Queda como alternativa |
| Womp «Feet»: https://flowerpecker.womp.com/assets/feet-1zivn7quqm/ | CC0 | **No**: «Included with Womp Pro… No downloads, runs in your browser» | Descartado |
| BodyParts3D (DBCLS): https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/README_e.html | CC BY-SA 2.1 JP | Sí (zip de 127 MB) | Descartado: el NIH ofrece huesos parecidos con CC BY, que no obliga a compartir igual |
| Z-Anatomy: https://github.com/LluisV/Z-Anatomy | CC BY-SA 4.0 | Sí (.blend/FBX enormes) | Descartado: proyecto inactivo, compartir igual y un archivo muy pesado para un solo pie |
| NIH 3DPX-000904 | CC BY-NC-SA | — | Descartado: no comercial |
| Blend Swap «Foot Topology» (CC0) | CC0 | No: pide cuenta | Descartado |
| Sketchfab, CGTrader, TurboSquid, Fab, Free3D, Mint, Rigmodels | Licencias variables o no verificables | Cuenta o pago | Descartados por norma |
| Variantes de MakeHuman (pie izquierdo, otra edad) | CC0 | Sí | No hacían falta: la variedad la dan el encuadre, la luz y el esqueleto |

Los STL originales y la página de la entrada del NIH (prueba de la licencia) se guardaron en la carpeta de trabajo de la sesión. Para regenerar el esqueleto:

```sh
blender -b --factory-startup -P modelo/huesos_pie.py -- <carpeta con los STL "-L"> huesos-pie.glb
```

## Licencias

| Recurso | Licencia |
|---|---|
| `huesos-pie.glb` | «Foot Bones_Human Skeleton», My Segmenter, NIH 3D 3DPX-016821, **CC BY 4.0**; adaptado (reflejado, orientado, escalado y simplificado). La atribución está en el pie de página |
| `pie-realista.glb` | Derivado de la malla base de MakeHuman (CC0 1.0); hecho en Blender 4.2. Prueba de licencia y proceso en `../preview-scroll/README.md` y `modelo/pie_realista.py` |
| Pósters `img/escena-*.webp` e `img/huella.webp` | Renders propios (pie CC0, plantilla y mapa propios; el póster de la pisada incluye los huesos CC BY) |
| Fotos `img/clinica/*` | Fotos reales de la clínica, aportadas por el cliente (las mismas de la v2) |
| Three.js r170 | MIT (`vendor/LICENSE-three.txt`) |
| GSAP 3.13 y ScrollTrigger | GSAP Standard "no charge" License: https://gsap.com/standard-license |
| Lenis 1.3 | MIT (`vendor/LICENSE-lenis.txt`) |
| Manrope, Instrument Serif, DM Sans | SIL Open Font License 1.1 (`fonts/OFL-*.txt`) |
| Iconos, grano, mapa de presiones | Propios |

## Cómo se decidió (resumen Whisper)

El plan se criticó antes de construir y el resultado, después, con capturas.

**Participantes:**
- **ChatGPT y Gemini**: consultados por Alberto en su navegador, con sus cuentas existentes. El coordinador no tenía acceso directo a ninguno de los dos: no había CLI de Codex ni de Gemini, ni claves de API, ni sesión de navegador conectada.
- **Cinco subagentes**, con papeles separados:
  - dirección de arte y motion;
  - UX móvil y accesibilidad;
  - copy, SEO local y confianza clínica;
  - rendimiento y WebGL;
  - abogado del diablo.

**Decisiones principales:**
- La clínica primero: el 3D solo en tres momentos, los servicios en una lista normal y la llamada y WhatsApp siempre a mano.
- Una palabra gigante por capítulo, que hace de separador.
- Ni primeros planos de dedos ni el pie a tamaño de niño.
- Textos suavizados y WhatsApp con un mensaje neutro, para no enviar el motivo de salud a un tercero.
- Lo descartado, con su motivo:
  - El pie mate estilizado: se pidió un pie realista.
  - Quitar el indicador de progreso: se pidió expresamente.
  - El mapa incrustado: es pesado, así que va un enlace a «Cómo llegar».
  - Los nombres de fase («01 Aire…»): no aportan nada al paciente.
  - Quitar «Ver la web completa»: se pidió el enlace a la v2.

## Cambiar el modelo

Mismo proceso que en `../preview-scroll/README.md` (apartado «Cambiar el `.glb`»). Después, regenera los pósters con:

```sh
node modelo/posters.mjs http://127.0.0.1:8080/ img
```

Ejecútalo desde `preview-completa/`, con la preview servida en local. Necesita Node, `playwright-core` y Chrome.
