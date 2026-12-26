/** Une suite visible montre ses morceaux : les rendre publics avec elle. Aucun accès à l'écran. */

/**
 * Morceaux à montrer quand une suite est enregistrée. Si elle était déjà visible, seulement ceux
 * qu'on vient d'ajouter : un morceau rendu privé ensuite, exprès, le reste.
 */
export function listIdsToPublish(set, previous) {
  if (set.priv) return [];
  if (!previous || previous.priv) return set.ids;
  const known = new Set(previous.ids.map(String));
  return set.ids.filter((id) => !known.has(String(id)));
}

/** Rend le nombre de morceaux qui étaient privés. */
export function publishTunes(tunes) {
  const privates = [...new Set(tunes)].filter(({ priv }) => priv);
  for (const tune of privates) delete tune.priv;
  return privates.length;
}

export function describePublished(count) {
  if (!count) return "";
  return count > 1 ? `${count} morceaux privés rendus visibles` : "1 morceau privé rendu visible";
}
