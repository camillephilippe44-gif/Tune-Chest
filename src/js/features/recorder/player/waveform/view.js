/** Partie visible de la forme d'onde, et passage des secondes aux pixels. */
import { zoom } from "../state.js";

const MAX_ZOOM = 64;
/** La vue avance quand la lecture atteint ce bord, et la replace au milieu. */
const FOLLOW_EDGE = 0.92;

const clamp = (value, lowest, highest) => Math.max(lowest, Math.min(highest, value));

/** Rend `{ start, length }` en secondes. `isFollowing` : la vue suit la lecture. */
export function getView({ duration, time, isFollowing }) {
  const length = duration / zoom.factor;
  const limit = (start) => clamp(start, 0, duration - length);
  zoom.start = limit(zoom.start);
  const isOutside = time < zoom.start || time > zoom.start + length * FOLLOW_EDGE;
  if (zoom.factor > 1 && isFollowing && isOutside) zoom.start = limit(time - length / 2);
  return { start: zoom.start, length };
}

export function changeZoom(ratio, { duration, time }) {
  zoom.factor = clamp(Math.round(zoom.factor * ratio), 1, MAX_ZOOM);
  const length = duration / zoom.factor;
  zoom.start = clamp(time - length / 2, 0, duration - length);
}

export const toX = (time, { start, length }, width) => ((time - start) / length) * width;
export const toTime = (x, { start, length }, width) => start + clamp(x / width, 0, 1) * length;
