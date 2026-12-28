/** Recherche, filtres et tri des suites. Aucun accès à l'écran. */
import { cleanSetName } from "../../core/tunes/titles.js";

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
  /** `some` : il reste des morceaux à apprendre ; `none` : tous connus. */
  learning: "",
  showsDrafts: false,
};

export const fromMusician = (name) => FROM + name;

/** Vrai si le panneau de filtres change quelque chose (la recherche a son propre champ). */
export const areFiltersChanged = ({ context, origin, learning, grouping, sort }) =>
  Boolean(context || origin || learning) ||
  grouping !== DEFAULT_FILTERS.grouping ||
  sort !== DEFAULT_FILTERS.sort;

/** `entries` : liste de `{ set, titles, barCount, toLearnCount }`. */
export const filterSets = (entries, filters, matchesText) =>
  entries.filter(
    ({ set, titles, toLearnCount }) =>
      (!filters.text || [set.name, ...titles].some((text) => matchesText(text, filters.text))) &&
      hasContext(set, filters.context) &&
      comesFrom(set, filters.origin) &&
      (!filters.learning || Boolean(toLearnCount) === (filters.learning === "some")),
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

const compareNames = (a, b) => cleanSetName(a.set.name).localeCompare(cleanSetName(b.set.name));
const COMPARISONS = {
  name: compareNames,
  recent: (a, b) => (b.set.t || 0) - (a.set.t || 0),
  bars: (a, b) => b.barCount - a.barCount,
  n: (a, b) => b.set.ids.length - a.set.ids.length,
  learn: (a, b) => b.toLearnCount - a.toLearnCount || compareNames(a, b),
  num: (a, b) => (a.set.num || UNNUMBERED) - (b.set.num || UNNUMBERED) || compareNames(a, b),
};
export const sortSets = (entries, sort) => [...entries].sort(COMPARISONS[sort]);
