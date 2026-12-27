/** Lieux où le groupe a déjà une date, avec leur adresse. Calcul pur, testé. */
const MAX_VENUES = 3;

const simplify = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** `[{ name, address }]` dont le nom contient `text`, le plus récent d'abord. */
export function matchKnownVenues({ ev: events = [], polls = [] }, text) {
  const venues = new Map();
  const byDay = (a, b) => (b.d || "").localeCompare(a.d || "");
  for (const { lieu: name, adr: address } of [...events].sort(byDay).concat(polls)) {
    if (!name || !address || !simplify(name).includes(simplify(text))) continue;
    if (!venues.has(name)) venues.set(name, { name, address });
  }
  return [...venues.values()].slice(0, MAX_VENUES);
}
