/** Aperçus des premières mesures, dessinés seulement quand on approche d'eux en faisant défiler. */
import { findTune } from "../../shared/legacy.js";
import { getOpeningAbc, renderPreview } from "../../shared/legacy-tune.js";

const DRAW_DISTANCE = "500px";

/** Les aperçus sont les éléments marqués `data-p4="identifiant du morceau"`. */
export function drawPreviews(root) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        drawPreview(target);
      }
    },
    { rootMargin: DRAW_DISTANCE },
  );
  for (const element of root.querySelectorAll("[data-p4]:not([data-done])")) {
    observer.observe(element);
  }
}

function drawPreview(element) {
  element.dataset.done = 1;
  const tune = findTune(element.dataset.p4);
  if (!tune?.abc) {
    element.remove();
    return;
  }
  try {
    renderPreview(element, getOpeningAbc(tune));
  } catch (error) {
    console.warn("Partition illisible", error);
  }
  requestAnimationFrame(() => element.classList.add("is-drawn"));
}
