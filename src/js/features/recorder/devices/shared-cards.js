/**
 * Fiches des enregistrements, partagées par le compte entre les appareils d'une personne. Le son
 * n'y est pas : il passe directement d'un appareil à l'autre (transfer.js).
 *
 * Une fiche vaut `{ id, hs: appareils qui ont le son, sz: taille, u: dernier changement, … }`.
 */
import { getCollection, getData, saveData } from "../../../bridges/common.js";
import { copyData } from "../../../shared/lists.js";
import { deviceId } from "./identity.js";

/** Infos écrites par la personne : elles suivent d'un appareil à l'autre. */
const WRITTEN_FIELDS = ["name", "sp", "ctx", "where", "who", "note", "links"];
export const CARD_FIELDS = [...WRITTEN_FIELDS, "t", "dur", "mime", "norm"];

export const listCards = () => getCollection("dicm");
export const findCard = (id) => listCards().find((card) => card.id === id);
export const isOnThisDevice = ({ hs: holders = [] }) => holders.includes(deviceId);
export const listOtherHolders = ({ hs: holders = [] }) =>
  holders.filter((holder) => holder !== deviceId);

/** Ceux qui ne sont que sur d'autres appareils ; `recordings` : ceux d'ici. */
export function listRemoteCards(recordings) {
  const ids = new Set(recordings.map(({ id }) => id));
  return listCards().filter((card) => !ids.has(card.id) && listOtherHolders(card).length);
}

/**
 * Le fichier vient d'une autre icône ou d'un autre appareil : même taille à l'octet près. Rend sa
 * fiche, ou `undefined` s'il n'y en a pas, ou plusieurs.
 */
export function findCardOfFile({ size }) {
  const cards = listCards().filter((card) => card.sz === size && !isOnThisDevice(card));
  return cards.length === 1 ? cards[0] : undefined;
}

/** L'enregistrement complet, à partir de sa fiche et de son fichier. */
export function restoreFromCard(card, blob) {
  const known = CARD_FIELDS.filter((name) => card[name] != null);
  const fields = Object.fromEntries(known.map((name) => [name, copyData(card[name])]));
  return { id: card.id, ...fields, u: card.u, blob };
}

/** Met la fiche à jour après un changement fait ici. */
export function shareCard(recording) {
  if (updateCard(recording).hasChanged) saveData();
}

/**
 * Rend `{ hasChanged, isOutdated }` ; `isOutdated` si un autre appareil a changé la fiche depuis :
 * c'est alors l'enregistrement d'ici qu'il faut mettre à jour.
 */
export function updateCard(recording) {
  const { card, isNew } = findOrCreateCard(recording.id);
  const isNewHolder = !isOnThisDevice(card);
  if (isNewHolder) card.hs = [...(card.hs || []), deviceId];

  const changedAt = recording.u || recording.t || 0;
  if ((card.u || 0) > changedAt) return { isOutdated: true, hasChanged: false };

  const fields = Object.fromEntries(CARD_FIELDS.map((name) => [name, recording[name]]));
  const values = { ...fields, sz: recording.blob.size, u: changedAt };
  const hasNewValues = copyValues(values, card);
  return { isOutdated: false, hasChanged: isNew || isNewHolder || hasNewValues };
}

function findOrCreateCard(id) {
  const known = findCard(id);
  if (known) return { card: known, isNew: false };
  const card = { id, hs: [] };
  listCards().push(card);
  return { card, isNew: true };
}

/** Copie les valeurs différentes ; une valeur absente est retirée. Rend `true` si ça a changé. */
function copyValues(values, target) {
  let hasChanged = false;
  for (const [name, value] of Object.entries(values)) {
    const isEmpty = value == null;
    const isSame = JSON.stringify(target[name]) === JSON.stringify(isEmpty ? undefined : value);
    if (isSame) continue;
    if (isEmpty) delete target[name];
    else target[name] = copyData(value);
    hasChanged = true;
  }
  return hasChanged;
}

/** Reprend ce qu'un autre appareil a écrit sur la fiche. */
export function copyFromCard(recording) {
  const card = findCard(recording.id);
  copyValues(Object.fromEntries(WRITTEN_FIELDS.map((name) => [name, card[name]])), recording);
  recording.u = card.u;
}

/** Le son n'est plus ici ; la fiche disparaît quand plus aucun appareil ne l'a. */
export function unshareCard(id) {
  const card = findCard(id);
  if (!card) return;
  card.hs = listOtherHolders(card);
  removeOrphanCards();
  saveData();
}

/**
 * Oublie la fiche d'un enregistrement resté sur un appareil disparu (appli réinstallée, téléphone
 * remplacé). Si un appareil a encore le son, il remettra la fiche en ouvrant son dictaphone.
 */
export function forgetCard(id) {
  getData().dicm = listCards().filter((card) => card.id !== id);
  saveData();
}

/** Rend `true` si des fiches ont été retirées. */
export function removeOrphanCards() {
  const cards = listCards();
  const kept = cards.filter((card) => card.hs?.length);
  getData().dicm = kept;
  return kept.length !== cards.length;
}
