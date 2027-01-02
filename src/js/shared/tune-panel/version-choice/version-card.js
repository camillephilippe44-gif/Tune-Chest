/** Carte d'une version : d'où elle vient, ses premières mesures, ▶ et « Choisir ». */
import { countPartsAndBars, playTunes, stopPlayback } from "../../../bridges/common.js";
import {
  getOpeningBars,
  renderPlayableScore,
  renderPreview,
  togglePlayback,
} from "../../../bridges/tune.js";
import { getKeyLabel } from "../../music/tune-keys.js";
import { removeWrittenChords } from "../../music/written-chords.js";

/** Une partition se dessine quand elle arrive à l'écran : il peut y en avoir beaucoup. */
const drawings = new WeakMap();
let observer = null;

function drawWhenVisible(score, draw) {
  observer ??= new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      drawings.get(target)();
    }
  });
  drawings.set(score, draw);
  observer.observe(score);
}

/** Rend `{ card, update }` ; `update(origins)` : la même partition est aussi trouvée ailleurs. */
export function createVersionCard(render, { tune }, { isCurrent, currentLabel, onChoose }) {
  const { card, origins, details, play, score, current, choose } = render("version-card").refs;
  const melody = removeWrittenChords(tune.abc);
  let isOpen = false;
  const draw = () => {
    score.replaceChildren();
    try {
      if (isOpen) renderPlayableScore(score, tune.abc);
      else renderPreview(score, getOpeningBars(melody));
    } catch (error) {
      console.warn("Partition illisible", error);
      score.textContent = "Impossible d’afficher la partition.";
    }
  };
  const toggle = () => {
    isOpen = !isOpen;
    score.ariaExpanded = String(isOpen);
    draw();
  };

  details.textContent = describe(tune);
  if (currentLabel) current.textContent = currentLabel;
  play.addEventListener("click", () => togglePlayback(play, "■", () => playTunes([melody])));
  score.addEventListener("click", toggle);
  score.addEventListener("keydown", ({ key }) => key === "Enter" && toggle());
  (isCurrent ? choose : current).remove();
  choose.addEventListener("click", () => {
    stopPlayback();
    onChoose();
  });
  drawWhenVisible(score, draw);
  return {
    card,
    update: (names) => (origins.textContent = names.map(({ name }) => name).join(", ")),
  };
}

/** « reel · G maj · 32 mes. · 2 parties » ; la durée se lit sur la partition si elle manque. */
function describe(tune) {
  const { bars, parts } = tune.bars ? tune : countPartsAndBars(tune.abc);
  return [
    tune.rhythm !== "?" && tune.rhythm,
    getKeyLabel(tune),
    bars && `${bars} mes.`,
    parts && `${parts} partie${parts > 1 ? "s" : ""}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
