/** Catégorie (reel, jig, medley…), nom et longueur d'une suite, d'après ses morceaux. */
import { cleanSetName, findTune } from "../../bridges/common.js";

export const MEDLEY = "medley";
export const UNKNOWN = "?";

export const listTunes = (ids) => ids.map(findTune).filter(Boolean);

/** Rythme commun aux morceaux, ou « medley ». Les single reels vont avec les reels. */
export function guessCategory(ids) {
  const rhythms = [...new Set(listTunes(ids).map(({ rhythm }) => rhythm))].filter(Boolean);
  if (rhythms.length === 1) return rhythms[0];
  const areReels = rhythms.length === 2 && rhythms.every((name) => /^(single )?reel$/.test(name));
  return areReels ? "reel" : MEDLEY;
}

export const getCategory = (set) => guessCategory(set.ids);

export function getCategoryLabel(category) {
  if (category === MEDLEY) return "Medley";
  return category === UNKNOWN ? "Rythme non précisé" : category;
}

export const joinTitles = (ids) =>
  listTunes(ids)
    .map(({ title }) => cleanSetName(title))
    .filter(Boolean)
    .join(" / ");

export const countBars = (ids) => ids.reduce((sum, id) => sum + (findTune(id)?.bars || 0), 0);

/** Les morceaux de plusieurs suites, chacun une seule fois. */
export const listDistinctTunes = (sets) =>
  listTunes([...new Set(sets.flatMap(({ ids }) => ids.map(String)))]);

/** Range les morceaux de la suite dans ses répertoires (Session, Bal…). */
export function shareContexts(set) {
  if (!set.ctx?.length) return;
  for (const tune of listTunes(set.ids || [])) {
    tune.ctx = [...new Set([...(tune.ctx || []), ...set.ctx])];
  }
}
