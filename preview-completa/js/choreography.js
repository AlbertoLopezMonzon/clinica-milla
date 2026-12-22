// Coreografía del pie: solo en tres momentos (portada, pisada y contacto).
// Cada fotograma clave se ancla a una sección por su id y a una fracción de su altura,
// así que se puede reordenar o reescribir el contenido sin romper la cámara.

// yaw: giro del pie · heelUp: talón arriba · lift/walk: subir y avanzar el pie
// skin: opacidad de la piel · insole: plantilla · pressure: avance del mapa (talón→dedos) · trail: estela
// tx,ty,tz: punto al que mira la cámara · orbit/pitch/dist: cámara alrededor de ese punto
// shiftX: desplazamiento horizontal en pantalla (fracción del ancho) · centerY: centro vertical
const BASE = {
  yaw: 0, heelUp: 0, lift: 0, walk: 0, skin: 1, insole: 0, pressure: 0, trail: 0,
  tx: 0, ty: 0.095, tz: 0, orbit: 1.2, pitch: 0.2, dist: 0.8, shiftX: 0, centerY: 0.5,
};
const key = (id, frac, s) => ({ id, frac, s: { ...BASE, ...s } });

export const KEYS = [
  // portada: el pie en el aire, entre las dos capas del titular
  key('inicio', 0.0, { orbit: 1.15, ty: 0.11, shiftX: 0.16 }),
  key('inicio', 0.7, { orbit: 1.75, pitch: 0.1, lift: 0.02, ty: 0.11, shiftX: 0.16 }),
  // pisada (momento cumbre): apoya, se vuelve translúcido y el mapa se enciende del talón a los dedos
  key('pisada', 0.08, { lift: 0.07, insole: 1, orbit: 1.3, pitch: 0.6, dist: 0.8, ty: 0.05, shiftX: 0.2 }),
  key('pisada', 0.32, { insole: 1, skin: 0.45, pressure: 0.05, orbit: 1.05, pitch: 0.95, dist: 0.78, ty: 0.03, shiftX: 0.2 }),
  key('pisada', 0.78, { insole: 1, skin: 0.4, pressure: 1, orbit: 0.75, pitch: 1.1, dist: 0.74, ty: 0.02, shiftX: 0.2 }),
  // al terminar, el pie da el paso y sale por arriba: la página pasa a las secciones de lectura
  key('pisada', 1.0, { insole: 0, skin: 0.9, pressure: 1, lift: 0.32, heelUp: 0.3, orbit: 0.9, pitch: 0.6, dist: 0.8, ty: 0.06, shiftX: 0.2 }),
  // contacto: vuelve a pisar firme
  key('contacto', 0.0, { lift: 0.22, orbit: 1.3, pitch: 0.24, dist: 0.85, shiftX: 0.22 }),
  key('contacto', 0.45, { yaw: 0.45, orbit: 1.25, pitch: 0.24, dist: 0.85, shiftX: 0.26 }),
];

// Encuadre fijo de cada momento: póster de respaldo y modo de movimiento reducido
export const STILLS = { inicio: 0, pisada: 4, contacto: 7 };

export const FIELDS = Object.keys(BASE);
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

/** En vertical el pie va centrado en la mitad de arriba y la cámara se aleja. */
export function adaptToViewport(s, w, h) {
  const aspect = w / h;
  if (aspect >= 1) return s;
  const zoomOut = Math.min(1.75, Math.max(1, 0.82 / aspect));
  const pinned = s.insole > 0.5;
  return { ...s, shiftX: 0, centerY: pinned ? 0.29 : 0.33, dist: s.dist * zoomOut * (pinned ? 1.18 : 1) };
}
