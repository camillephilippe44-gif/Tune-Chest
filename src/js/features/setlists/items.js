/** Éléments d'une setlist : ordre et ajouts. Calcul pur, testé par tests/unit/setlists.test.mjs. */

/** Nature d'un élément, telle qu'elle est enregistrée. */
export const SET = "s";
export const TUNE = "m";
export const SONG = "c";
export const NOTE = "t";
/** Set du répertoire d'un groupe. */
export const BAND_SET = "z";

/** Déplace un élément à la position `to`. */
export function moveItem(items, from, to) {
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
}

/** Copie indépendante, qui n'est plus partagée. */
export function duplicateSetlist(setlist, id) {
  const { sh: _sharing, shb: _sharedBase, ...content } = JSON.parse(JSON.stringify(setlist));
  return { ...content, id, name: `${setlist.name} (copie)` };
}

/** « Prénom / pense-bête », affiché sous le titre. */
export const describePresenter = ({ speaker, txt }) => [speaker, txt].filter(Boolean).join(" / ");
