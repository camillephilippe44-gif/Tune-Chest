/** Quels morceaux les autres musiciens voient. Règle commune à la publication et aux réglages. */

/**
 * Jamais un morceau privé ni un brouillon. Un morceau « à apprendre » se voit s'il est validé ou
 * s'il fait partie d'une suite visible : sinon la suite aurait des trous. Son statut n'est pas dit.
 */
export function listVisibleTunes({ tunes = [], sets = [] }) {
  const shownSets = sets.filter(({ priv, draft }) => !priv && !draft);
  const inSets = new Set(shownSets.flatMap(({ ids }) => ids.map(String)));
  const isNeeded = ({ id, learn, fin }) => !learn || fin || inSets.has(String(id));
  return tunes.filter((tune) => !tune.priv && !tune.draft && isNeeded(tune));
}

/** Texte qui change dès qu'un morceau ou une suite se montre, se cache, arrive ou part. */
export function describeVisibility(catalogue) {
  const { sets = [] } = catalogue;
  const tuneIds = listVisibleTunes(catalogue).map(({ id }) => id);
  const shownSets = sets.filter(({ priv, draft }) => !priv && !draft);
  return JSON.stringify([tuneIds, shownSets.map(({ name, ids }) => [name, ids])]);
}
