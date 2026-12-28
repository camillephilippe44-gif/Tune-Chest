/** Qui présente : lecture des prénoms, et une couleur par musicien. Calcul pur, testé. */

/** Fonds sur lesquels le blanc se lit bien ; pas de rouge, gardé pour les erreurs. */
const PALETTE = [
  ...["#2f6fd1", "#1b7a43", "#7d4cc0", "#96600a"],
  ...["#0d7680", "#b23a84", "#5b6b7d", "#7a5a2f"],
];
const SEPARATOR = /\s*[,+&/]\s*/;

/** « Rémi, Tom » : deux personnes. */
export const splitPresenters = (text) => (text || "").trim().split(SEPARATOR).filter(Boolean);
export const joinPresenters = (names) => names.join(", ");

/**
 * Rend la fonction qui donne la couleur d'un nom. Les musiciens du groupe se suivent dans l'ordre
 * alphabétique, puis les autres prénoms écrits : chacun a la même couleur chez tous les membres.
 */
export function assignPresenterColors(musicians, items) {
  const sort = (names) => [...names].sort((a, b) => a.localeCompare(b, "fr"));
  const written = items.flatMap(({ who }) => splitPresenters(who));
  const names = [...new Set([...sort(musicians), ...sort(written)])];
  return (name) => PALETTE[Math.max(0, names.indexOf(name)) % PALETTE.length];
}
