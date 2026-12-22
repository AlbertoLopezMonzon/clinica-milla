# preview-3d · Podología en movimiento

Preview inmersiva de una sola pantalla para la Clínica Podológica Juan Vicente Milla (Massanassa).
Es independiente de la web publicada en la raíz, de `preview-luz/` y del resto de previews: no comparte archivos con ellas.

- Fondo morado con grano y viñeta, titular en dos capas («PODOLOGÍA» detrás del modelo y «en movimiento» delante).
- Modelo 3D (`pie-plantilla.glb`) en el centro: gira despacio y sigue al ratón o al dedo (parallax).
- Llamada (659 193 301), WhatsApp, servicios y dirección. Sin precios ni horarios.
- Respeta `prefers-reduced-motion`: modelo quieto y sin parallax.
- Si no hay WebGL, si el `.glb` no carga o si el navegador no admite módulos, se queda la imagen fija `pie-plantilla.webp`.
- En pantallas de menos de 560 px de alto se permite desplazar, para no esconder el contacto.
- Lleva `noindex` porque es una preview.

Sin build: HTML, CSS y JavaScript. Para verla en local hace falta un servidor (los módulos no cargan con `file://`), por ejemplo `npx http-server preview-3d`.

## Licencias

| Recurso | Origen | Licencia |
|---|---|---|
| `pie-plantilla.glb` y `pie-plantilla.webp` | Modelo propio, generado por código con `modelo/make-model.mjs`. No se ha usado Tripo ni ningún modelo de terceros | Propio, dedicado al dominio público (CC0 1.0) |
| Three.js r170 (`vendor/`) | three.js authors | MIT (`vendor/LICENSE-three.txt`) |
| Manrope, Instrument Serif, DM Sans (`fonts/`) | Google Fonts, mismas copias que `preview-luz/` | SIL Open Font License 1.1 (`fonts/OFL-*.txt`) |
| Icono de teléfono, icono de chat y favicon | Dibujados a mano en SVG | Propios |
| Grano del fondo | Ruido SVG `feTurbulence` generado en el navegador | Propio |

No se usa el logotipo de WhatsApp: el botón lleva un icono genérico de chat.

## Cambiar el modelo por uno hecho en Blender

1. En Blender, deja el modelo **de pie sobre el suelo**, con la puntera hacia **-Y** (en la web queda hacia +Z). El tamaño y el centro dan igual: la web lo centra y lo encuadra sola.
2. Materiales: usa *Principled BSDF* (color base, rugosidad, metálico, texturas si quieres). La web conserva color y texturas y añade un barniz suave.
3. Aplica los modificadores y reduce polígonos si hace falta (*Decimate*): con 20.000–60.000 triángulos va sobrado.
4. *File → Export → glTF 2.0*: formato **glTF Binary (.glb)**. Marca *Apply Modifiers* y *+Y Up*. Activa *Compression* (Draco) solo si el archivo pasa de 3 MB, y en ese caso avisa: hay que añadir el `DRACOLoader` en `app.js`.
5. Guárdalo como `preview-3d/pie-plantilla.glb`, sustituyendo al actual. Si cambias el nombre, cambia `MODEL_URL` en `app.js` y el `preload` de `index.html`.
6. Regenera la imagen de respaldo: abre `preview-3d/?poster` en un servidor local, y en la consola del navegador ejecuta
   `document.querySelector('.model__canvas').toDataURL('image/webp', 0.86)`.
   Guarda el resultado como `pie-plantilla.webp`. También vale una captura con el fondo transparente.
7. Comprueba que el modelo sea tuyo o tenga licencia CC0 o comercial. Los modelos del plan gratuito de Tripo no sirven para esta web.

El encuadre se ajusta en `styles.css` con `--model-y` (centro vertical), `--model-fill-h` y `--model-fill-w` (cuánto ocupa). La velocidad de giro y el parallax están en las constantes del principio de `app.js`.

## Regenerar el modelo actual

`modelo/make-model.mjs` necesita Node y el paquete `three`:

```sh
npm i three@0.170.0
node modelo/make-model.mjs preview-3d/pie-plantilla.glb
```
