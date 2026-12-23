/** Aperçus des premières mesures, dessinés quand on approche d'eux en faisant défiler. */
import { updateCssVariables } from "../../../shared/dom.js";
import { getWrittenAbc } from "../../../shared/legacy-musicians.js";
import { getOpeningBars, renderPreview } from "../../../shared/legacy-tune.js";

const DRAW_DISTANCE = "300px";
const MIN_HEIGHT = 20;
const BORDER_HEIGHT = 4;

/** Morceau de chaque aperçu pas encore dessiné. */
const waiting = new WeakMap();
let observer = null;
let isHeightKnown = false;

export function registerPreview(element, tune) {
  waiting.set(element, tune);
}

export function drawPreviews(root) {
  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        drawPreview(target);
      }
    },
    { rootMargin: DRAW_DISTANCE },
  );
  for (const element of root.querySelectorAll(".musician-preview")) observer.observe(element);
}

function drawPreview(element) {
  try {
    renderPreview(element, getOpeningBars(getWrittenAbc(waiting.get(element))));
  } catch (error) {
    console.warn("Partition illisible", error);
  }
  element.classList.add("is-drawn");
  rememberHeight(element);
}

/** Le premier aperçu donne la hauteur des suivants : la liste ne saute pas en se dessinant. */
function rememberHeight({ offsetHeight }) {
  if (isHeightKnown || offsetHeight <= MIN_HEIGHT) return;
  isHeightKnown = true;
  const height = Math.max(MIN_HEIGHT, offsetHeight - BORDER_HEIGHT);
  updateCssVariables(document.documentElement, { "--musician-preview-height": `${height}px` });
}
