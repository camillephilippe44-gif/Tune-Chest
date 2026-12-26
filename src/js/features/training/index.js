/** « S'entraîner » : lire un morceau ou une suite, plusieurs fois, plus lentement, ou un passage. */
import { provide } from "../../bridges/registry.js";
import { displayTitle, notify } from "../../bridges/common.js";
import { getPlayableAbc } from "../../bridges/training.js";
import { openTrainingWindow } from "./window.js";

function openTune(tune) {
  const abc = getPlayableAbc(tune);
  openTrainingWindow(displayTitle(tune.title), [{ tune, abc, lastAbc: abc, speed: 100 }]);
}

function openPieces(title, pieces) {
  if (pieces.length) openTrainingWindow(title, pieces);
  else notify("Aucune partition à écouter.");
}

// Carte d'un morceau (js/bridges/tune.js) et suites (js/bridges/sets.js)
provide({ training: { openTune, openPieces } });
