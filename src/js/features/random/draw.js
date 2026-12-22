/**
 * Tirages au sort : logique pure, sans écran, testée par tests/unit/random.test.mjs.
 * `random` rend un nombre entre 0 et 1, comme Math.random : les tests en fournissent un prévisible.
 */

const FLUTE_KEYS = ["D maj", "D mix", "E min", "G maj", "A min", "A mix", "B min"];

/** Tonalités confortables par instrument ; un instrument absent accepte toutes celles du catalogue. */
const KEYS_BY_INSTRUMENT = {
  flute: FLUTE_KEYS,
  flute2: [...FLUTE_KEYS, "A maj", "F# min", "C maj"],
};

export function pickOne(items, random) {
  return items[Math.floor(random() * items.length)];
}

/** Écrit une tonalité de façon uniforme ; le mode dorien est regroupé avec le mineur. */
export function simplifyKey(key) {
  return String(key)
    .replace("♯", "#")
    .replace(/\s*dor\w*$/i, " min")
    .trim();
}

const hasKey = (tune) => tune.key && tune.key !== "?";

/** Tonalités que le dé peut donner pour cet instrument. */
export function listKeys(tunes, instrument) {
  const keys = KEYS_BY_INSTRUMENT[instrument];
  return keys ?? [...new Set(tunes.filter(hasKey).map((tune) => simplifyKey(tune.key)))];
}

/** Tire une tonalité, différente de la précédente quand c'est possible. */
export function pickKey(keys, previousKey, random) {
  const candidates = keys.length > 1 ? keys.filter((key) => key !== previousKey) : keys;
  return pickOne(candidates, random);
}

export function countTunesInKey(tunes, key) {
  return tunes.filter((tune) => hasKey(tune) && simplifyKey(tune.key) === key).length;
}

/** Morceaux qui correspondent aux choix de l'écran (rythme, mesures, niveau, morceaux connus). */
function filterTunes(tunes, { rhythm, bars, level, knownOnly }) {
  return tunes.filter(
    (tune) =>
      tune.abc &&
      tune.rhythm === rhythm &&
      (!knownOnly || !tune.learn) &&
      (!bars || String(tune.bars) === bars) &&
      (tune.lvl || 0) >= level,
  );
}

/** Garde les morceaux dont la tonalité n'est pas déjà prise ; s'il n'y en a aucun, les garde tous. */
function preferNewKeys(candidates, chosen) {
  const usedKeys = new Set(chosen.map((tune) => tune.key));
  const withNewKey = candidates.filter((tune) => !usedKeys.has(tune.key));
  return withNewKey.length ? withNewKey : candidates;
}

/** Tire une suite de `options.size` morceaux au plus, sans répéter un titre. */
export function drawSet(tunes, options, { normalizeTitle, random }) {
  let pool = filterTunes(tunes, options);
  const chosen = [];
  while (chosen.length < options.size && pool.length) {
    const candidates = options.differentKeys ? preferNewKeys(pool, chosen) : pool;
    const tune = pickOne(candidates, random);
    const title = normalizeTitle(tune.title);
    chosen.push(tune);
    pool = pool.filter((other) => other !== tune && normalizeTitle(other.title) !== title);
  }
  return chosen;
}

/** Tire un remplaçant pour le morceau n° `index` de la suite ; `undefined` s'il n'y en a pas. */
export function drawReplacement(tunes, currentSet, index, options, { normalizeTitle, random }) {
  const usedTitles = new Set(currentSet.filter(Boolean).map((tune) => normalizeTitle(tune.title)));
  const pool = filterTunes(tunes, options).filter(
    (tune) => !usedTitles.has(normalizeTitle(tune.title)),
  );
  if (!options.differentKeys) return pickOne(pool, random);
  const others = currentSet.filter((tune, position) => tune && position !== index);
  return pickOne(preferNewKeys(pool, others), random);
}

/** Tire le morceau mystère, différent du précédent quand c'est possible. */
export function pickMysteryTune(tunes, rhythm, previousTune, random) {
  const pool = tunes.filter(
    (tune) => tune.abc && !tune.learn && (!rhythm || tune.rhythm === rhythm),
  );
  const candidates = pool.length > 1 ? pool.filter((tune) => tune !== previousTune) : pool;
  return pickOne(candidates, random);
}
