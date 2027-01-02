/**
 * Musiciens d'un groupe qui n'existe que dans Céilí, dans son répertoire : `mus`, une liste de
 * `{ id, uid, ins, ro }`. `id` : pseudo, ou nom écrit ; `uid` : son compte ; `ins` : instruments ;
 * `ro` : mélodie ou accompagnement (js/shared/musician-parts.js). Calcul pur, testé.
 */
import { normalizeTitle } from "../../../core/tunes/titles.js";

const SEPARATORS = /\s*[,;&+/]\s*|\s+et\s+/;

const isSameName = (a, b) => Boolean(a && b) && normalizeTitle(a) === normalizeTitle(b);

/** « Camille, Rémi, Tom » : un groupe qui porte les noms de ses musiciens les donne au départ. */
function readNames(groupName) {
  const names = groupName.split(SEPARATORS).filter(Boolean);
  return names.length > 1 ? [...new Set(names)].map((name) => ({ id: name })) : [];
}

/** La liste enregistrée, ou celle que dit le nom du groupe. */
export const readMusicians = ({ name, holder }) => holder?.mus || readNames(name);

/**
 * Le musicien de la liste qui a ce compte : par son compte, son pseudo, ou son prénom s'il a été écrit
 * à la main.
 */
export const findAccount = (musicians, { userId, pseudo, firstName }) =>
  musicians.find(({ uid }) => uid === userId) ||
  musicians.find(({ id, uid }) => !uid && id === pseudo) ||
  musicians.find(({ id, uid }) => !uid && isSameName(id, firstName));

/**
 * La liste et les membres du partage réunis, sans doublon. `accounts` : `[{ userId, pseudo,
 * firstName, role, status }]`. Rend `[{ musician, account }]` ; l'un des deux peut manquer.
 */
export function joinAccounts(musicians, accounts) {
  const found = new Map(accounts.map((account) => [findAccount(musicians, account), account]));
  const unknown = accounts.filter((account) => !findAccount(musicians, account));
  return [
    ...musicians.map((musician) => ({ musician, account: found.get(musician) })),
    ...unknown.map((account) => ({ musician: undefined, account })),
  ];
}

/**
 * Enregistre les choix d'un musicien ; rend la nouvelle liste. Il est retrouvé par son nom : la synchro
 * a pu remplacer la liste entre-temps.
 */
export function writeMusician(musicians, { musician, account }, changes) {
  const name = musician?.id || account?.pseudo || changes.id;
  const known = musicians.find(({ id }) => id === name);
  const changed = { ...known, id: name, ...changes };
  if (account) changed.uid = account.userId;
  for (const key of Object.keys(changed)) if (!changed[key]) delete changed[key];
  return known ? musicians.map((one) => (one === known ? changed : one)) : [...musicians, changed];
}
