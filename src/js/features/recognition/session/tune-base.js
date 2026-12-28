/** Tous les morceaux, préparés pour la reconnaissance. Gardés tant que rien ne change. */
import { pause } from "../pause.js";
import { indexVersions, prepareVersion } from "./tune-index.js";

const PAUSE_EVERY = 1500;
/** Dans les autres tonalités, on compare seulement aux versions principales des morceaux connus. */
const MAIN_VERSIONS = 4;
const FEWEST_BOOKS_SCORE = 0.065;
const SMALL_BASE = 6000;
/** Petit avantage des morceaux que l'on trouve dans beaucoup de carnets. */
const POPULARITY_WEIGHT = 0.03;

let prepared = null;

/** `signature` : change quand un morceau est ajouté ou corrigé. */
export async function prepareBase(pool, signature, onProgress = () => {}) {
  if (prepared?.signature !== signature) {
    prepared = { signature, ...(await buildBase(pool, onProgress)) };
  }
  return prepared;
}

/** Base préparée sans être gardée : pour quelques morceaux seulement. */
export async function buildBase(pool, onProgress = () => {}) {
  const versions = [];
  for (const [index, tune] of pool.entries()) {
    versions.push(...prepareTune(tune));
    if ((index + 1) % PAUSE_EVERY !== 0) continue;
    onProgress((index + 1) / pool.length);
    await pause();
  }
  const popular = versions.filter(
    ({ rank, popularity }) =>
      rank < MAIN_VERSIONS && (popularity > FEWEST_BOOKS_SCORE || versions.length < SMALL_BASE),
  );
  return {
    tunes: new Map(pool.map((tune) => [tune.k, tune])),
    all: indexVersions(versions),
    popular: indexVersions(popular),
  };
}

function prepareTune(tune) {
  const popularity = Math.log10(1 + tune.books) * POPULARITY_WEIGHT;
  return [tune, ...tune.otherVersions]
    .map(({ abc, key }, rank) =>
      prepareVersion({ abc, key: key || tune.key }, { id: tune.k, rank, popularity }),
    )
    .filter(Boolean);
}
