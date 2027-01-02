/** Quels morceaux montrer, selon les filtres choisis. */
import { getProgress } from "../../shared/learning-progress.js";

const DAY = 864e5;
export const UNKNOWN = "__none";

export const DEFAULT_FILTERS = {
  q: "",
  r: "",
  k: "",
  g: "rhythm",
  s: "",
  o: "title",
  n: "",
  p: "",
  src: "",
  lv: "",
  d: "",
  pop: "",
  diff: "",
  wip: "",
  fin: "",
  sty: "",
  comp: "",
  or: "",
};

const matchesFlag = (value, wanted) => Boolean(value) === (wanted === "1");
const matchesNumber = (value, wanted) => String(value || 0) === wanted;

function matchesOrigin({ from }, wanted) {
  if (wanted === "me") return !from;
  if (wanted === "oth") return Boolean(from);
  return from === wanted.slice(2);
}

/** Un test par filtre : `(morceau, valeur choisie, outils)`. Un filtre vide ne teste rien. */
const TESTS = {
  q: ({ title, ot: oldTitle, comp }, text, { matchesText }) =>
    [title, oldTitle, comp].some((name) => name && matchesText(name, text)),
  r: ({ rhythm }, wanted) => rhythm === wanted || (wanted === "reel" && rhythm === "single reel"),
  k: ({ key }, wanted) => key === wanted,
  n: ({ bars }, wanted) => String(bars) === wanted,
  p: ({ parts }, wanted) => String(parts) === wanted,
  src: ({ src }, wanted) => src === wanted,
  lv: ({ lvl }, wanted) => matchesNumber(lvl, wanted),
  d: ({ added }, days, { now }) => (added || 0) >= now - Number(days) * DAY,
  pop: ({ pop }, wanted) => matchesNumber(pop, wanted),
  diff: ({ diff }, wanted) => matchesNumber(diff, wanted),
  sty: (tune, wanted, { getStyles }) =>
    wanted === UNKNOWN ? !tune.sty : getStyles(tune).includes(wanted),
  comp: ({ comp }, wanted) => (wanted === UNKNOWN ? !comp : comp === wanted),
  fin: ({ fin }, wanted) => matchesFlag(fin, wanted),
  or: matchesOrigin,
};

/**
 * `tab` : `cat` (Mes morceaux), `learn` (À apprendre), ou un autre écran, qui montre aussi ses
 * brouillons et ce qui s'apprend.
 * `tools` : `{ now, matchesText(titre, recherche), getStyles(morceau) }`.
 */
export function filterTunes(tunes, filters, tab, tools) {
  const isLearning = tab === "learn";
  const isSplit = isLearning || tab === "cat";
  const showsDrafts = areDraftsShown(filters, tab);
  const active = Object.keys(TESTS).filter((name) => filters[name]);
  return tunes.filter((tune) => {
    if (isSplit && Boolean(tune.draft) !== showsDrafts) return false;
    if (isSplit && !showsDrafts && Boolean(tune.learn) !== isLearning) return false;
    if (isLearning && filters.wip && !matchesNumber(getProgress(tune), filters.wip)) return false;
    return active.every((name) => TESTS[name](tune, filters[name], tools));
  });
}

export const areDraftsShown = (filters, tab) => tab === "cat" && filters.dr === "1";

/** Dès qu'on cherche quelque chose, les groupes sont tous dépliés. */
export function isSearching(filters, tab) {
  const names = Object.keys(TESTS).filter((name) => name !== "lv");
  return names.some((name) => filters[name]) || (tab === "learn" && Boolean(filters.wip));
}
