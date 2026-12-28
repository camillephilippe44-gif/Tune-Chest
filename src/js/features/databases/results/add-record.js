/** Ajoute une fiche trouvée à Mes morceaux ou à À apprendre. */
import { addOrComplete, describeAddition } from "../../../shared/catalog-tunes.js";
import { copyData } from "../../../shared/lists.js";
import { fingerprintAbc } from "../../../bridges/search.js";
import { parseTune } from "../../../bridges/tune.js";
import {
  displayTitle,
  notify,
  refreshNavigation,
  saveData,
  toast,
} from "../../../bridges/common.js";

const UNKNOWN = "?";

/**
 * `destination` : `{ isToLearn, isDraft }`.
 * Rend le morceau rangé dans le catalogue, ou `null` si la partition est illisible.
 */
export function addRecord(record, destination = {}) {
  const tune = readRecord(record);
  if (!tune) return null;
  const stored = addOrComplete(tune, destination);
  if (tune.grid) stored.grid ||= tune.grid;
  saveData();
  refreshNavigation();
  const details = [tune.title, tune.rhythm, tune.key].filter((text) => text && text !== UNKNOWN);
  toast(describeAddition(destination), details.join(" · "));
  return stored;
}

/** Morceau décrit par une fiche, rangé nulle part ; `null` si la partition est illisible. */
export function readRecord(record) {
  const tune = parseTune(record.abc);
  if (!tune) {
    notify("ABC invalide.");
    return null;
  }
  tune.src = record.prof ? "" : record.src;
  if (record.cw) addOrigin(tune, record);
  Object.assign(tune, record.ex);
  if (record.tid) tune.tsid = record.tid;
  return tune;
}

/** Morceau d'un autre musicien : son nom, sa version et ses grilles. */
function addOrigin(tune, { cw: musician, title, grid, galt: otherGrids }) {
  Object.assign(tune, { src: "", from: musician, fa: fingerprintAbc(tune.abc) });
  if (title) tune.title = displayTitle(title);
  if (!Array.isArray(grid?.m)) return;
  tune.grid = copyData(grid);
  if (otherGrids?.length) tune.galt = copyData(otherGrids.filter(({ m }) => Array.isArray(m)));
}
