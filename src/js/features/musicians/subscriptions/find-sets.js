/** Suites d'un catalogue reçu : leurs morceaux, et la recherche. Logique pure. */

const compareNames = (a, b) =>
  String(a.set.name).localeCompare(String(b.set.name), "fr", { numeric: true });

/** Rend `[{ set, tunes }]` par ordre alphabétique ; un morceau absent du catalogue reste vide. */
export function linkTunes({ sets = [], tunes = [] }) {
  const tunesById = new Map(tunes.map((tune) => [String(tune.id), tune]));
  return sets
    .map((set) => ({ set, tunes: set.ids.map((id) => tunesById.get(String(id))) }))
    .sort(compareNames);
}

/** Suites dont le nom, ou le titre d'un morceau, contient le texte cherché. */
export function findSets(entries, search, normalize) {
  const query = normalize(search);
  if (!query) return entries;
  return entries.filter(({ set, tunes }) =>
    [set.name, ...tunes.map((tune) => tune?.title)].some((title) =>
      normalize(title || "").includes(query),
    ),
  );
}
