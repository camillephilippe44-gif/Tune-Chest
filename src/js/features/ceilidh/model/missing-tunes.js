/**
 * Titres des programmes que l'on n'a pas dans ses morceaux, et l'air qui leur va le mieux parmi ceux
 * trouvés dans les bases. Calcul pur, testé par tests/unit/missing-tunes.test.mjs.
 */
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { last } from "../../../shared/lists.js";

const MOST_CANDIDATES = 8;
/** « n°2 », « #1 » : numéros ajoutés par les musiciens, absents des bases. */
const NUMBER = /\s*(?:n\s*°|#)\s*\d+\s*$/i;
/** Ces deux rythmes se jouent sur les mêmes figures. */
const FAMILIES = { slide: "jig", "single jig": "jig", "single reel": "reel" };
const getFamily = (rhythm) => FAMILIES[rhythm] || rhythm;
const MODES = [
  [/^(mix)/, "mix"],
  [/^(dor)/, "dor"],
  [/^(m$|min)/, "min"],
  [/^(maj|$)/, "maj"],
];

/** « A dor », « Ador » et « Emin/G » → « ador », « ador », « emin » ; vide si ce n'est pas lisible. */
export function simplifyKey(key) {
  const [, root, mode] = /^\s*([A-G][#b♯♭]?)\s*([^/\s?]*)/.exec(key || "") || [];
  const found = root && MODES.find(([pattern]) => pattern.test(mode.toLowerCase()));
  return found ? (root + found[1]).toLowerCase() : "";
}

export const getSearchTitle = (title) => title.replace(NUMBER, "").trim();

/**
 * `[{ id, title, rhythm, key, times, isRecent, items }]` : ceux du programme le plus récent d'abord,
 * puis les plus joués. Le même titre sur deux rythmes donne deux lignes : ce sont souvent deux airs.
 */
export function listMissing(programs, findTune) {
  const found = new Map();
  const recent = last(programs.filter(({ sets }) => sets.length));
  for (const program of programs) {
    for (const figure of program.sets.flatMap(({ figs }) => figs)) {
      for (const item of figure.items) {
        if (!item.t || (item.id != null && findTune(item.id))) continue;
        const id = `${normalizeTitle(item.t)}-${getFamily(figure.r)}`;
        const line = found.get(id) || { id, title: item.t, rhythm: figure.r, key: "", items: [] };
        line.key ||= item.key || "";
        line.isRecent ||= program === recent;
        line.items.push(item);
        found.set(id, line);
      }
    }
  }
  return [...found.values()].sort(
    (a, b) =>
      Number(Boolean(b.isRecent)) - Number(Boolean(a.isRecent)) || b.items.length - a.items.length,
  );
}

/** Les airs à proposer, du plus au moins probable ; `records` : déjà triés par ressemblance. */
export function rankCandidates(records, { rhythm, key }) {
  const family = getFamily(rhythm);
  const sameRhythm = records.filter((record) => getFamily(record.rhythm) === family);
  const kept = sameRhythm.length ? sameRhythm : records;
  return kept.slice(0, MOST_CANDIDATES).map((record) => putKeyFirst(record, simplifyKey(key)));
}

/** La fiche, avec devant une version dans la tonalité où on le joue, s'il y en a une. */
function putKeyFirst(record, key) {
  const { alts = [], abc, key: ownKey } = record;
  if (!key || simplifyKey(ownKey) === key) return record;
  const wanted = alts.find((version) => simplifyKey(version.key) === key);
  if (!wanted) return record;
  const others = alts.filter((version) => version !== wanted);
  return { ...record, abc: wanted.abc, key: wanted.key, alts: [{ abc, key: ownKey }, ...others] };
}

/** Met le morceau à la place du titre ; tours, mesures et remarques des figures restent. */
export function linkItems(items, tune) {
  for (const item of items) {
    const playedKey = simplifyKey(item.key);
    if (playedKey && playedKey !== simplifyKey(tune.key)) {
      item.n = [item.n, `en ${item.key}`].filter(Boolean).join(" · ");
    }
    item.id = String(tune.id);
    if (item.m === Number(tune.bars)) delete item.m;
    delete item.t;
    delete item.key;
  }
}
