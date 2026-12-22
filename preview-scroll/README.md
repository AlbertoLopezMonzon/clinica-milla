# preview-scroll · Podología en movimiento (scroll)

Preview inmersiva con scroll para la Clínica Podológica Juan Vicente Milla (Massanassa).
Es independiente de la web de la raíz (v2), de `preview-luz/`, de `preview-noche/` y de `preview-3d/`: no comparte archivos con ellas.

El pie 3D queda fijo detrás y seis escenas avanzan con el scroll:

1. **Inicio:** «PODOLOGÍA» detrás del pie y «en movimiento» delante.
2. **Quiropodia:** la cámara gira hacia el talón y la planta.
3. **Estudio de la pisada y plantillas a medida:** el pie baja a la plantilla, se vuelve translúcido y el mapa de presiones se enciende del talón a los dedos. El mapa es ilustrativo, no una medición.
4. **Uña encarnada:** zoom a los dedos y las uñas.
5. **Pie diabético y podología infantil:** el pie despega y el talón deja una estela de luz.
6. **Cita:** llamada y WhatsApp (659 193 301), dirección y enlace a la web completa.

No incluye precios ni horarios.

## Cómo funciona

- `js/choreography.js` contiene los fotogramas clave. Cada uno se ancla a una sección (índice y fracción de su altura). El estado 3D se interpola entre ellos y se suaviza en cada fotograma, así que sigue al scroll sin saltos. Para cambiar un plano, edita su línea en `KEYS`.
- `js/scene.js` monta la escena 3D: el pie (`.glb`), la plantilla (se calcula a partir de la huella real del modelo), el mapa de presiones (un shader) y la estela.
- `js/main.js` gestiona el scroll suave (Lenis; en móvil el scroll táctil es el nativo), la entrada y salida de los textos (GSAP ScrollTrigger), los fondos por escena, la barra de progreso, el raíl de escenas y la interacción con el ratón.
- Solo redibuja cuando cambia algo. El pixel ratio está limitado a 1,75 y el bucle se detiene con la pestaña oculta.
- **Movimiento reducido** (`prefers-reduced-motion`): sin scroll suave ni fundidos. Cada escena salta a su plano fijo y todos los textos están visibles.
- **Respaldo:** sin WebGL o si el `.glb` no carga, se muestra un póster por escena (`img/escena-N.webp`), generado con el mismo motor.
- Lleva `noindex` porque es una preview.

Sin build: HTML, CSS y JavaScript. En local hace falta un servidor, por ejemplo `npx http-server preview-scroll`.

## Modelo de pie: origen y licencia

`pie-realista.glb` (1,1 MB, sin Draco porque no hace falta) se ha hecho en **Blender 4.2 LTS** a partir de la **malla base de MakeHuman**, que tiene licencia **CC0 1.0**. Se descargó sin cuenta y sin pago.

- **Archivo de origen:** https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj (commit `3c701a8e52f09e69922e8b598d23be2d7dfc49e3`, SHA-256 del archivo descargado `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`).
- **Cabecera del propio archivo:**
  > This asset was explicitly released as CC0 in september 2020. The license text for CC0 can be found in the root of this repository.
  > The copyright holders at the point of the release to CC0 were: Copyright (C) 2020 Data Collection AB, https://www.datacollection.se · Joel Palmius · Jonas Hauquier
- **Licencia del repositorio:** https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md
  > C. The license for the bundled assets — The assets are defined as any data contributing to the graphical output of MakeHuman. This includes: The base mesh and proxies […] These assets have been released under CC0 1.0 Universal. In summary this means that to the fullest extent possible, it is the intention of the MakeHuman project that anyone can do whatever they want with it.
  >
  > D. Concerning the output from MakeHuman — […] As the assets have been released under CC0, there is no limitation on what you can do with this combined output.

