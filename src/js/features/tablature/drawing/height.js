/** Hauteur d'un dessin d'abcjs. */
import { updateCssVariables } from "../../../shared/dom.js";

/** Change la hauteur du dessin, sans changer sa largeur. `bottom` : dernier point à montrer. */
export function setHeight(drawing, bottom) {
  const view = drawing.viewBox?.baseVal;
  const written = drawing.getAttribute("height");
  if (!view?.height) {
    if (Number(written)) drawing.setAttribute("height", bottom);
    return;
  }
  const height = bottom - view.y;
  const ratio = height / view.height;
  if (written && !written.includes("%")) {
    drawing.setAttribute("height", Number.parseFloat(written) * ratio);
  }
  drawing.setAttribute("viewBox", [view.x, view.y, view.width, height].join(" "));
  // Dessin adapté à la largeur : abcjs réserve sa hauteur en pourcentage dans l'élément autour.
  const holder = drawing.parentElement;
  if (/padding-bottom:\s*[\d.]+%/.test(holder?.getAttribute("style")) && view.width) {
    updateCssVariables(holder, { "padding-bottom": `${(height / view.width) * 100}%` });
  }
}
