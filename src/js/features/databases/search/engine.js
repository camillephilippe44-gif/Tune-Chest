/** Recherche d'un titre dans les bases, et regroupement des versions d'un même morceau. Pur. */
import { matchesAllWords, normalizeTitle, splitWords } from "./words.js";

const MAX_RESULTS = 80;
const MAX_WITHOUT_TITLE = 60;
const THE_SESSION = "thesession.org";
const UNKNOWN = "?";
/** Du plus au moins ressemblant. */
const RANK = { same: 0, sameAlias: 1, start: 1, inside: 2, words: 3, alias: 4 };
/** Trouvé par la tonalité d'une autre version : juste après ses pareils. */
const OTHER_VERSION = 0.5;

/**
 * `accepts` est absent, ou filtre les fiches ; `isWantedKey`, leur tonalité : une fiche dont
 * seule une autre version va est rendue avec cette version devant. Sans titre ni filtre, rien n'est
 * cherché. `prepare` choisit la version à mettre devant. Rend des fiches ; `alias` est l'autre nom
 * par lequel le morceau a été trouvé.
 */
export function searchRecords(records, query, options = {}) {
  const { source = "", accepts = null, isWantedKey = null, prepare = (one) => one } = options;
  const title = normalizeTitle(query);
  if (!title && !accepts && !isWantedKey) return [];
  const words = splitWords(query);
  const found = [];
  for (const stored of records) {
    if (source && stored.src !== source) continue;
    const match = title ? compare(stored, title, words) : { rank: RANK.start };
    const record = match && (isWantedKey ? putKeyFirst(stored, isWantedKey) : stored);
    if (!record) continue;
    if (accepts && !accepts(title && !isWantedKey ? prepare(record) : record)) continue;
    const { alias } = match;
    const rank = match.rank + (record === stored ? 0 : OTHER_VERSION);
    found.push({ rank, record: alias ? { ...record, alias } : record });
  }
  found.sort(compareResults);
  const grouped = groupVersions(found.map(({ record }) => record));
  const shown = grouped.slice(0, title ? MAX_RESULTS : MAX_WITHOUT_TITLE);
  return isWantedKey ? shown : shown.map(prepare);
}

/** Fiche dont la première version est dans la tonalité voulue ; `null` si aucune ne l'est. */
function putKeyFirst(record, isWantedKey) {
  if (isWantedKey(record.key)) return record;
  const { alts = [], abc, key } = record;
  const wanted = alts.find((version) => isWantedKey(version.key));
  if (!wanted) return null;
  const others = alts.filter((version) => version !== wanted);
  return { ...record, abc: wanted.abc, key: wanted.key, alts: [{ abc, key }, ...others] };
}

/** Rend `{ rank, alias }`, ou `null` si la fiche ne correspond pas. */
function compare({ n: name, an: aliases = [], al: aliasNames }, title, words) {
  if (name === title) return { rank: RANK.same };
  const position = name.indexOf(title);
  if (position >= 0) return { rank: position ? RANK.inside : RANK.start };
  if (matchesAllWords(name, words)) return { rank: RANK.words };
  const index = aliases.findIndex((text) => text.includes(title) || matchesAllWords(text, words));
  if (index < 0) return null;
  const rank = aliases[index] === title ? RANK.sameAlias : RANK.alias;
  return { rank, alias: aliasNames[index] };
}

function compareResults(a, b) {
  return (
    a.rank - b.rank ||
    (b.record.tb || 0) - (a.record.tb || 0) ||
    a.record.title.length - b.record.title.length ||
    a.record.title.localeCompare(b.record.title)
  );
}

const getRhythm = ({ rhythm }) => String(rhythm || UNKNOWN).toLowerCase();
function haveSameRhythm(a, b) {
  const rhythms = [getRhythm(a), getRhythm(b)];
  return rhythms.includes(UNKNOWN) || rhythms[0] === rhythms[1];
}

/** Deux numéros de The Session : deux airs différents, même s'ils portent le même nom. */
const areOtherTunes = (a, b) =>
  a.src === THE_SESSION &&
  b.src === THE_SESSION &&
  a.tid != null &&
  b.tid != null &&
  String(a.tid) !== String(b.tid);

/** Même titre et même rythme : une seule fiche, dont les autres sont des versions. */
export function groupVersions(records) {
  const groups = [];
  const byTitle = new Map();
  for (const record of records) {
    const sameTitle = byTitle.get(record.n) || [];
    const group = sameTitle.find(
      ({ main }) => haveSameRhythm(main, record) && !areOtherTunes(main, record),
    );
    if (group) {
      addVersion(group, record);
      continue;
    }
    const newGroup = { main: record, others: record.alts || [] };
    groups.push(newGroup);
    byTitle.set(record.n, [...sameTitle, newGroup]);
  }
  return groups.map(({ main, others }) => {
    const { alts, ...record } = main;
    return others.length ? { ...record, alts: others } : record;
  });
}

/** La fiche de The Session passe toujours devant ; une partition identique n'est pas répétée. */
function addVersion(group, record) {
  const { main, others } = group;
  const isNew = (known) => {
    const texts = known.map(({ abc }) => getNotes(abc));
    return ({ abc }) => !texts.includes(getNotes(abc));
  };
  if (record.src === THE_SESSION && main.src !== THE_SESSION) {
    group.main = record;
    const versions = [record, ...(record.alts || [])];
    group.others = [...versions.slice(1), ...[toVersion(main), ...others].filter(isNew(versions))];
    return;
  }
  if (isNew([main, ...others])(record)) group.others = [...others, toVersion(record)];
}

const toVersion = ({ abc, key, src, prof = null, cw, grid, galt }) => ({
  abc,
  key,
  from: src,
  prof,
  cw,
  grid,
  galt,
});
/** Les notes seules : ni en-têtes, ni paroles, ni commentaires, ni accords écrits entre guillemets. */
const getNotes = (abc) =>
  String(abc || "")
    .replace(/^[A-Za-z]:.*$/gm, "")
    .replace(/%.*$/gm, "")
    .replace(/"[^"\n]*"/g, "")
    .replace(/[\s|:\][]/g, "");
