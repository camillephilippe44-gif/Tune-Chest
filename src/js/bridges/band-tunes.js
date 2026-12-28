/** Un morceau du groupe, et le même dans Mes morceaux (js/shared/tune-panel/). */
import { app } from "./registry.js";
import { getBands, getTunes } from "./common.js";
import { isSameTune } from "./tune.js";

export { copyToOwnTunes } from "./band.js";
export { openTuneCard } from "./catalog.js";
export { openActionSheet } from "./songs.js";

const hasId = (id) => (tune) => String(tune.id) === String(id);
export const isOwnTune = (id) => Boolean(id) && getTunes().some(hasId(id));
/** Le même titre dans Mes morceaux, avec partition si possible. */
export function findOwnTune(tune) {
  const known = getTunes().filter((own) => isSameTune(own, tune));
  return known.find(({ abc }) => abc) || known[0];
}

export const findBandOfTune = (id) => getBands().find(({ rt = [] }) => rt.some(hasId(id)));
export const findBandTune = (id) => findBandOfTune(id)?.rt.find(hasId(id));

/** Ouvre l'éditeur sur la partition du groupe ; `onSave` reçoit l'ABC écrit. */
export const editBandScore = ({ id, title, abc }, onSave) =>
  app.openScoreEditor(null, { title, abc, dk: "tune", tid: id, onSave });
