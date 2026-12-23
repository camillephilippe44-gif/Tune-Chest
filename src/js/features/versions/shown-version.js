/** Version affichée de chaque morceau, jusqu'à la fermeture de l'appli. */

/** Identifiant du morceau → numéro : 0 pour la version préférée, puis celles de `alts`. */
const shown = new Map();

export const getShownIndex = (id) => shown.get(String(id)) || 0;
export const showVersion = (id, index) => shown.set(String(id), index);

export function getShownAbc(tune) {
  const index = getShownIndex(tune.id);
  const version = index ? tune.alts?.[index - 1] : null;
  return version ? version.abc : tune.abc;
}
