/**
 * Listes à cocher, comme le matériel à emporter. Calcul pur, testé par
 * tests/unit/checklists.test.mjs. Celles du groupe sont dans `band.chk`, les miennes dans mon
 * catalogue (sources.js) : `{ id, n: nom, ev: date, it: [{ id, tx, ok, okb: cochée par }] }`.
 */
import { createId } from "../../../bridges/sharing.js";
import { createRecord, listActive } from "../accounts/records.js";

/** Liste toute prête, à compléter ou à raccourcir. */
export const GEAR_NAME = "Matériel de concert";
export const GEAR = [
  "Sono : grosse façade",
  "Sono : système Bose",
  "IEM (retours dans l’oreille)",
  "Retours de scène",
  "Console",
  "Valise des micros",
  "Pieds de micro",
  "Pieds d’enceinte",
  "Valise de CD",
  "Costumes",
  "Instruments",
  "Pedalboard",
];

export const createItems = (texts) => texts.map((tx) => ({ id: createId(), tx }));
export const countDone = ({ it: items }) => items.filter(({ ok }) => ok).length;
export const describeProgress = (list) => `${countDone(list)}/${list.it.length}`;
export const isComplete = (list) => list.it.length > 0 && countDone(list) === list.it.length;
export const listEventChecklists = (band, eventId) =>
  listActive(band.chk).filter(({ ev }) => ev === eventId);

export function copyForEvent(list, eventId) {
  const items = createItems(list.it.map(({ tx }) => tx));
  return createRecord({ n: list.n, ev: eventId, it: items });
}

/** `by` : qui a coché, vide dans une liste personnelle. */
export function checkItem(item, isDone, by) {
  delete item.ok;
  delete item.okb;
  if (!isDone) return;
  item.ok = 1;
  if (by) item.okb = by;
}

export const uncheckAll = (list) => list.it.forEach((item) => checkItem(item, false));
