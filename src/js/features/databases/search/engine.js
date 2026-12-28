/** Recherche d'un titre dans les bases, et regroupement des versions d'un même morceau. Pur. */
import { matchesAllWords, normalizeTitle, splitWords } from "./words.js";

const MAX_RESULTS = 80;
const MAX_WITHOUT_TITLE = 60;
const THE_SESSION = "thesession.org";
const UNKNOWN = "?";
/** Du plus au moins ressemblant. */
const RANK = { same: 0, sameAlias: 1, start: 1, inside: 2, words: 3, alias: 4 };

/**
 * `accepts(fiche)` est absent, ou filtre les morceaux. Sans titre ni filtre, rien n'est cherché.
 * Rend des fiches ; `alias` est l'autre nom par lequel le morceau a été trouvé.
 */
export function searchRecords(records, query, { source = "", accepts = null } = {}) {
  const title = normalizeTitle(query);
  if (!title && !accepts) return [];
  const words = splitWords(query);
  const found = [];
  for (const record of records) {
    if (source && record.src !== source) continue;
    const match = title ? compare(record, title, words) : { rank: RANK.start };
    if (!match || (accepts && !accepts(record))) continue;
    const { rank, alias } = match;
    found.push({ rank, record: alias ? { ...record, alias } : record });
  }
  found.sort(compareResults);
  const grouped = groupVersions(found.map(({ record }) => record));
  return grouped.slice(0, title ? MAX_RESULTS : MAX_WITHOUT_TITLE);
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

/** Même titre et même rythme : une seule fiche, dont les autres sont des versions. */
export function groupVersions(records) {
  const groups = [];
  const byTitle = new Map();
  for (const record of records) {
    const sameTitle = byTitle.get(record.n) || [];
    const group = sameTitle.find(({ main }) => haveSameRhythm(main, record));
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
