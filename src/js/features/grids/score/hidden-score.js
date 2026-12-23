/** Dessine une partition hors de l'écran, le temps de la lire. */
import { renderPlayableScore } from "../../../shared/legacy-tune.js";

/** Rend le résultat de `read(visual)`, ou `null` si la partition est illisible. */
export function readScore(abc, read) {
  const holder = document.createElement("div");
  holder.className = "hidden-score";
  document.body.append(holder);
  try {
    return read(renderPlayableScore(holder, abc));
  } catch (error) {
    console.warn("Partition illisible", error);
    return null;
  } finally {
    holder.remove();
  }
}
