/**
 * Remplace des données par leur nouvelle version sans changer d'objets : une fenêtre ouverte garde
 * les siens, et ce qu'on y enregistre n'est pas perdu quand une synchro passe entre-temps.
 */
/** `source` : une copie, car ses objets nouveaux sont gardés tels quels. */
export function replaceContent(target, source) {
  for (const key of Object.keys(target)) if (!(key in source)) delete target[key];
  for (const [key, value] of Object.entries(source)) target[key] = replaceValue(target[key], value);
}

/** Rend l'objet ou la liste d'avant, avec son nouveau contenu, ou la nouvelle valeur. */
function replaceValue(before, after) {
  if (before === after) return after;
  if (Array.isArray(before) && Array.isArray(after)) {
    replaceItems(before, after);
    return before;
  }
  if (!isObject(before) || !isObject(after)) return after;
  replaceContent(before, after);
  return before;
}

/** Les objets d'une liste se retrouvent par leur identifiant, même déplacés. */
function replaceItems(list, items) {
  const known = indexItems(list.filter(hasKey));
  const kept = new Map();
  for (const [key, item] of indexItems(items.filter(hasKey))) {
    if (known.has(key)) kept.set(item, replaceValue(known.get(key), item));
  }
  list.length = 0;
  for (const item of items) list.push(kept.get(item) ?? item);
}
const hasKey = (item) => getItemKey(item) !== null;

export const isObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function getItemKey(item) {
  if (!isObject(item)) return null;
  if (item.id != null) return `i:${item.id}`;
  if (item.uid != null) return `u:${item.uid}`;
  return item.name != null ? `n:${item.name}` : null;
}

/** Range les objets par clé ; deux objets de même clé restent deux objets. */
export function indexItems(list) {
  const counts = new Map();
  const items = new Map();
  for (const item of list) {
    const key = getItemKey(item);
    const count = (counts.get(key) || 0) + 1;
    counts.set(key, count);
    items.set(count > 1 ? `${key}#${count}` : key, item);
  }
  return items;
}
