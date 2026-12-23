/** Au démarrage : complète les morceaux enregistrés par d'anciennes versions de l'appli. */
import {
  countPartsAndBars,
  displayTitle,
  getTunes,
  readAbcSource,
  saveData,
} from "../../bridges/common.js";

export function tidyCatalogue() {
  const changes = getTunes().map(tidyTune);
  if (changes.some(Boolean)) saveData();
}

/** Rend `true` si le morceau a changé. */
function tidyTune(tune) {
  let hasChanged = false;
  const title = displayTitle(tune.title || "");
  if (title && title !== tune.title) {
    tune.title = title;
    hasChanged = true;
  }
  if (tune.abc && tune.bars === undefined) {
    Object.assign(tune, countPartsAndBars(tune.abc));
    hasChanged = true;
  }
  if (tune.src === undefined) {
    tune.src = readAbcSource(tune.abc || "");
    hasChanged = true;
  }
  return hasChanged;
}
