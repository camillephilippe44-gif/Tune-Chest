/** Rangement des morceaux affichés : par groupes, puis dans chaque groupe. */
import {
  DIFFICULTIES,
  LEVEL_NAMES,
  LEVEL_SYMBOLS,
  POPULARITIES,
  POPULARITY_ORDER,
} from "./labels.js";

const LAST = 999;
const NO_CONTEXT = "Hors répertoire";

const getMonthLabel = (timestamp) =>
  new Date(timestamp || 0).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

const named = (value, symbol, unknown) => ({ label: value ? `${symbol} ${value}` : unknown });

/** Le groupe d'un morceau pour chaque façon de ranger : `{ label, rank }`, petit rang d'abord. */
const GROUPS = {
  rhythm: ({ rhythm }, { rankRhythm }) => {
    const label = rhythm === "single reel" ? "reel" : rhythm || "?";
    return { label, rank: rankRhythm(label) };
  },
  key: ({ key }) => ({ label: String(key) }),
  stars: ({ stars }) => ({ label: stars ? "★".repeat(stars) : "Non noté", rank: -(stars || 0) }),
  bars: ({ bars }) => ({
    label: bars ? `${bars} mesures` : "Mesures inconnues",
    rank: bars || LAST,
  }),
  parts: ({ parts }) => ({
    label: parts ? `${parts} parties` : "Parties inconnues",
    rank: parts || LAST,
  }),
  src: ({ src }) => ({ label: src || "Source inconnue" }),
  lvl: ({ lvl }) => {
    const symbol = LEVEL_SYMBOLS[lvl];
    const label = (symbol ? `${symbol} ` : "") + LEVEL_NAMES[lvl || 0];
    return { label, rank: -Math.max(0, lvl || 0) };
  },
  diff: ({ diff }) => ({
    label: diff ? DIFFICULTIES[diff] : "Difficulté non renseignée",
    rank: diff || LAST,
  }),
  pop: ({ pop }) => ({
    label: pop ? POPULARITIES[pop] : "Notoriété non renseignée",
    rank: pop ? POPULARITY_ORDER.indexOf(pop) : LAST,
  }),
  added: ({ added }) => ({ label: getMonthLabel(added), rank: -(added || 0) }),
  sty: ({ sty }) => named(sty, "🗺", "Style non renseigné"),
  comp: ({ comp }) => named(comp, "✍", "Compositeur non renseigné"),
  from: ({ from }) => named(from && `De ${from}`, "👥", "👤 Ajoutés par moi"),
};

const SINGLE_GROUP_LABELS = {
  added: "Du plus récent au plus ancien",
  oldest: "Du plus ancien au plus récent",
};

/** Un morceau joué dans plusieurs répertoires apparaît dans chacun. */
function listContextGroups({ ctx }, { contexts }) {
  const known = (ctx || []).filter((context) => contexts.includes(context));
  if (!known.length) return [{ label: NO_CONTEXT, rank: LAST }];
  return known.map((context) => ({ label: `🗂 ${context}` }));
}

function listGroupsOf(tune, grouping, sort, tools) {
  if (grouping === "ctx") return listContextGroups(tune, tools);
  if (grouping) return [GROUPS[grouping](tune, tools)];
  return [{ label: SINGLE_GROUP_LABELS[sort] || "Tous les morceaux" }];
}

/**
 * Rend `[{ label, tunes }]`, dans l'ordre d'affichage.
 * `tools` : `{ rankRhythm(rythme), contexts: répertoires connus }`.
 */
export function groupTunes(tunes, grouping, sort, tools) {
  const groups = new Map();
  for (const tune of tunes) {
    for (const { label, rank = 0 } of listGroupsOf(tune, grouping, sort, tools)) {
      const group = groups.get(label) ?? { label, rank, tunes: [] };
      group.rank = Math.min(group.rank, rank);
      group.tunes.push(tune);
      groups.set(label, group);
    }
  }
  return [...groups.values()].sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label));
}

const byNumber = (name, direction) => (a, b) => direction * ((a[name] || 0) - (b[name] || 0));
const SORTS = {
  oldest: byNumber("added", 1),
  added: byNumber("added", -1),
  stars: byNumber("stars", -1),
  lvl: byNumber("lvl", -1),
};

/** Trie un groupe. Avec un filtre de date, les derniers ajoutés viennent d'abord. */
export function sortTunes(tunes, { o: sort, d: addedSince }) {
  const compare = SORTS[sort === "title" && addedSince ? "added" : sort];
  return tunes.sort((a, b) => (compare ? compare(a, b) : 0) || a.title.localeCompare(b.title));
}
