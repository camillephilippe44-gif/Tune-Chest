/**
 * Grilles libres d'une suite du groupe, d'un morceau de cette suite ou d'une chanson du groupe : une
 * par musicien. Calcul pur, testé.
 *
 * Champ g (zg pour une chanson) : la première grille écrite. Champ gb : son auteur, avec id et by,
 * inconnu pour les anciennes, tant qu'il n'a pas dit que c'est la sienne. Champ gs : les grilles des
 * autres musiciens, chacune avec id (son compte), by (son pseudo) et g (la feuille). Chacun ne
 * modifie que la sienne.
 */
import { copyData } from "./lists.js";

/** « Propriétaire » de la première grille. */
export const GROUP = "g";
/** Champ de la première grille, pour une suite et pour une chanson. */
export const SET_FIELD = "g";
export const SONG_FIELD = "zg";

export const isSheetFilled = (sheet) => Boolean(sheet?.e?.length);

/**
 * Grilles écrites, dans le même ordre chez tous, la première d'abord : `[{ owner, author, by, sheet }]`.
 * `author` : compte de celui qui l'a écrite, ou rien si on ne le connaît pas.
 */
export function listSheets(holder, field = SET_FIELD) {
  const owned = [...(holder.gs || [])]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map(({ id, by, g }) => ({ owner: id, author: id, by: by || "", sheet: g }));
  const { id: author = "", by = "" } = holder.gb || {};
  const common = { owner: GROUP, author, by, sheet: holder[field] };
  return [common, ...owned].filter(({ sheet }) => isSheetFilled(sheet));
}

/** Grille à montrer : celle choisie, sinon la mienne, puis la première. */
export function pickSheet(holder, { wanted, me, field }) {
  const sheets = listSheets(holder, field);
  const find = (searched) => sheets.find(({ owner }) => owner === searched);
  return find(wanted) || find(me) || sheets[0] || null;
}

/** Je l'ai écrite : la changer ne demande l'avis de personne. */
export const isAuthor = (holder, owner, me) =>
  owner === me || (owner === GROUP && Boolean(me) && holder.gb?.id === me);

/** Endroit où est rangée une feuille : `{ holder, field }` ; `null` si elle n'existe pas. */
export function findSheetPlace(holder, owner, field = SET_FIELD) {
  if (owner === GROUP) return { holder, field };
  const entry = holder.gs?.find(({ id }) => id === owner);
  return entry ? { holder: entry, field: "g" } : null;
}

/** Ma grille, où qu'elle soit rangée. */
export const findMine = (holder, me, field) =>
  listSheets(holder, field).find(({ owner }) => isAuthor(holder, owner, me));

/**
 * Donne à un musicien une feuille vierge, ou la copie d'une autre ; remplace la sienne. Rend son
 * « propriétaire ».
 */
export function startSheet(holder, { owner, by }, source, field = SET_FIELD) {
  const sheet = source ? copyData(source) : { e: [] };
  const known = holder.gs?.find(({ id }) => id === owner);
  if (known) known.g = sheet;
  else if (isAuthor(holder, GROUP, owner) || owner === GROUP) {
    holder[field] = sheet;
    return GROUP;
  } else holder.gs = [...(holder.gs || []), { id: owner, by, g: sheet }];
  return owner;
}

/** Une ancienne grille dont on ne connaissait pas l'auteur. */
export function claimFirstSheet(holder, { id, by }) {
  holder.gb = { id, by };
}

/** Commence la première grille, en gardant le nom de celui qui l'écrit. */
export function startCommonSheet(holder, field, { id, by }) {
  holder[field] = { e: [] };
  if (id !== GROUP) holder.gb = { id, by };
}

/** Une feuille vide n'est pas gardée. */
export function dropSheet(holder, owner, field = SET_FIELD) {
  if (owner === GROUP) {
    delete holder[field];
    delete holder.gb;
  } else holder.gs = (holder.gs || []).filter(({ id }) => id !== owner);
  if (holder.gs && !holder.gs.length) delete holder.gs;
}
