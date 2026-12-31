/** Encre provisoire, par-dessus la page : les traits en cours, avant qu'ils ne soient lus. */
import { createTracePath, redrawTrace } from "./pen.js";

const SVG = "http://www.w3.org/2000/svg";
const WIDTH = 3;

/** `place` : là où poser l'encre ; sans elle, toute la fenêtre. */
export function createInkTrace(place = document.body) {
  const layer = document.createElementNS(SVG, "svg");
  layer.setAttribute("class", "written-ink");
  place.append(layer);
  return {
    /** Rend la fonction qui redessine ce trait. */
    addStroke(points) {
      const path = createTracePath({ p: points, w: WIDTH });
      layer.append(path);
      return () => redrawTrace(path, { p: points, w: WIDTH });
    },
    markUnclear: () => layer.classList.add("is-unclear"),
    remove: () => layer.remove(),
  };
}
