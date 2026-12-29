/** Sous chaque morceau d'un set : ses premières mesures et ▶, ou de quoi lui trouver une partition. */
import { playTunes } from "../../../bridges/common.js";
import { getOpeningBars, renderPreview, togglePlayback } from "../../../bridges/setlists.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { render } from "../templates.js";
import { replaceTune } from "./tune-options.js";

const STOP = "■";
/** Premières mesures à dessiner une fois à l'écran : une partition prend la largeur de sa place. */
const waiting = new Map();

/** Rend `{ element, score }` ; sans partition, `score` est absent. */
export function createTuneOpening(page, entry) {
  const abc = entry.tune?.abc;
  if (!abc) return { element: createSearchButton(page, entry) };
  const { opening, play, score } = render("tune-opening").refs;
  const melody = removeWrittenChords(abc);
  play.addEventListener("click", () => togglePlayback(play, STOP, () => playTunes([melody])));
  waiting.set(score, getOpeningBars(melody));
  requestAnimationFrame(drawOpenings);
  return { element: opening, score };
}

function createSearchButton(page, entry) {
  const { search } = render("tune-without-score").refs;
  search.addEventListener("click", () => replaceTune(page, entry));
  return search;
}

/** À appeler avant de remettre la page à sa place : les partitions changent sa hauteur. */
export function drawOpenings() {
  for (const [score, abc] of waiting) {
    waiting.delete(score);
    if (!score.isConnected) continue;
    try {
      renderPreview(score, abc);
    } catch (error) {
      console.warn("Partition illisible", error);
      score.remove();
    }
  }
}
