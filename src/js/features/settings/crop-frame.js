/**
 * Position d'une image dans un cadre carré qu'elle remplit toujours : calculs seulement.
 * `x` et `y` : décalage de l'image par rapport au cadre, en pixels de l'écran (0 ou négatif).
 */
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class CropFrame {
  /** `width` et `height` : taille de l'image ; `size` : côté du cadre. */
  constructor(width, height, size) {
    Object.assign(this, { width, height, size, zoom: MIN_ZOOM });
    this.x = (size - width * this.scale) / 2;
    this.y = (size - height * this.scale) / 2;
  }

  /** Taille à l'écran d'un pixel de l'image. Sans zoom, le petit côté remplit le cadre. */
  get scale() {
    return (this.size / Math.min(this.width, this.height)) * this.zoom;
  }

  moveBy(dx, dy) {
    this.#moveTo(this.x + dx, this.y + dy);
  }

  /** Agrandit ou réduit autour du centre du cadre. */
  zoomTo(zoom) {
    const newZoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    const factor = newZoom / this.zoom;
    const center = this.size / 2;
    this.zoom = newZoom;
    this.#moveTo(center - (center - this.x) * factor, center - (center - this.y) * factor);
  }

  /** Ne laisse jamais de vide dans le cadre. */
  #moveTo(x, y) {
    this.x = clamp(x, this.size - this.width * this.scale, 0);
    this.y = clamp(y, this.size - this.height * this.scale, 0);
  }

  /** Partie de l'image visible dans le cadre, en pixels de l'image. */
  getVisibleSquare() {
    return { x: -this.x / this.scale, y: -this.y / this.scale, size: this.size / this.scale };
  }
}
