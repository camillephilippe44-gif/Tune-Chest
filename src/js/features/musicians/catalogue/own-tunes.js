/** Comparaison d'un catalogue avec le mien, par titre. */
import { getSets, getSongs, getTunes, normalizeTitle } from "../../../bridges/common.js";
import { hasGrid } from "../../../bridges/tune.js";
import { listSetsToLearn } from "../../../shared/sets-to-learn.js";
import { describeTitles } from "./set-titles.js";

/** Mes morceaux par titre simplifié ; un morceau connu passe avant le même « à apprendre ». */
export function indexOwnTunes() {
  const index = new Map();
  for (const tune of getTunes()) {
    const title = normalizeTitle(tune.title);
    const known = index.get(title);
    if (!known || (known.learn && !tune.learn)) index.set(title, tune);
  }
  return index;
}

export const findOwnTune = (index, { title }) => index.get(normalizeTitle(title));
/** Mon morceau du même titre, sauf s'il est seulement « à apprendre ». */
export function findKnownTune(index, tune) {
  const own = findOwnTune(index, tune);
  return own && !own.learn ? own : undefined;
}

export const isTuneToLearn = (index, tune) => Boolean(findOwnTune(index, tune)?.learn);

/** Rend un test : cette suite de `tunes`, son catalogue, est-elle dans « À apprendre » ? */
export function createLearningTest(tunes) {
  const learning = new Set(listSetsToLearn().map(({ ids }) => describeTitles(ids, getTunes())));
  return ({ ids }) => learning.size > 0 && learning.has(describeTitles(ids, tunes));
}

/**
 * Dit ce que j'ai déjà, pour chaque onglet d'un catalogue : `{ tunes, sets, grids, songs }`.
 * Une suite est à moi si j'en ai une avec les mêmes morceaux ; une grille, si mon morceau en a une.
 */
export function createComparison(ownTunes, { tunes }) {
  const ownSets = new Set(getSets().map(({ ids }) => describeTitles(ids, getTunes())));
  const ownSongs = new Set(getSongs().map(({ title }) => normalizeTitle(title)));
  return {
    tunes: (tune) => Boolean(findKnownTune(ownTunes, tune)),
    sets: ({ ids }) => ownSets.has(describeTitles(ids, tunes)),
    grids: (tune) => {
      const knownTune = findKnownTune(ownTunes, tune);
      return Boolean(knownTune && hasGrid(knownTune));
    },
    songs: ({ title }) => ownSongs.has(normalizeTitle(title)),
  };
}
