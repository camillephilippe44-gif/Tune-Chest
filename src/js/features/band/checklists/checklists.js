/**
 * Listes à cocher, comme le matériel à emporter. Calcul pur, testé par
 * tests/unit/checklists.test.mjs. Celles du groupe sont dans `band.chk`, les miennes dans mon
 * catalogue (sources.js) : `{ id, n: nom, ev: date, it: [{ id, tx, ok, okb: cochée par, it }] }`.
 * Une ligne peut avoir sa sous-liste (`it`) : la sono et tout ce qu'elle contient.
 */
import { createId } from "../../../bridges/sharing.js";
import { createRecord, listActive } from "../accounts/records.js";

export const createItems = (texts) => texts.map((tx) => ({ id: createId(), tx }));
/** Une ligne est cochée elle-même, ou parce que toute sa sous-liste l'est. */
export const isDone = (item) => Boolean(item.ok) || isComplete(item);
export const countDone = ({ it: items = [] }) => items.filter(isDone).length;
export const describeProgress = (list) => `${countDone(list)}/${list.it.length}`;
export const isComplete = (list) => Boolean(list.it?.length) && countDone(list) === list.it.length;
export const hasDetails = ({ it: items }) => Boolean(items?.length);
export const listEventChecklists = (band, eventId) =>
  listActive(band.chk).filter(({ ev }) => ev === eventId);

/** Les mêmes lignes et leurs sous-listes, sans rien de coché. */
export const copyItems = (items) =>
  items.map(({ tx, it: details }) => ({
    ...createItems([tx])[0],
    ...(details?.length ? { it: copyItems(details) } : {}),
  }));

/** `eventId` : la date de la copie, facultative. */
export const duplicate = (list, name, eventId) =>
  createRecord({ n: name, ...(eventId ? { ev: eventId } : {}), it: copyItems(list.it) });

/** Place la ligne `id` avant la ligne `nextId`, ou à la fin. Une ligne partie entre-temps : rien. */
export function moveItem(items, id, nextId) {
  const from = items.findIndex((item) => item.id === id);
  if (from < 0) return;
  const [moved] = items.splice(from, 1);
  const to = items.findIndex((item) => item.id === nextId);
  items.splice(to < 0 ? items.length : to, 0, moved);
}

/** `by` : qui a coché, vide dans une liste personnelle. */
export function checkItem(item, isChecked, by) {
  // Cochée par sa sous-liste : la décocher décoche aussi ce qu'elle contient.
  if (!isChecked && isComplete(item)) uncheckAll(item);
  delete item.ok;
  delete item.okb;
  if (!isChecked) return;
  item.ok = 1;
  if (by) item.okb = by;
}

export const uncheckAll = ({ it: items }) =>
  items.forEach((item) => {
    if (hasDetails(item)) uncheckAll(item);
    checkItem(item, false);
  });

const simplify = (text) => text.trim().toLowerCase();

/** Lignes déjà écrites dans d'autres listes et absentes de celle-ci ; les plus utilisées d'abord. */
export function listSuggestions(list, lists) {
  const written = new Set(list.it.map(({ tx }) => simplify(tx)));
  const found = new Map();
  for (const item of lists.filter(({ id }) => id !== list.id).flatMap(({ it: items }) => items)) {
    const key = simplify(item.tx);
    if (written.has(key)) continue;
    const { count = 0, item: known } = found.get(key) || {};
    const isRicher = !known || (item.it?.length || 0) > (known.it?.length || 0);
    found.set(key, { count: count + 1, item: isRicher ? item : known });
  }
  return [...found.values()].sort((a, b) => b.count - a.count).map(({ item }) => item);
}
