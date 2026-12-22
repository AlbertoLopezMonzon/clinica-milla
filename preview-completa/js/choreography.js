// Coreografía del pie: dos apariciones con lecturas distintas.
//  · Portada: pie con piel, de perfil y en grande, cortado por el borde como en una revista.
//    Al bajar camina en horizontal y sale de cuadro.
//  · Pisada: vista cenital. La piel desaparece y queda el esqueleto (lectura biomecánica), que baja
//    en vertical hasta la plantilla mientras el mapa se enciende del talón (abajo) a los dedos (arriba).
// El contacto ya no tiene 3D: es foto real, huella y nombre.
// Cada fotograma clave se ancla a una sección por su id y a una fracción de su altura.

// yaw: giro del pie · heelUp: talón arriba · lift/walk: subir y avanzar el pie (m)
// skin: piel (opacidad) · tint: piel a silueta morada · bones: esqueleto (opacidad)
// insole: plantilla · pressure: avance del mapa · trail: estela
// tx,ty,tz: punto al que mira la cámara · orbit/pitch/dist: cámara alrededor de ese punto
// shiftX/centerY: posición del pie en pantalla en horizontal (fracciones)
// mShiftX/mCenterY/mDistK: lo mismo en pantallas verticales (móvil), y factor de distancia
const BASE = {
  yaw: 0, heelUp: 0, lift: 0, walk: 0, skin: 1, tint: 0, bones: 0, insole: 0, pressure: 0, trail: 0,
  tx: 0, ty: 0.095, tz: 0, orbit: 1.2, pitch: 0.2, dist: 0.8, shiftX: 0, centerY: 0.5,
  mShiftX: 0, mCenterY: 0.33, mDistK: 1,
};
const key = (id, frac, s) => ({ id, frac, s: { ...BASE, ...s } });

const HERO = { orbit: 1.57, pitch: 0.12, dist: 0.6, ty: 0.06, shiftX: 0.24, centerY: 0.56, mShiftX: 0.16, mCenterY: 0.47, mDistK: 1.0 };   // móvil: mismo tamaño que con dist 0.46 × 1.3
// orbit 0: la cámara mira desde el lado del talón, así el talón queda abajo y los dedos arriba
const TOP = { skin: 0, bones: 1, insole: 1, orbit: 0, pitch: 1.45, dist: 0.52, ty: 0, tz: 0, shiftX: 0.2, centerY: 0.5, mShiftX: 0, mCenterY: 0.27, mDistK: 1.3 };

export const KEYS = [
  // portada: el pie entra por la derecha (talón cortado por el borde) y, al bajar, avanza y sale por la izquierda
  key('inicio', 0.0, { ...HERO, walk: -0.035 }),
  key('inicio', 0.75, { ...HERO, walk: 0.32, heelUp: 0.18 }),
  // el cambio de piel a esqueleto ocurre mientras lo tapan las secciones de lectura (servicios)
  key('servicios', 0.5, { ...TOP, lift: 0.16 }),
  // pisada: desde arriba; el esqueleto baja hasta la plantilla y el mapa se enciende
  key('pisada', 0.06, { ...TOP, lift: 0.16 }),
  key('pisada', 0.3, { ...TOP, pressure: 0.05 }),
  key('pisada', 0.8, { ...TOP, pressure: 1 }),
  key('pisada', 1.0, { ...TOP, pressure: 1, bones: 0, insole: 0, lift: 0.1 }),
];

// Encuadre fijo de cada momento: póster de respaldo y modo de movimiento reducido
export const STILLS = { inicio: 0, pisada: 5 };
// Huella sola (mapa completo sin esqueleto) para el cierre de contacto
export const FOOTPRINT = { ...BASE, ...TOP, bones: 0, pressure: 1, dist: 0.55, shiftX: 0, centerY: 0.5 };

export const FIELDS = Object.keys(BASE);

/** Centra el pie de la portada (en vertical) en el hueco que deja la maqueta entre el nombre y el lema. */
export function setHeroCenter(mobileCenterY) {
  KEYS.forEach((k) => { if (k.id === 'inicio') k.s = { ...k.s, mCenterY: mobileCenterY }; });
}
const ease = (t) => t * t * (3 - 2 * t);

/** Posición de scroll (px) de cada fotograma clave según la maqueta actual. */
export function anchorKeys(viewportH, maxScroll) {
  return KEYS.map((k) => {
    const sec = document.getElementById(k.id);
    const top = sec.getBoundingClientRect().top + window.scrollY;
    return Math.min(maxScroll, Math.max(0, top + sec.offsetHeight * k.frac - viewportH * 0.5));
  });
}

export function stateAt(scroll, anchors) {
  if (scroll <= anchors[0]) return { ...KEYS[0].s };
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    if (scroll <= b) {
      const t = b > a ? ease((scroll - a) / (b - a)) : 1;
      const out = {};
      for (const f of FIELDS) out[f] = KEYS[i].s[f] + (KEYS[i + 1].s[f] - KEYS[i].s[f]) * t;
      return out;
    }
  }
  return { ...KEYS[KEYS.length - 1].s };
}

/** En vertical cada escena usa su propio encuadre (m*) y la cámara se aleja según la proporción. */
export function adaptToViewport(s, w, h) {
  const aspect = w / h;
  if (aspect >= 1) return s;
  const zoomOut = Math.min(1.75, Math.max(1, 0.82 / aspect));
  // pantallas bajas: en la pisada, el esqueleto más pequeño y más arriba para no quedar bajo la tarjeta
  const short = h < 720 && s.insole > 0.5;
  return { ...s, shiftX: s.mShiftX, centerY: short ? s.mCenterY - 0.06 : s.mCenterY, dist: s.dist * zoomOut * s.mDistK * (short ? 1.3 : 1) };
}
