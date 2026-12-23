/** Calculs de la carte : passage des coordonnées aux pixels, carreaux à afficher. Logique pure. */

/** Côté d'un carreau d'OpenStreetMap, en pixels. */
export const TILE_SIZE = 256;

/** Position en pixels sur la carte du monde, à ce niveau de zoom. */
export function project({ lat, lon }, zoom) {
  const worldSize = TILE_SIZE * 2 ** zoom;
  const sine = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lon + 180) / 360) * worldSize,
    y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * worldSize,
  };
}

/** Carreaux qui couvrent la vue ; `origin` : coin en haut à gauche, en pixels du monde. */
export function listTiles(origin, { width, height }, zoom) {
  const count = 2 ** zoom;
  const tiles = [];
  const firstRow = Math.max(0, Math.floor(origin.y / TILE_SIZE));
  const lastRow = Math.min(count - 1, Math.floor((origin.y + height) / TILE_SIZE));
  for (let column = Math.floor(origin.x / TILE_SIZE); ; column += 1) {
    const x = column * TILE_SIZE - origin.x;
    if (x > width) return tiles;
    // La carte fait le tour du monde : le carreau d'après le dernier est le premier.
    const wrapped = ((column % count) + count) % count;
    for (let row = firstRow; row <= lastRow; row += 1) {
      const path = `${zoom}/${wrapped}/${row}`;
      tiles.push({ id: `${column}:${path}`, path, x, y: row * TILE_SIZE - origin.y });
    }
  }
}

/** Nouveau centre quand on zoome en gardant fixe le point touché (compté depuis le centre). */
export function zoomAround(center, point, factor) {
  return {
    x: (center.x + point.x) * factor - point.x,
    y: (center.y + point.y) * factor - point.y,
  };
}
