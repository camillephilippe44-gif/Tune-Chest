/** Dessine une partition avec abcjs, puis la complète si une tablature est affichée. */
import { renderAbc } from "../../../shared/score-view/draw.js";
import { getTablatureOptions, isTablatureOnly, isWhistle } from "../choice.js";
import { drawFingerings } from "./fingerings.js";
import { linkTabNumbers } from "./tab-numbers.js";
import { hideStaves } from "./tablature-only.js";
import { moveToWrittenStrings } from "./written-strings.js";

/** `target` : élément, identifiant, ou « * » pour lire la partition sans la dessiner. */
export function drawScore(target, abc, options) {
  const element = typeof target === "string" ? document.getElementById(target) : target;
  if (element && isTablatureOnly() && !isMeasuring(element)) {
    return drawTablatureOnly(element, abc, options);
  }
  const tunes = renderAbc(target, abc, options);
  if (element && options?.tablature) {
    moveToWrittenStrings(tunes[0], abc);
    improve(element, linkTabNumbers);
  }
  if (element && isWhistle()) improve(element, drawFingerings);
  return tunes;
}

/** Zone cachée, dessinée seulement pour mesurer ou lire les notes. */
const isMeasuring = (element) => getComputedStyle(element).visibility === "hidden";

function drawTablatureOnly(element, abc, options) {
  const allOptions = { ...options, add_classes: true, ...getTablatureOptions() };
  const tunes = renderAbc(element, abc, allOptions);
  moveToWrittenStrings(tunes[0], abc);
  if (improve(element, hideStaves)) return tunes;
  // La zone n'est pas encore affichée : rien ne peut être mesuré. On attend qu'elle le soit.
  const observer = new ResizeObserver(() => {
    if (!element.isConnected || improve(element, hideStaves)) observer.disconnect();
  });
  observer.observe(element);
  return tunes;
}

/** Applique `change` à chaque dessin de la zone. Rend `false` si l'un ne peut pas être mesuré. */
function improve(element, change) {
  try {
    return [...element.querySelectorAll("svg")].map(change).every((result) => result !== false);
  } catch (error) {
    console.warn("Tablature : dessin laissé tel quel", error);
    return true;
  }
}
