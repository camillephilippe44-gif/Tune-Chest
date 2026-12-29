/** « ✏️ Modifier » : changer la version que joue le groupe, pour tout le monde. */
import { saveData, toast, translate } from "../../bridges/common.js";
import { editBandScore, findBandTune, openActionSheet } from "../../bridges/band-tunes.js";
import { parseTune, recomputeStats } from "../../bridges/tune.js";
import { readChangedFields } from "../music/abc-fields.js";
import { openVersionChoice } from "./version-choice/version-choice.js";
import { isSameVersion, keepOldVersion, restoreOldVersion, useVersionOf } from "./band-version.js";

const FOR_EVERYONE = "Pour tout le groupe";

/** `own` : le même morceau dans Mes morceaux, s'il y est. */
export function openBandVersionMenu({ tuneId, own, onChange }) {
  const tune = findBandTune(tuneId);
  const { abc, old } = tune;
  const actions = [];
  if (abc) {
    actions.push({
      label: "✏️ Modifier la partition du groupe",
      detail: FOR_EVERYONE,
      action: () =>
        editBandScore(tune, (corrected) => change((current) => edit(current, corrected))),
    });
  }
  if (own?.abc && !(abc && isSameVersion(tune, own))) {
    actions.push({
      label: "⬆ Mettre ma version dans le groupe",
      detail: "Celle de Mes morceaux remplace celle du groupe",
      action: () => change((current) => useVersionOf(current, own)),
    });
  }
  if (old) {
    actions.push({
      label: "↩︎ Reprendre la version d’avant",
      detail: FOR_EVERYONE,
      action: () => change(restoreOldVersion),
    });
  }
  openActionSheet(tune.title, actions);

  function change(apply) {
    changeBandTune({ tuneId, onChange }, apply);
  }
}

/** « 🔀 Changer la version » : toutes celles que l'on trouve, chez soi, chez les autres, en ligne. */
export const chooseBandVersion = ({ tuneId, onChange }) =>
  openVersionChoice(findBandTune(tuneId), (version) =>
    changeBandTune({ tuneId, onChange }, (tune) =>
      useVersionOf(tune, completeVersion(version, tune)),
    ),
  );

/** Une version rangée à côté d'une autre n'a pas toujours son rythme ni son nombre de mesures. */
function completeVersion(version, { rhythm: usualRhythm }) {
  const read = parseTune(version.abc) || {};
  const known = Object.fromEntries(Object.entries(version).filter(([, value]) => value));
  const { rhythm } = { ...read, ...known };
  return { ...read, ...known, rhythm: rhythm && rhythm !== "?" ? rhythm : usualRhythm };
}

/** Le morceau est relu à chaque fois : la synchro remplace les objets. */
function changeBandTune({ tuneId, onChange }, apply) {
  const current = findBandTune(tuneId);
  if (!current) return;
  apply(current);
  saveData();
  onChange();
  toast(translate("🎼 Partition du groupe changée"), current.title);
}

function edit(tune, corrected) {
  const former = tune.abc;
  keepOldVersion(tune);
  tune.abc = corrected;
  readChangedFields(tune, former);
  recomputeStats(tune);
}
