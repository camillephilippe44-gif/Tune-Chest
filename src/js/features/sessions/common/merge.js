/** Répertoire commun : réunit les catalogues des inscrits, puis le filtre et le range. Logique pure. */

export const UNKNOWN = "?";
const PERFECT = 3;

/**
 * `catalogues` : `[{ user_id, pseudo, data: { tunes, sets } }]`.
 * Rend `{ tunes, sets, catalogueCount }` ; un morceau commun est décrit par `summarize`.
 */
export function mergeCatalogues(catalogues, normalizeTitle) {
  const versionsByTitle = new Map();
  const sets = [];
  for (const { pseudo, data } of catalogues) {
    const { tunes = [], sets: ownSets = [] } = data || {};
    for (const tune of tunes) {
      const key = normalizeTitle(tune.title);
      if (!versionsByTitle.has(key)) versionsByTitle.set(key, []);
      versionsByTitle.get(key).push({ pseudo, tune });
    }
    const tunesById = new Map(tunes.map((tune) => [tune.id, tune]));
    for (const set of ownSets) {
      sets.push({ pseudo, set, tunes: set.ids.map((id) => tunesById.get(id)).filter(Boolean) });
    }
  }
  const tunes = [...versionsByTitle].map(([key, versions]) => summarize(key, versions));
  return { tunes, sets, catalogueCount: catalogues.length };
}

function summarize(key, versions) {
  const [first] = versions;
  const levels = versions.map(({ tune }) => tune.lvl || 0);
  const rhythms = versions.map(({ tune }) => tune.rhythm);
  return {
    key,
    title: first.tune.title,
    rhythm: rhythms.find((rhythm) => rhythm && rhythm !== UNKNOWN) || UNKNOWN,
    tonality: findMostCommon(versions.map(({ tune }) => tune.key)),
    versions,
    /** La version proposée à l'import : avec partition et grille si possible. */
    best: versions.find(hasScoreAndGrid) || versions.find(({ tune }) => tune.abc) || first,
    playerCount: versions.length,
    perfectCount: levels.filter((level) => level === PERFECT).length,
    /** Plus le groupe le connaît bien, plus la note est haute. */
    score: levels.reduce((sum, level) => sum + Math.max(1, level), 0),
  };
}

const hasScoreAndGrid = ({ tune }) => Boolean(tune.abc && tune.grid?.m?.length);

function findMostCommon(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const [[value]] = [...counts].sort(([, a], [, b]) => b - a);
  return value;
}

/** `filters` : voir state.js, avec `query` simplifiée. La fonction isKnown dit si je joue déjà un morceau. */
export function filterTunes(tunes, filters, isKnown) {
  const { query, rhythm, key, minPlayers, shared } = filters;
  return tunes.filter(
    (tune) =>
      tune.key.includes(query) &&
      (!rhythm || tune.rhythm === rhythm) &&
      (!key || tune.tonality === key) &&
      tune.playerCount >= Number(minPlayers) &&
      (!shared || isKnown(tune) === (shared === "known")),
  );
}

export const isSearching = ({ query, rhythm, key, shared }) =>
  Boolean(query || rhythm || key || shared);

const compareTitles = (a, b) => a.key.localeCompare(b.key);
const compareKnowledge = (a, b) =>
  b.playerCount - a.playerCount ||
  b.perfectCount - a.perfectCount ||
  b.score - a.score ||
  compareTitles(a, b);

/** Rend `[{ value, tunes }]` : par nombre de musiciens (le plus grand d'abord) ou par rythme. */
export function groupTunes(tunes, { groupBy, sortBy }, compareRhythms) {
  const isByPlayers = groupBy === "players";
  const groups = new Map();
  for (const tune of tunes) {
    const value = isByPlayers ? tune.playerCount : tune.rhythm;
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(tune);
  }
  const compareGroups = isByPlayers ? (a, b) => b - a : compareRhythms;
  const compareTunes = sortBy === "players" ? compareKnowledge : compareTitles;
  return [...groups.keys()]
    .sort(compareGroups)
    .map((value) => ({ value, tunes: groups.get(value).sort(compareTunes) }));
}
