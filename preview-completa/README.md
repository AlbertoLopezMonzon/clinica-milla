# preview-completa · Clínica Podológica Juan Vicente Milla

Web completa de la clínica, pensada primero para el móvil, con un pie 3D como hilo conductor. Es una preview nueva e independiente: no comparte archivos con la web de la raíz (v2), `preview-luz/`, `preview-noche/`, `preview-3d/` ni `preview-scroll/`.

## Qué contiene (en orden de scroll)

1. **Portada (3D)**: «PODOLOGÍA» enorme detrás del pie y «en movimiento» delante. Debajo, el titular real «Pisa fuerte. Cuida tus pies.», «Podólogo en Massanassa», los botones de llamar y WhatsApp y la dirección con enlace a mapas.
2. **Servicios**: quiropodia, estudio de la pisada, plantillas a medida, uña encarnada, pie diabético y podología infantil. Cada uno lleva su enlace para pedir cita.
3. **Si notas esto, llámanos**: las señales de alarma de la v2, el aviso de que la información es orientativa y el 112 para urgencias.
4. **Mira cómo pisas (3D, momento cumbre)**: la escena se queda fija mientras el pie apoya en la plantilla, se vuelve translúcido y el mapa de presiones se enciende del talón a los dedos. El mapa es ilustrativo y la página lo dice.
5. **Prueba en casa: la huella mojada.**
6. **Tu primera visita, paso a paso**: escuchamos, exploramos, tratamos y acompañamos.
7. **Así es la consulta**: las 6 fotos reales de la clínica.
8. **Una clínica de barrio, con atención profesional**.
9. **Dudas habituales**: las 7 preguntas de la v2.
10. **El siguiente paso empieza aquí (3D)**: el pie vuelve a pisar firme. Llamada, WhatsApp, dirección, «Cómo llegar» (enlace, sin mapa incrustado) y enlace a la web completa.
11. **Pie de página** con los textos legales de la v2 (`../aviso-legal.html`, `../privacidad.html`, `../cookies.html`).

En móvil hay una barra fija con Llamar y WhatsApp desde que se deja la portada. En escritorio es una píldora flotante. La cabecera tiene el menú «Secciones» (un desplegable accesible; en pantallas anchas, enlaces en línea) y una barra de progreso.

## Técnica

- **Sin build**: HTML, CSS y JavaScript. En local hace falta un servidor (`npx http-server preview-completa`).
- **Funciona sin JavaScript**: todo el contenido está en el HTML. El JS añade el 3D, el menú y los detalles de movimiento.
- **Carga diferida**: Three.js (`js/scene.js`) y el `.glb` se cargan después de pintar la página, con import dinámico y en un momento libre. Mientras tanto se ve un póster.
- **3D solo en tres secciones**: portada, pisada y contacto. Las demás tienen fondo sólido y el lienzo se oculta y deja de dibujar. El bucle solo corre mientras algo cambia. Lenis solo se activa con ratón y se duerme al parar el scroll; en táctil el scroll es el nativo.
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

## Licencias

| Recurso | Licencia |
|---|---|
| `pie-realista.glb` | Derivado de la malla base de MakeHuman (CC0 1.0); hecho en Blender 4.2. Prueba de licencia y proceso en `../preview-scroll/README.md` y `modelo/pie_realista.py` |
| Pósters `img/escena-*.webp` | Renders propios del modelo anterior (CC0) |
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
