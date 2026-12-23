/**
 * Fusion à trois de deux versions d'un même contenu, par la synchro et le travail à plusieurs.
 * `base` : dernière version commune ; `local` : cet appareil ; `remote` : le serveur.
 * Sans base (premier échange), rien n'est jamais considéré comme supprimé.
 */

export const isSameData = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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

/** Garde l'ordre de cet appareil ; ce qui ne vient que du serveur est mis à la fin. */
function mergeNamedItems(base, local, remote) {
  const before = indexItems(base);
  const here = indexItems(local);
  const there = indexItems(remote);
  const merged = [];
  for (const key of new Set([...here.keys(), ...there.keys()])) {
    if (here.has(key) && there.has(key)) {
      merged.push(mergeChanges(before.get(key), here.get(key), there.get(key)));
      continue;
    }
    const item = here.get(key) ?? there.get(key);
    if (!isDeleted(before.has(key), before.get(key), item)) merged.push(item);
  }
  return merged;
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
