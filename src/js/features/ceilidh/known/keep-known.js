/**
 * « ✓ Connu » range le morceau dans le répertoire de la personne, jouable en céilí : celui qui n'a
 * encore rien saisi commence ainsi le sien.
 */
import { findTune, getData, getTunes } from "../../../bridges/common.js";
import { declareDeletions, parseTune } from "../../../bridges/tune.js";
import { listAllTunes } from "../../../shared/ceilidh-tunes.js";
import { isSameTune } from "../model/repeats.js";

/** À enregistrer ensuite. Rend de quoi revenir en arrière, ou rien si tout y était déjà. */
export function keepKnown({ item }) {
  const tune = item.id == null ? null : findTune(item.id);
  // Un titre sans partition reste dans « Morceaux à écouter » : l'air n'est pas sûr.
  if (!tune?.abc) return null;
  const own = listAllTunes().find((other) => isSameTune(other, tune));
  return own ? markPlayable(own) : addCopy(tune);
}

function markPlayable(tune) {
  if (tune.kl) return null;
  tune.kl = true;
  return () => {
    tune.kl = false;
  };
}

function addCopy(tune) {
  // Relue pour avoir tous les champs d'un morceau : ce qui est partagé n'en a qu'une partie.
  const copy = { ...parseTune(tune.abc), ...JSON.parse(JSON.stringify(tune)) };
  // `w` : qui le joue, dans le répertoire d'un groupe.
  delete copy.w;
  Object.assign(copy, { id: String(Date.now() + Math.random()), kl: true });
  getTunes().push(copy);
  return () => {
    declareDeletions(1);
    getData().tunes = getTunes().filter(({ id }) => id !== copy.id);
  };
}
