/** Calque des traits, posé sur une partition ou sur le bloc-notes. Sa largeur vaut 1000 unités. */
import { createTracePath } from "../../shared/ink/pen.js";

export const UNITS = 1000;
const SVG = "http://www.w3.org/2000/svg";
/** Ce que montre chaque calque, pour ne rien redessiner sans raison. */
const drawings = new WeakMap();
const LAYER = ":scope > svg.ink-layer";

export const findLayer = (surface) => surface.querySelector(LAYER);

/** Dessine les traits. `isKept` : garde le calque même vide, pour écrire dessus. */
export function drawTraces(surface, traces = [], isKept = false) {
  if (!traces.length && !isKept) {
    findLayer(surface)?.remove();
    return;
  }
  const layer = findLayer(surface) || createLayer(surface);
  const { clientWidth: width, clientHeight: height } = surface;
  const drawn = `${width}x${height}:${JSON.stringify(traces)}`;
  if (drawings.get(layer) === drawn) return;
  drawings.set(layer, drawn);
  layer.setAttribute(
    "viewBox",
    `0 0 ${UNITS} ${Math.round((UNITS * (height || 1)) / (width || 1))}`,
  );
  layer.replaceChildren(...traces.map(createTracePath));
}

function createLayer(surface) {
  const layer = document.createElementNS(SVG, "svg");
  layer.classList.add("ink-layer");
  layer.setAttribute("preserveAspectRatio", "xMinYMin meet");
  surface.classList.add("ink-surface");
  surface.append(layer);
  return layer;
}
