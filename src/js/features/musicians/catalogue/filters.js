/** Filtrer, trier et grouper les morceaux d'un musicien. Logique pure. */

export const DEFAULT_FILTERS = {
  validated: false,
  query: "",
  sortBy: "title",
  groupBy: "rhythm",
  rhythm: "",
  key: "",
  /** `com` : en commun avec moi, `new` : que je n'ai pas. */
  shared: "",
  level: "",
  bars: "",
  parts: "",
  style: "",
  composer: "",
  popularity: "",
  difficulty: "",
  source: "",
  added: "",
};

const DAY_MS = 24 * 60 * 60 * 1000;
export const UNKNOWN = "?";

export const splitStyles = (styles) =>
  String(styles || "")
    .split(/\s*,\s*/)
    .filter(Boolean);

const TESTS = {
  validated: (tune) => Boolean(tune.fin),
  query: (tune, query, { matchesQuery }) => matchesQuery(tune.title, query),
  rhythm: (tune, rhythm) => (tune.rhythm || UNKNOWN) === rhythm,
  key: (tune, key) => tune.key === key,
  shared: (tune, shared, { isKnown }) => isKnown(tune) === (shared === "com"),
  level: (tune, level) => String(tune.lvl || 0) === level,
  bars: (tune, bars) => String(tune.bars) === bars,
  parts: (tune, parts) => String(tune.parts) === parts,
  style: (tune, style) => splitStyles(tune.sty).includes(style),
  composer: (tune, composer) => tune.comp === composer,
  popularity: (tune, popularity) => String(tune.pop || 0) === popularity,
  difficulty: (tune, difficulty) => String(tune.diff || 0) === difficulty,
  source: (tune, source) => tune.src === source,
  added: (tune, days, { now }) => (tune.added || 0) >= now - days * DAY_MS,
};

/** `tools` : `{ matchesQuery(titre, texte), isKnown(morceau), now }`. */
export function filterTunes(tunes, filters, tools) {
  const active = Object.entries(TESTS).filter(([name]) => filters[name]);
  return tunes.filter((tune) => active.every(([name, test]) => test(tune, filters[name], tools)));
}

/** Une recherche ou un filtre en cours déplie tous les groupes ; « validées » n'en est pas un. */
export const isSearching = (filters) =>
  Object.keys(TESTS).some((name) => name !== "validated" && filters[name]);

/** `compareTitles` compare deux morceaux par leur titre. */
export function sortTunes(tunes, sortBy, compareTitles) {
  const compare = {
    added: (a, b) => (b.added || 0) - (a.added || 0),
    lvl: (a, b) => (b.lvl || 0) - (a.lvl || 0) || compareTitles(a, b),
  };
  return [...tunes].sort(compare[sortBy] || compareTitles);
}

const NO_BARS_RANK = 999;
const NO_LEVEL = "Pas de niveau";

/** Nom et rang du groupe d'un morceau. À rang égal, l'ordre est alphabétique. */
const GROUPINGS = {
  rhythm: ({ rhythm }, { rankRhythm }) => ({
    label: rhythm || UNKNOWN,
    rank: rankRhythm(rhythm || UNKNOWN),
  }),
  key: ({ key }) => ({ label: key || UNKNOWN }),
  lvl: ({ lvl: level }, { describeLevel }) =>
    level > 0 ? { label: describeLevel(level), rank: -level } : { label: NO_LEVEL },
  mine: (tune, { isKnown }) => ({
    label: isKnown(tune) ? "🤝 En commun avec moi" : "✨ Que je n’ai pas",
  }),
  bars: ({ bars }) =>
    bars
      ? { label: `${bars} mesures`, rank: bars }
      : { label: "Mesures inconnues", rank: NO_BARS_RANK },
  comp: ({ comp: composer }) => ({
    label: composer ? `✍ ${composer}` : "Compositeur non renseigné",
  }),
};

/** Rend `[{ label, tunes }]`. `tools` : `{ rankRhythm, describeLevel, isKnown }`. */
export function groupTunes(tunes, groupBy, tools) {
  const describe = GROUPINGS[groupBy] || (() => ({ label: "Tous les morceaux" }));
  const groups = new Map();
  for (const tune of tunes) {
    const { label, rank = 0 } = describe(tune, tools);
    if (!groups.has(label)) groups.set(label, { label, rank, tunes: [] });
    groups.get(label).tunes.push(tune);
  }
  return [...groups.values()].sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label));
}
