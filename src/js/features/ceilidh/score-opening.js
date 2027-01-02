/** Premières mesures d'un morceau, et toute la partition en les touchant. */
import {
  getOpeningAbc,
  getPlayableAbc,
  renderPlayableScore,
  renderPreview,
} from "../../bridges/tune.js";
import { arrangeBars } from "../../shared/abc/bars-per-line.js";

const DRAW_DISTANCE = "600px";
const DRAWN = "is-drawn";
/** Quatre mesures par ligne : lisibles aussi sur un téléphone. */
const WHOLE = { barsPerLine: 4, staffwidth: 620 };
/** Titre, auteur… : déjà écrits au-dessus. */
const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;

/** Le morceau de chaque partition. */
const tunes = new WeakMap();

/** `holder` prend `is-whole` quand tout est montré ; `watch` : `createWatch`. */
export function mountOpening({ holder, toggle, score }, tune, watch) {
  tunes.set(score, tune);
  toggle.addEventListener("click", () => {
    const isWhole = holder.classList.toggle("is-whole");
    toggle.ariaExpanded = String(isWhole);
    draw(score, isWhole);
  });
  watch(score);
}

/** Dessine chaque partition quand on approche d'elle : un programme en a une centaine. */
export function createWatch(root = null) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!target.classList.contains(DRAWN)) draw(target, false);
      }
    },
    { root, rootMargin: DRAW_DISTANCE },
  );
  return (element) => observer.observe(element);
}

function draw(element, isWhole) {
  const tune = tunes.get(element);
  try {
    if (isWhole) drawWhole(element, getPlayableAbc(tune));
    else renderPreview(element, getOpeningAbc(tune));
  } catch (error) {
    console.warn("Partition illisible", error);
  }
  element.classList.add(DRAWN);
}

function drawWhole(element, abc) {
  const { barsPerLine, staffwidth } = WHOLE;
  renderPlayableScore(element, arrangeBars(abc, barsPerLine).replace(HEADINGS, ""), { staffwidth });
}