**Qué se ha hecho con la malla** (`modelo/pie_realista.py`):
1. Se recorta el pie derecho unos 20 cm por encima del suelo, para que se vean el tobillo y el arranque de la pierna.
2. Se subdivide dos veces (18.512 caras).
3. Se añaden diez uñas: cada una es una elipse proyectada sobre la superficie del dedo.
4. Se pinta el tono de piel por vértice: la planta y el talón más rosados, y las puntas de los dedos con algo más de color.
5. Se exporta a glTF binario.

En la web, la pierna se desvanece hacia arriba con un shader.

No se ha usado Tripo ni ningún modelo de Sketchfab, CGTrader u otras webs sin licencia clara.

## Resto de licencias

| Recurso | Licencia |
|---|---|
| Malla base de MakeHuman (origen del pie) | CC0 1.0 (ver arriba) |
| `pie-realista.glb`, pósters `img/`, script `modelo/pie_realista.py` | Obra derivada propia de un recurso CC0; se publica también como CC0 |
| Three.js r170 (`vendor/three.module.min.js`, `vendor/addons/`) | MIT (`vendor/LICENSE-three.txt`) |
| GSAP 3.13 y ScrollTrigger (`vendor/gsap.min.js`, `vendor/ScrollTrigger.min.js`) | GSAP Standard "no charge" License, gratuita también para uso comercial: https://gsap.com/standard-license |
| Lenis 1.3 (`vendor/lenis.min.js`) | MIT (`vendor/LICENSE-lenis.txt`) |
| Manrope, Instrument Serif, DM Sans (`fonts/`) | SIL Open Font License 1.1 (`fonts/OFL-*.txt`) |
| Blender 4.2 LTS (herramienta, no se publica) | GPL; lo que se crea con él es tuyo |
| Iconos, favicon, grano, mapa de presiones, estela | Propios |

No se usa el logotipo de WhatsApp: el botón lleva un icono genérico de chat.

## Cambiar el `.glb` por otro modelo

1. En Blender, deja el pie **de pie sobre el suelo** (la planta en Z = 0), con los dedos hacia **-Y**, en **metros** (un pie mide unos 0,25 m) y con el pie derecho si quieres que el mapa de presiones encaje sin tocar nada.
2. Materiales *Principled BSDF*. Si la uña es una pieza aparte, su material debe llamarse «Unas»: la web le da brillo propio. La piel puede usar color por vértice o una textura.
3. *File → Export → glTF 2.0*: formato **glTF Binary (.glb)**, con *+Y Up* y *Apply Modifiers*. Si pasa de 3 MB, reduce polígonos (*Decimate*) o activa *Compression* (Draco). Con Draco hay que añadir `DRACOLoader` en `js/scene.js` y copiar sus decodificadores en `vendor/`.
4. Guárdalo como `preview-scroll/pie-realista.glb`. Si cambias el nombre, cambia `MODEL_URL` en `js/main.js`.
5. La web centra el pie, recalcula la plantilla a partir de su huella y lo desvanece hacia arriba sola. Si los encuadres no encajan, ajusta los fotogramas en `js/choreography.js` (`tx, ty, tz` es el punto que mira la cámara; `dist`, lo cerca que está).
6. Regenera los pósters de respaldo: abre `preview-scroll/?poster=0` … `?poster=5` en un servidor local y guarda cada lienzo como `img/escena-N.webp`, o, desde la carpeta `preview-scroll/` con la preview servida en local, `node modelo/posters.mjs http://127.0.0.1:8080/ img` (necesita Node, `playwright-core` y Chrome).
7. Comprueba que el modelo nuevo sea tuyo, CC0 o con licencia comercial clara, y guarda la prueba aquí. Los modelos del plan gratuito de Tripo no sirven: son públicos y de uso no comercial.

Para regenerar el pie actual:

```sh
# base.obj: https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj
blender -b --factory-startup -P modelo/pie_realista.py -- base.obj pie-realista.glb
# añade --draco al final para comprimir con Draco
```
