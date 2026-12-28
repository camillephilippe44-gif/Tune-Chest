/**
 * Grilles libres d'un set du groupe, ou d'un morceau de ce set : une par musicien. Calcul pur, testé.
 *
 * Champ g : la grille du groupe, celle d'avant, que tous peuvent modifier. Champ gs : les grilles
 * des musiciens, chacune avec id (son compte), by (son pseudo) et g (la feuille) ; chacun ne modifie
 * que la sienne.
 */
import { copyData } from "./lists.js";

/** « Propriétaire » de la grille du groupe. */
export const GROUP = "g";

export const isSheetFilled = (sheet) => Boolean(sheet?.e?.length);

/** Grilles écrites, dans le même ordre chez tous : `[{ owner, by, sheet }]`, celle du groupe d'abord. */
export function listSheets({ g: common, gs: entries = [] }) {
  const owned = [...entries]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map(({ id, by, g }) => ({ owner: id, by: by || "", sheet: g }));
  return [{ owner: GROUP, by: "", sheet: common }, ...owned].filter(({ sheet }) =>
    isSheetFilled(sheet),
  );
}

/** Grille à montrer : celle choisie, sinon la mienne, celle du groupe, puis la première. */
export function pickSheet(holder, { wanted, me }) {
  const sheets = listSheets(holder);
  const find = (searched) => sheets.find(({ owner }) => owner === searched);
  return find(wanted) || find(me) || sheets[0] || null;
}

export const canWriteSheet = (owner, me) => owner === GROUP || owner === me;

/** Endroit où est rangée la feuille d'un musicien, dans son champ `g` ; `null` si elle n'existe pas. */
export const findSheetHolder = (holder, owner) =>
  owner === GROUP ? holder : holder.gs?.find(({ id }) => id === owner) || null;

/** Donne à un musicien une feuille vierge, ou la copie d'une autre ; remplace la sienne. */
export function startSheet(holder, { owner, by }, source) {
  const sheet = source ? copyData(source) : { e: [] };
  const known = findSheetHolder(holder, owner);
  if (known) known.g = sheet;
  else holder.gs = [...(holder.gs || []), { id: owner, by, g: sheet }];
}

/** Une feuille vide n'est pas gardée. */
export function dropSheet(holder, owner) {
  if (owner === GROUP) delete holder.g;
  else holder.gs = (holder.gs || []).filter(({ id }) => id !== owner);
  if (holder.gs && !holder.gs.length) delete holder.gs;
}
