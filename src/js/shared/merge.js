/**
 * Fusion à trois de deux versions d'un même contenu, par la synchro et le travail à plusieurs.
 * `base` : dernière version commune ; `local` : cet appareil ; `remote` : le serveur.
 * Sans base (premier échange), rien n'est jamais considéré comme supprimé.
 */

/** Même contenu ; l'ordre des clés d'un objet ne compte pas, car le serveur ne le garde pas. */
export function isSameData(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => isSameData(value, b[index]));
  }
  if (!isObject(a) || !isObject(b)) return false;
  const keys = listKeys(a);
  return keys.length === listKeys(b).length && keys.every((key) => isSameData(a[key], b[key]));
}
/** Une valeur `undefined` n'est pas enregistrée : elle compte comme absente. */
const listKeys = (object) => Object.keys(object).filter((key) => object[key] !== undefined);

export const isObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** Si les deux ont changé la même valeur, cet appareil l'emporte. */
export function mergeChanges(base, local, remote) {
  if (isSameData(local, remote)) return local;
  if (base !== undefined && isSameData(local, base)) return remote;
  if (base !== undefined && isSameData(remote, base)) return local;
  if (Array.isArray(local) && Array.isArray(remote)) return mergeLists(base, local, remote);
  if (isObject(local) && isObject(remote)) return mergeObjects(base, local, remote);
  return local;
}

function mergeObjects(base, local, remote) {
  const known = isObject(base) ? base : {};
  const merged = {};
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const before = key in known ? known[key] : undefined;
    if (key in local && key in remote) merged[key] = mergeChanges(before, local[key], remote[key]);
    else {
      const value = key in local ? local[key] : remote[key];
      if (!isDeleted(key in known, before, value)) merged[key] = value;
    }
  }
  return merged;
}

/** Supprimé d'un côté : vraiment retiré, sauf si l'autre côté l'a changé entre-temps. */
const isDeleted = (isKnown, before, value) => isKnown && isSameData(before, value);

function mergeLists(base, local, remote) {
  const known = Array.isArray(base) ? base : [];
  const lists = [known, local, remote];
  if (lists.every(hasOnlyNamedItems)) return mergeNamedItems(known, local, remote);
  if (lists.every(hasOnlyDistinctValues)) return mergeValues(known, local, remote);
  if (base === undefined && !local.length) return remote;
  return local;
}

// Listes d'objets : morceaux, suites, chansons…
const hasOnlyNamedItems = (list) => list.every((item) => getItemKey(item) !== null);

function getItemKey(item) {
  if (!isObject(item)) return null;
  if (item.id != null) return `i:${item.id}`;
  if (item.uid != null) return `u:${item.uid}`;
  return item.name != null ? `n:${item.name}` : null;
}

/** Range les objets par clé ; deux objets de même clé restent deux objets. */
function indexItems(list) {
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

/** Garde l'ordre de cet appareil, sauf si seul l'autre côté a déplacé quelque chose. */
function mergeNamedItems(base, local, remote) {
  const before = indexItems(base);
  const here = indexItems(local);
  const there = indexItems(remote);
  const merged = [];
  const isOrderFromServer = hasMoved(before, there) && !hasMoved(before, here);
  const keys = isOrderFromServer ? joinKeys(there, here, before) : joinKeys(here, there, before);
  for (const key of keys) {
    if (here.has(key) && there.has(key)) {
      merged.push(mergeChanges(before.get(key), here.get(key), there.get(key)));
      continue;
    }
    const item = here.get(key) ?? there.get(key);
    if (!isDeleted(before.has(key), before.get(key), item)) merged.push(item);
  }
  return merged;
}

/** Ce qui était déjà là est-il dans un autre ordre ? */
function hasMoved(before, items) {
  const known = [...before.keys()].filter((key) => items.has(key));
  const current = [...items.keys()].filter((key) => before.has(key));
  return known.some((key, index) => key !== current[index]);
}

/** Clés de `main`, et celles de `other` seulement, placées après la même voisine. */
function joinKeys(main, other, before) {
  const keys = [...main.keys()];
  let previous = null;
  for (const key of other.keys()) {
    if (!main.has(key)) {
      let index = before.size ? keys.indexOf(previous) + 1 : keys.length;
      while (index < keys.length && !other.has(keys[index])) index++;
      keys.splice(index, 0, key);
    }
    previous = key;
  }
  return keys;
}

// Listes de textes ou de nombres, sans répétition
const hasOnlyDistinctValues = (list) =>
  list.every((value) => value === null || typeof value !== "object") &&
  new Set(list.map(String)).size === list.length;

function mergeValues(base, local, remote) {
  const [before, here, there] = [base, local, remote].map((list) => new Set(list.map(String)));
  const merged = new Map();
  for (const value of [...local, ...remote]) {
    const key = String(value);
    const isRemoved = before.has(key) && !(here.has(key) && there.has(key));
    if (!merged.has(key) && !isRemoved) merged.set(key, value);
  }
  return [...merged.values()];
}
