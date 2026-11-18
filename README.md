# Web de la Clínica Podológica J Milla

Web de presentación para una clínica de podología de Massanassa (Valencia), hecha como trabajo freelance con la autorización del cliente. Es una página de una sola pantalla de entrada, con animaciones, galería de la clínica y un logo en 3D.

> **Demo:** los datos de contacto (teléfono, dirección y horario) son de ejemplo y el formulario todavía no envía mensajes, porque falta configurar el servicio de envío.

## Qué incluye

- Diseño responsive, pensado primero para móvil.
- Animaciones con **GSAP**: pantalla de carga, titular, scroll horizontal fijado, contadores, proceso y parallax.
- Logo en 3D con **Three.js**, que extruye un SVG. Se descarga después de pintar la página y se salta con el ahorro de datos.
- Galería de fotos de la clínica y página de servicios.
- Páginas legales: aviso legal, política de cookies y política de privacidad.
- Respeta `prefers-reduced-motion`: sin animaciones y con el logo 3D fijo.
- Datos estructurados (JSON-LD) para buscadores.

## Tecnologías

HTML, CSS y JavaScript sin framework, con GSAP y Three.js. Las fuentes están incluidas en el repositorio.

## Cómo abrirla

Abre la carpeta en VS Code y lanza **Live Server** sobre `index.html`. También funciona abriendo `index.html` directamente en el navegador.

## Estructura

- `index.html`: la página principal.
- `css/`: estilos, fuentes y galería.
- `js/`: animaciones, galería, logo en 3D y lógica de la página.
- `assets/`: fotos de la clínica y fuentes.
- `aviso-legal.html`, `cookies.html`, `privacidad.html`: páginas legales.

## Pendiente

- Sustituir el azul provisional (`--accent` en `css/styles.css`) por el del logo definitivo.
- Cambiar teléfono, dirección, horario y servicios por los reales, también en el JSON-LD del `<head>`.
- Poner el identificador real del formulario de Formspree.

## Autor

Alberto López Monzón · 2.º de Desarrollo de Aplicaciones Web.
