/** Une suite visible montre ses morceaux : les rendre publics avec elle. Aucun accès à l'écran. */

/**
 * Morceaux à montrer quand une suite est enregistrée. Si elle était déjà visible, seulement ceux
 * qu'on vient d'ajouter : un morceau rendu privé ensuite, exprès, le reste.
 */
export function listIdsToPublish(set, previous) {
  if (set.priv || set.draft) return [];
  if (!previous || previous.priv) return set.ids;
  const known = new Set(previous.ids.map(String));
  return set.ids.filter((id) => !known.has(String(id)));
}

/**
 * Textes à écrire l'un après l'autre : « Non visibles par les autres : », « Titre », « brouillon »…
 * Rien si tous les morceaux de la suite se voient.
 */
export function describeHidden(set, tunes) {
  if (set.priv || set.draft) return [];
  const hidden = [...new Set(tunes)].filter(({ priv, draft }) => priv || draft);
  if (!hidden.length) return [];
  const names = hidden.flatMap(({ title, draft }, index) => [
    index ? ", " : " ",
    title,
    " (",
    draft ? "brouillon" : "privé",
    ")",
  ]);
  return ["Non visibles par les autres :", ...names];
}

/** Pour le visiteur : morceaux de la suite que leur musicien garde cachés. */
export function describeMissing(count) {
  if (!count) return "";
  return count > 1 ? `${count} morceaux non partagés` : "1 morceau non partagé";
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
