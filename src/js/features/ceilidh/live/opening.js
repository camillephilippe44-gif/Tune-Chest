/** Un morceau dans le plein écran : ses premières mesures, et toute la partition en la touchant. */
import { displayTitle } from "../../../bridges/common.js";
import {
  getOpeningAbc,
  getPlayableAbc,
  renderPlayableScore,
  renderPreview,
} from "../../../bridges/tune.js";
import { arrangeBars } from "../../../shared/abc/bars-per-line.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { getItemTune } from "../model/items.js";
import { render } from "../templates.js";
import { describeTune } from "./titles.js";

const DRAW_DISTANCE = "600px";
const DRAWN = "is-drawn";
/** Quatre mesures par ligne : lisibles aussi sur un téléphone. */
const WHOLE = { barsPerLine: 4, staffwidth: 620 };
/** Titre, auteur… : déjà écrits au-dessus. */
const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;

/** `{ tune, button }` de chaque partition. */
const scores = new WeakMap();

/** `watch(element)` : `createWatch`. */
export function createOpening(described, watch) {
  const { item, tune } = described;
  const { refs } = render("full-screen-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(described);
  setTextOrRemove(refs.remark, item.n);
  const owned = getItemTune(item);
  if (owned) refs.missing.remove();
  if (!owned?.abc) {
    refs.toggle.remove();
    return refs.tune;
  }
  scores.set(refs.score, owned);
  refs.toggle.addEventListener("click", () => {
    const isWhole = refs.tune.classList.toggle("is-whole");
    refs.toggle.ariaExpanded = String(isWhole);
    draw(refs.score, isWhole);
  });
  watch(refs.score);
  return refs.tune;
}

/** Dessine chaque partition quand on approche d'elle : un programme en a une centaine. */
export function createWatch(root) {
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
  const tune = scores.get(element);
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
