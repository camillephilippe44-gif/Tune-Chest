/** Contenu du répertoire choisi d'une session : `{ tunes, sets }`. Logique pure. */

/** Ajoute le morceau si son titre n'y est pas ; rend l'identifiant de celui du répertoire. */
export function addTune(repertoire, tune, normalizeTitle) {
  const title = normalizeTitle(tune.title);
  const known = repertoire.tunes.find((other) => normalizeTitle(other.title) === title);
  if (known) return known.id;
  repertoire.tunes.push(tune);
  return tune.id;
}

/** Retire aussi les suites qui contiennent le morceau. */
export function removeTune(repertoire, id) {
  repertoire.tunes = repertoire.tunes.filter((tune) => tune.id !== id);
  repertoire.sets = repertoire.sets.filter(({ ids }) => !ids.includes(id));
}

/** Rend `[{ rhythm, tunes }]`, les titres par ordre alphabétique. */
export function groupByRhythm(tunes, { compareRhythms, normalizeTitle }) {
  const groups = new Map();
  for (const tune of tunes) {
    const rhythm = tune.rhythm || "?";
    if (!groups.has(rhythm)) groups.set(rhythm, []);
    groups.get(rhythm).push(tune);
  }
  const compareTitles = (a, b) => normalizeTitle(a.title).localeCompare(normalizeTitle(b.title));
  return [...groups.keys()]
    .sort(compareRhythms)
    .map((rhythm) => ({ rhythm, tunes: groups.get(rhythm).sort(compareTitles) }));
}
