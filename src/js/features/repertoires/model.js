/** Contenu des répertoires, sans affichage. */

/** Valeur du menu pour ce qui n'est rangé nulle part. */
export const NONE = "__none";

const isIn = (name) => (item) => (item.ctx || []).includes(name);

export const countContent = (name, { sets, tunes }) => ({
  sets: sets.filter(isIn(name)).length,
  tunes: tunes.filter(isIn(name)).length,
});

/** Suites du répertoire, avec leur place dans le catalogue : `{ set, index }`. */
export function findSets(name, sets) {
  const isWanted = name === NONE ? ({ ctx }) => !ctx?.length : isIn(name);
  return sets.map((set, index) => ({ set, index })).filter(({ set }) => isWanted(set));
}

/** Morceaux du répertoire, par titre, sans ceux encore à apprendre. */
export function findTunes(name, tunes) {
  if (name === NONE) return [];
  return tunes
    .filter((tune) => !tune.learn && isIn(name)(tune))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** Renomme un répertoire partout ; `newName` vide : le retire partout. */
export function replaceName(data, names, name, newName) {
  const replace = (list) =>
    list.map((other) => (other === name ? newName : other)).filter((other) => other);
  data.ctx = replace(names);
  for (const item of [...data.sets, ...data.tunes]) if (item.ctx) item.ctx = replace(item.ctx);
}
