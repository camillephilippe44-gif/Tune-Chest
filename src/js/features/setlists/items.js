/** Éléments d'une setlist : ordre et ajouts. Calcul pur, testé par tests/unit/setlists.test.mjs. */

/** Nature d'un élément, telle qu'elle est enregistrée. */
export const SET = "s";
export const TUNE = "m";
export const SONG = "c";
export const NOTE = "t";
/** Set du répertoire d'un groupe. */
export const BAND_SET = "z";

/** Échange un élément avec son voisin (`step` : -1 monte, 1 descend). Rend `false` au bord. */
export function shiftItem(items, index, step) {
  const other = index + step;
  if (other < 0 || other >= items.length) return false;
  [items[index], items[other]] = [items[other], items[index]];
  return true;
}

/** Déplace un élément pour qu'il se retrouve juste avant celui qui est en position `before`. */
export function moveItem(items, from, before) {
  const [item] = items.splice(from, 1);
  items.splice(before > from ? before - 1 : before, 0, item);
}

/** Déplacer un élément à côté de lui-même ne changerait rien. */
export const canPlaceBefore = (moving, before) =>
  moving >= 0 && before !== moving && before !== moving + 1;

/** Copie indépendante, qui n'est plus partagée. */
export function duplicateSetlist(setlist, id) {
  const { sh: _sharing, shb: _sharedBase, ...content } = JSON.parse(JSON.stringify(setlist));
  return { ...content, id, name: `${setlist.name} (copie)` };
}

/** « Prénom / pense-bête », affiché sous le titre. */
export const describePresenter = ({ who, txt }) => [who, txt].filter(Boolean).join(" / ");
