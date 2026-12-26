/** Recherche, filtres et tri des suites. Aucun accès à l'écran. */
export const WITHOUT_CONTEXT = "__none";
const FROM = "u:";
const UNNUMBERED = 1e9;

export const DEFAULT_FILTERS = {
  text: "",
  grouping: "category",
  sort: "name",
  context: "",
  /** `me`, `oth`, ou « u: » suivi du nom d'un musicien. */
  origin: "",
  showsDrafts: false,
};

export const fromMusician = (name) => FROM + name;

/** Vrai si le panneau de filtres change quelque chose (la recherche a son propre champ). */
export const areFiltersChanged = ({ context, origin, grouping, sort }) =>
  Boolean(context || origin) ||
  grouping !== DEFAULT_FILTERS.grouping ||
  sort !== DEFAULT_FILTERS.sort;

/** `entries` : liste de `{ set, titles, barCount }`. */
export const filterSets = (entries, filters, matchesText) =>
  entries.filter(
    ({ set, titles }) =>
      (!filters.text || [set.name, ...titles].some((text) => matchesText(text, filters.text))) &&
      hasContext(set, filters.context) &&
      comesFrom(set, filters.origin),
  );

function hasContext({ ctx }, context) {
  if (!context) return true;
  return context === WITHOUT_CONTEXT ? !ctx?.length : Boolean(ctx?.includes(context));
}

function comesFrom({ from }, origin) {
  if (!origin) return true;
  if (origin === "me") return !from;
  return origin === "oth" ? Boolean(from) : from === origin.slice(FROM.length);
}

const compareNames = (a, b) => a.set.name.localeCompare(b.set.name);
const COMPARISONS = {
  name: compareNames,
  recent: (a, b) => (b.set.t || 0) - (a.set.t || 0),
  bars: (a, b) => b.barCount - a.barCount,
  n: (a, b) => b.set.ids.length - a.set.ids.length,
  num: (a, b) => (a.set.num || UNNUMBERED) - (b.set.num || UNNUMBERED) || compareNames(a, b),
};
export const sortSets = (entries, sort) => [...entries].sort(COMPARISONS[sort]);
