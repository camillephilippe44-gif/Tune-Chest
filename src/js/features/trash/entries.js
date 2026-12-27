/** Contenu de la corbeille : calculs purs, sans écran ni stockage. */

const DAY_MS = 24 * 60 * 60 * 1000;
export const KEPT_DAYS = 30;
/** Collections du catalogue qui passent par la corbeille. */
export const COLLECTIONS = ["tunes", "sets", "songs"];

/** Identité d'un élément : son numéro ; à défaut, son nom et sa date. */
export function itemKey(item) {
  if (item.id != null) return `i${item.id}`;
  return `n${item.name || item.title || ""}|${item.t || ""}`;
}

export const itemName = (item) => item.title || item.name || "?";

/** Éléments présents dans `before` et absents de `after` : `[{ collection, item }]`. */
export function findDeleted(before, after) {
  return COLLECTIONS.flatMap((collection) => {
    const remaining = new Set((after[collection] || []).map(itemKey));
    return (before[collection] || [])
      .filter((item) => item && !remaining.has(itemKey(item)))
      .map((item) => ({ collection, item }));
  });
}

/** Une entrée est `{ id, k: collection, at: date de suppression, it: élément }` (format enregistré). */
export const keepRecent = (entries, now) =>
  entries.filter((entry) => entry.at > now - KEPT_DAYS * DAY_MS);

export const daysLeft = (entry, now) =>
  Math.max(1, KEPT_DAYS - Math.floor((now - entry.at) / DAY_MS));

/** Entrées à montrer : récentes, et pas revenues dans le catalogue (annulation, autre appareil). */
export function listMissing(entries, catalogue, now) {
  const present = new Set(
    COLLECTIONS.flatMap((name) => (catalogue[name] || []).map((item) => name + itemKey(item))),
  );
  return keepRecent(entries, now).filter(
    ({ k: name, it: item }) => !present.has(name + itemKey(item)),
  );
}

/** Remet l'élément dans sa liste, sauf s'il y est déjà. */
export function putBack(list, item) {
  const key = itemKey(item);
  if (!list.some((other) => itemKey(other) === key)) list.push(item);
}
