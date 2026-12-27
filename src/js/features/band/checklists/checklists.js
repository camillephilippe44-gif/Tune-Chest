/**
 * Listes à cocher, comme le matériel à emporter. Une liste se copie pour une date de l'agenda.
 * `band.chk` : `{ id, n: nom, ev: date, it: [{ id, tx, ok, okb: cochée par }] }`.
 */
import { createId } from "../../../bridges/sharing.js";
import { createRecord, listActive } from "../accounts/records.js";

export const countDone = ({ it: items }) => items.filter(({ ok }) => ok).length;
export const describeProgress = (list) => `${countDone(list)}/${list.it.length}`;
export const listEventChecklists = (band, eventId) =>
  listActive(band.chk).filter(({ ev }) => ev === eventId);

export function copyForEvent(list, eventId) {
  const items = list.it.map(({ tx }) => ({ id: createId(), tx }));
  return createRecord({ n: list.n, ev: eventId, it: items });
}

export function uncheckAll(list) {
  for (const item of list.it) {
    delete item.ok;
    delete item.okb;
  }
}
