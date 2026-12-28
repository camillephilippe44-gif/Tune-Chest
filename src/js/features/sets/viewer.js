/** Suite en plein écran, « pour jouer » : débuts des partitions, ou grilles d'accords. */
import { setTextOrRemove } from "../../shared/dom.js";
import { cleanSetName, getSets, stopPlayback } from "../../bridges/common.js";
import {
  applyScoreView,
  createMelodyButton,
  getDefaultScoreView,
  stopFollowing,
} from "../../bridges/sets.js";
import { getCountInButton } from "../../bridges/tune.js";
import { listTunes } from "./category.js";
import { openSetTraining } from "./playback.js";
import { render } from "./templates.js";
import { showGrids } from "./viewer-grids.js";
import { showScores } from "./viewer-scores.js";
import { keepScreenOn } from "./wake-lock.js";
import { enablePinchZoom } from "../../shared/pinch-zoom.js";

const REDRAW_DELAY = 250;
const VIEWS = {
  scores: { label: "👁 Aperçu", show: showScores },
  grids: { label: "🎸 Grilles", show: showGrids },
};

/** `view` : `scores` ou `grids`. */
export function openViewer(index, view = "scores") {
  const set = getSets()[index];
  if (set) showViewer({ set, tunes: listTunes(set.ids) }, view);
}

/** `tunes` : les morceaux de la suite, à moi ou à un autre musicien. */
export function showViewer({ set, tunes }, view = "scores") {
  stopPlayback();
  document.getElementById("svmod")?.remove();
  const releaseScreen = keepScreenOn();
  const { dialog, ...refs } = render("viewer").refs;
  const { label, show } = VIEWS[view];
  refs.kind.textContent = label;
  setTextOrRemove(refs.number, set.num ? `n° ${set.num}` : "");
  refs.name.textContent = cleanSetName(set.name);
  dialog.dataset.abcv = getDefaultScoreView();
  document.body.append(dialog);
  enablePinchZoom(refs.body);

  const stopRedrawing = redrawOnResize(() => redraw());
  const close = () => {
    stopRedrawing();
    stopFollowing();
    stopPlayback();
    releaseScreen();
    dialog.remove();
  };
  refs.close.addEventListener("click", close);
  if (view === "grids") {
    refs.playOpenings.replaceWith(createMelodyButton(), getCountInButton());
    refs.scoreView.remove();
    refs.practice.remove();
  } else {
    refs.play.remove();
    refs.practice.addEventListener("click", () => {
      close();
      openSetTraining(set, tunes);
    });
    fillScoreView(refs.scoreView, dialog);
  }
  const redraw = show({ set, tunes, body: refs.body, refs, close });
}

function redrawOnResize(redraw) {
  let timer = null;
  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(redraw, REDRAW_DELAY);
  };
  window.addEventListener("resize", wait);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("resize", wait);
  };
}

/** Bouton « ABC » : montre le texte des partitions, ou de nouveau les partitions. */
function fillScoreView(button, dialog) {
  const showState = () => {
    const isText = dialog.dataset.abcv === "abc";
    // U+FE0E : note de musique en noir et blanc, pas en emoji.
    button.textContent = isText ? "♫\uFE0E" : "ABC";
    button.title = isText ? "Afficher les partitions" : "Afficher en texte ABC";
  };
  showState();
  button.addEventListener("click", () => {
    dialog.dataset.abcv = dialog.dataset.abcv === "abc" ? "sc" : "abc";
    showState();
    applyScoreView(dialog);
  });
}
