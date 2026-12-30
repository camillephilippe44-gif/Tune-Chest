/**
 * Ce qu'un musicien note pour lui seul sur un set du groupe : `mySets[id du set] = { nt, gv }`, et
 * sur un de ses morceaux, sous « set/morceau » : `{ capo, gv }`.
 * `gv` : le musicien dont je regarde la grille. Un `capo` sur le set entier est un ancien réglage :
 * il vaut pour tous ses morceaux tant qu'on n'en change aucun.
 * Mes rappels avant un titre de la setlist : `mySets["item/" + uid] = { nt }` ; `hd` : je ne
 * l'ouvre pas dans le Live.
 * Les paroles choisies et mes notes sur une chanson : `mySets["song/" + id] = { ly, nt }`
 * (features/songs/lyrics-versions.js, features/band/song-page/).
 * Mes feuilles libres sur un titre : `pl` et `gl` ; celles d'une suite et d'un morceau sont sous
 * « suite/ » et « tune/ » (my-scores.js). `lv`, `lg`, `ls`, `hl`, `hp`
 * et `mySets.live` : anciens choix du Live, gardés sur l'appareil depuis la 6.46 (live-choices.js).
 * Mes vidéos en ligne : « video/ » (features/videos/online/collection.js).
 * Mes listes à cocher : `mySets.lists = { ls }` (features/band/checklists/sources.js).
 * C'est dans son catalogue : les autres membres ne le voient pas, ses autres appareils si.
 */
import { getCatalogue } from "./catalogue.js";

export const getMySet = (setId) => getCatalogue().mySets?.[setId] || {};
const getTuneId = (setId, itemId) => `${setId}/${itemId}`;
export const getMyCapo = (setId, itemId) =>
  Number(getMySet(getTuneId(setId, itemId)).capo ?? getMySet(setId).capo) || 0;

/** Un champ vide est retiré ; à enregistrer ensuite (`saveData`). */
export function changeMySet(setId, name, value) {
  const catalogue = getCatalogue();
  const mine = { ...getMySet(setId), [name]: value };
  if (!value) delete mine[name];
  const { [setId]: _previous, ...others } = catalogue.mySets || {};
  catalogue.mySets = Object.keys(mine).length ? { ...others, [setId]: mine } : others;
}

/** Capo d'un morceau ; `itemIds` : tous ceux du set, qui gardent chacun le leur. */
export function changeMyCapo(setId, itemIds, itemId, fret) {
  const capos = itemIds.map((id) => (id === itemId ? fret : getMyCapo(setId, id)));
  changeMySet(setId, "capo", 0);
  itemIds.forEach((id, index) => changeMySet(getTuneId(setId, id), "capo", capos[index]));
}

/** Mes rappels pour présenter un titre ; `uid` : celui de l'élément de la setlist. */
const getReminderId = (uid) => `item/${uid}`;
export const getMyReminder = (uid) => (uid && getMySet(getReminderId(uid)).nt) || "";
export const changeMyReminder = (uid, text) =>
  changeMySet(getReminderId(uid), "nt", text.trim() ? text : "");
