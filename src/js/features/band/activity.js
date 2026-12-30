/** Fil du groupe : qui a retiré ou restauré quelque chose, lancé un sondage, retenu une date. */
import { getFirstName } from "./first-names.js";
import { formatTimeAgo } from "../../shared/dates.js";

import { createId, getMyPseudo } from "../../bridges/sharing.js";
import { last } from "../../shared/lists.js";
import { render } from "./templates.js";

const MAX_ENTRIES = 40;
const SHOWN_DURATION_MS = 14 * 24 * 3600 * 1000;

export const REMOVED = "x";
export const RESTORED = "r";
export const POLL_CREATED = "p";
export const DATE_CHOSEN = "d";
export const CREATED = "n";
export const VALIDATED = "v";
export const CHANGE_PROPOSED = "q";
export const CHANGE_ADOPTED = "w";
const GRID_PROPOSED = "g";
const GRID_ADOPTED = "h";
/** Sujet d'une ligne du fil qui n'est pas dans la corbeille. */
export const POLL = "p";
export const OPTION = "o";

const SENTENCES = {
  [REMOVED]: {
    c: "a retiré la chanson",
    s: "a retiré la suite",
    m: "a retiré le morceau",
    l: "a retiré la setlist",
  },
  [RESTORED]: {
    c: "a restauré la chanson",
    s: "a restauré la suite",
    m: "a restauré le morceau",
    l: "a restauré la setlist",
  },
  [POLL_CREATED]: { [POLL]: "a lancé un sondage de dates", [OPTION]: "a mis en option un concert" },
  [DATE_CHOSEN]: { [POLL]: "a retenu la date", [OPTION]: "a validé le concert du" },
  [CREATED]: { l: "a créé la setlist" },
  [VALIDATED]: { l: "a validé la setlist" },
  [CHANGE_PROPOSED]: { l: "a proposé un changement pour" },
  [CHANGE_ADOPTED]: { l: "a adopté un changement pour" },
  [GRID_PROPOSED]: describeGridChange("a proposé une correction de la grille de"),
  [GRID_ADOPTED]: describeGridChange("a accepté une correction de la grille de"),
};
/** Même phrase pour une chanson, une suite ou un morceau. */
function describeGridChange(sentence) {
  return { c: sentence, s: sentence, m: sentence };
}

/** Correction d'une grille (js/features/free-sheet/ownership/). */
export function logSheetChange(band, { isAdopted, ...change }) {
  logActivity(band, { action: isAdopted ? GRID_ADOPTED : GRID_PROPOSED, ...change });
}

/** `action` : l'une des constantes ci-dessus ; `binId` : élément de la corbeille concerné. */
export function logActivity(band, { action, kind, name, binId }) {
  const entry = { id: createId(), by: getMyPseudo() || "", at: new Date().toISOString() };
  Object.assign(entry, { a: action, k: kind, n: name, ...(binId && { b: binId }) });
  band.log = [...(Array.isArray(band.log) ? band.log : []), entry].slice(-MAX_ENTRIES);
}

/** Dernière nouvelle des deux dernières semaines. */
export const findLatestActivity = ({ log = [] }) =>
  last(log.filter(({ at }) => Date.now() - new Date(at) < SHOWN_DURATION_MS));

export function createActivityLine(entry) {
  const { content, refs } = render("activity-line");
  refs.icon.textContent = getIcon(entry);
  if (entry.by) refs.author.textContent = getFirstName(entry.by);
  else refs.author.remove();
  refs.sentence.textContent = SENTENCES[entry.a]?.[entry.k] || "";
  refs.name.textContent = entry.n;
  if (!entry.n) refs.quotedName.remove();
  refs.date.textContent = formatTimeAgo(entry.at);
  return { content, refs };
}

function getIcon({ a: action, k: kind }) {
  if (kind === POLL) return "📊";
  if (kind === OPTION) return "🎤";
  return (
    { [REMOVED]: "🗑", [RESTORED]: "↩", [GRID_PROPOSED]: "💡", [GRID_ADOPTED]: "🎸" }[action] || "📋"
  );
}
