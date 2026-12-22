// Coreografía: qué hace el pie en cada punto del scroll.
// Cada fotograma clave se ancla a una sección (índice, fracción de su altura) y el estado
// se interpola entre ellos con una curva suave. Así el 3D sigue al texto aunque cambie la maqueta.

// Estado completo. Unidades: metros y radianes.
//  yaw: giro del pie · heelUp: talón arriba (despegue) · lift/walk: subir y avanzar el pie
//  skin: opacidad de la piel · insole: plantilla · pressure: avance del mapa (talón→dedos) · trail: estela
//  tx,ty,tz: punto que mira la cámara · orbit/pitch/dist: posición de la cámara alrededor de ese punto
//  shiftX: desplazamiento horizontal del pie en pantalla (fracción del ancho) · centerY: centro vertical
const BASE = {
  yaw: 0, heelUp: 0, lift: 0, walk: 0, skin: 1, insole: 0, pressure: 0, trail: 0,
  tx: 0, ty: 0.095, tz: 0, orbit: 1.2, pitch: 0.2, dist: 0.8, shiftX: 0, centerY: 0.5,
};

const key = (section, frac, s) => ({ section, frac, s: { ...BASE, ...s } });

export const KEYS = [
  // 1 · hero: pie entero, de tres cuartos, entre las dos capas del titular
  key(0, 0.0, { orbit: 1.15 }),
  key(0, 0.55, { orbit: 1.5, pitch: 0.16 }),
  // 2 · quiropodia: la cámara se acerca al talón y la planta
  key(1, 0.35, { orbit: 2.55, pitch: 0.02, dist: 0.74, ty: 0.075, tz: -0.02, shiftX: 0.2 }),
  key(1, 0.8, { orbit: 2.9, pitch: 0.1, dist: 0.7, ty: 0.07, tz: -0.025, shiftX: 0.2 }),
  // 3 · pisada: el pie baja a la plantilla, se vuelve translúcido y se enciende el mapa
  key(2, 0.15, { lift: 0.06, insole: 1, orbit: 1.35, pitch: 0.6, dist: 0.8, ty: 0.05, shiftX: -0.2 }),
  key(2, 0.4, { lift: 0, insole: 1, skin: 0.3, pressure: 0.06, orbit: 1.05, pitch: 0.95, dist: 0.78, ty: 0.03, shiftX: -0.2 }),
  key(2, 0.85, { insole: 1, skin: 0.2, pressure: 1, orbit: 0.75, pitch: 1.1, dist: 0.74, ty: 0.02, shiftX: -0.2 }),
  // 4 · uñas y dedos: zoom al dedo gordo
  key(3, 0.35, { orbit: 0.45, pitch: 0.55, dist: 0.27, tx: 0.022, ty: 0.02, tz: 0.085, shiftX: 0.18 }),
  key(3, 0.8, { orbit: -0.05, pitch: 0.62, dist: 0.24, tx: 0.018, ty: 0.02, tz: 0.09, shiftX: 0.18 }),
  // 5 · cuidado preventivo: el pie despega y deja una estela de luz
  key(4, 0.25, { orbit: 1.57, pitch: 0.14, dist: 1.0, ty: 0.09, tz: 0.06, shiftX: -0.18 }),
  key(4, 0.85, { lift: 0.07, walk: 0.2, heelUp: 0.32, trail: 1, orbit: 1.62, pitch: 0.16, dist: 1.0, ty: 0.12, tz: 0.12, shiftX: -0.18 }),
  // 6 · cierre: el pie vuelve, tranquilo, junto al contacto
  key(5, 0.5, { yaw: 0.5, orbit: 1.25, pitch: 0.24, dist: 0.85, shiftX: 0.22 }),
];

export const FIELDS = Object.keys(BASE);

const ease = (t) => t * t * (3 - 2 * t);

/** Posición de scroll (px) de cada fotograma clave, según la maqueta actual. */
export function anchorKeys(sections, viewportH, maxScroll) {
  return KEYS.map((k) => {
    const sec = sections[k.section];
    const y = sec.offsetTop + sec.offsetHeight * k.frac - viewportH * 0.5;
    return Math.min(maxScroll, Math.max(0, y));
  });
}

/** Estado interpolado para una posición de scroll. */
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

/** Ajustes de maqueta: en vertical el pie va centrado y más arriba, y la cámara se aleja. */
export function adaptToViewport(s, w, h) {
  const aspect = w / h;
  if (aspect >= 1) return s;
  const zoomOut = Math.min(1.75, Math.max(1, 0.82 / aspect));
  return { ...s, shiftX: 0, centerY: 0.36, dist: s.dist * zoomOut };
}

/** Escena "actual" en coma flotante (0..5), para fondos e indicador. */
export function sceneFloat(scroll, sections, viewportH) {
  const mid = scroll + viewportH * 0.5;
  const centers = sections.map((s) => s.offsetTop + s.offsetHeight * 0.5);
  if (mid <= centers[0]) return 0;
  for (let i = 0; i < centers.length - 1; i++) {
    if (mid <= centers[i + 1]) return i + (mid - centers[i]) / (centers[i + 1] - centers[i]);
  }
  return centers.length - 1;
}
