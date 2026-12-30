/** Import des morceaux : reconnaît ceux qu'on a déjà, et applique les choix en cas de conflit. */
import { createTuneId } from "../../core/tunes/tune-id.js";
import {
  displayTitle,
  getData,
  getGrids,
  getTunes,
  gridKey,
  normalizeTitle,
  setGrids,
} from "../../bridges/common.js";
import { normalizeAbc } from "../../shared/music/abc-text.js";
import { cleanSource } from "../../shared/version-source/version-source.js";
import { addVersion } from "../../shared/music/versions.js";

const CEILIDH_STYLE = "Céilí";

/** Choix possibles pour un morceau en conflit. */
export const KEEP = "keep";
export const REPLACE = "replace";
export const ADD_VERSION = "alt";
export const KEEP_BOTH = "both";

/** Morceau reçu, avec tous les champs attendus par l'appli et un nouveau numéro. */
export function toTune(raw, from) {
  const hasGrid = Array.isArray(raw.grid?.m);
  return {
    id: createTuneId(),
    title: displayTitle(raw.title || "Sans titre"),
    rhythm: raw.rhythm || "?",
    key: raw.key || "?",
    pk: Array.isArray(raw.pk) && raw.pk.some(Boolean) ? raw.pk : undefined,
    abc: raw.abc || "",
    parts: raw.parts || 0,
    bars: raw.bars || 0,
    src: raw.src || "",
    stars: raw.stars || 0,
    lvl: raw.lvl || 0,
    pop: raw.pop || 0,
    diff: raw.diff || 0,
    sty: cleanStyles(raw.sty),
    kl: Boolean(raw.kl) || String(raw.sty || "").includes(CEILIDH_STYLE),
    comp: raw.comp || "",
    grid: hasGrid ? raw.grid : undefined,
    galt: Array.isArray(raw.galt) && raw.grid ? raw.galt.filter(isGrid) : undefined,
    // L'avancement d'un autre musicien n'est pas le mien.
    wip: !from && Boolean(raw.wip),
    av: (!from && raw.av) || undefined,
    note: raw.note || "",
    added: raw.added || 0,
    learn: Boolean(raw.learn),
    ctx: Array.isArray(raw.ctx) ? raw.ctx : [],
    alts: Array.isArray(raw.alts) && raw.alts.length ? raw.alts : undefined,
    vlbl: raw.vlbl || undefined,
    from: from || raw.from || undefined,
    fa: from && raw.abc ? normalizeAbc(raw.abc) : raw.fa || undefined,
    hist: raw.hist || undefined,
    vs: cleanSource(raw.vs),
  };
}

const isGrid = (grid) => Array.isArray(grid?.m);

/** « Céilí » était autrefois un style ; c'est maintenant une case à part (`kl`). */
const cleanStyles = (styles) =>
  String(styles || "")
    .split(/\s*,\s*/)
    .filter((style) => style && style !== CEILIDH_STYLE)
    .join(", ");

/** Deux morceaux ont la même signature s'ils ont même titre, même tonalité et mêmes notes. */
function signatureOf(tune) {
  const notes = (tune.abc || "").replace(/^[XI]:.*$/gm, "").replace(/\s+/g, "");
  return normalizeTitle(tune.title) + tune.key + notes;
}

const indexBySignature = () => new Map(getTunes().map((tune) => [signatureOf(tune), tune]));

/** Par titre ; s'il y en a plusieurs, le premier que l'on connaît plutôt qu'un « à apprendre ». */
function indexByTitle() {
  const index = new Map();
  for (const tune of getTunes()) {
    const title = normalizeTitle(tune.title);
    const other = index.get(title);
    if (!other || (other.learn && !tune.learn)) index.set(title, tune);
  }
  return index;
}

/**
 * Morceaux reçus pour lesquels il faut demander : `[{ index, mine, received, kind }]`.
 * `kind` : "grid" (même partition, autre grille) ou "version" (même titre, autre partition).
 */
export function findConflicts({ tunes, from }) {
  const bySignature = indexBySignature();
  const byTitle = indexByTitle();
  const conflicts = [];
  tunes.forEach((raw, index) => {
    const received = toTune(raw, from);
    const same = bySignature.get(signatureOf(received));
    if (same) {
      const hasNewGrid = getGrids(same).length && findNewGrids(same, received).length;
      if (hasNewGrid) conflicts.push({ index, mine: same, received, kind: "grid" });
      return;
    }
    const mine = byTitle.get(normalizeTitle(received.title));
    if (mine) conflicts.push({ index, mine, received, kind: "version" });
  });
  return conflicts;
}

/** Morceaux reçus qui s'ajouteraient aux miens, sans rien demander : `[{ index, title, learn }]`. */
export function findNewTunes({ tunes, from }, conflicts) {
  const known = new Set(indexBySignature().keys());
  const inConflict = new Set(conflicts.map(({ index }) => index));
  return tunes.flatMap((raw, index) => {
    const received = toTune(raw, from);
    const signature = signatureOf(received);
    if (inConflict.has(index) || known.has(signature)) return [];
    known.add(signature);
    return [{ index, title: received.title, learn: received.learn }];
  });
}

/**
 * `learning` : `{ position du morceau reçu: à apprendre ou non }` ; `isToLearn` : tous le sont.
 * Rend les comptes, et la table « numéro reçu → numéro chez moi » pour les suites.
 */
export function importTunes(options, conflicts, choices) {
  const { tunes, from, isDraft, isToLearn, learning = {} } = options;
  const bySignature = indexBySignature();
  const conflictAt = new Map(conflicts.map((conflict) => [conflict.index, conflict]));
  const counts = { added: 0, toLearn: 0, versions: 0, updated: 0, alreadyThere: 0 };
  const tuneIds = {};

  tunes.forEach((raw, index) => {
    const received = toTune(raw, from);
    const signature = signatureOf(received);
    const conflict = conflictAt.get(index);
    const choice = choices[index] || KEEP;
    addContexts(received.ctx);

    const same = bySignature.get(signature);
    if (same) {
      tuneIds[raw.id] = same.id;
      counts[mergeSameTune(same, received, from, conflict ? choice : KEEP)] += 1;
    } else if (conflict && choice !== KEEP_BOTH) {
      tuneIds[raw.id] = conflict.mine.id;
      counts[mergeOtherVersion(conflict.mine, received, from, choice)] += 1;
    } else {
      signGrids(getGrids(received), from);
      if (isDraft) received.draft = 1;
      received.learn = isToLearn || (learning[index] ?? received.learn);
      if (received.learn) received.lvl = 0;
      getTunes().push(received);
      bySignature.set(signature, received);
      tuneIds[raw.id] = received.id;
      counts.added += 1;
      if (received.learn) counts.toLearn += 1;
    }
  });
  return { counts, tuneIds };
}

export function addContexts(contexts) {
  const known = getData().ctx;
  for (const context of contexts || []) if (!known.includes(context)) known.push(context);
}

/** Même partition : complète les informations manquantes et la grille. Rend le compte à augmenter. */
function mergeSameTune(mine, received, from, choice) {
  mine.ctx = [...new Set([...(mine.ctx || []), ...received.ctx])];
  if (received.sty && !mine.sty) mine.sty = received.sty;
  if (received.kl) mine.kl = true;
  if (received.comp && !mine.comp) mine.comp = received.comp;
  if (received.vs) mine.vs ||= received.vs;

  const myGrids = getGrids(mine);
  const newGrids = findNewGrids(mine, received);
  signGrids(newGrids, from);
  if (!newGrids.length) return "alreadyThere";
  if (!myGrids.length || choice === REPLACE) setGrids(mine, getGrids(received));
  else if (choice === ADD_VERSION) setGrids(mine, [...myGrids, ...newGrids]);
  else return "alreadyThere";
  return "updated";
}

/** Même titre, autre partition. Rend le compte à augmenter. */
function mergeOtherVersion(mine, received, from, choice) {
  if (choice === REPLACE) {
    replaceVersion(mine, received);
    return "updated";
  }
  if (choice !== ADD_VERSION || !addVersion(mine, received, from)) return "alreadyThere";
  const newGrids = findNewGrids(mine, received);
  signGrids(newGrids, from);
  if (newGrids.length) setGrids(mine, [...getGrids(mine), ...newGrids]);
  return "versions";
}

function replaceVersion(mine, received) {
  mine.abc = received.abc;
  mine.key = received.key;
  mine.pk = received.pk;
  mine.vs = received.vs;
  if (received.rhythm !== "?") mine.rhythm = received.rhythm;
  for (const field of ["parts", "bars", "src", "sty", "comp"]) {
    if (received[field]) mine[field] = received[field];
  }
  const grids = getGrids(received);
  if (grids.length) setGrids(mine, [...grids, ...findNewGrids(received, mine)]);
}

/** Grilles de `other` que `tune` n'a pas. */
function findNewGrids(tune, other) {
  const known = new Set(getGrids(tune).map(gridKey));
  return getGrids(other).filter((grid) => !known.has(gridKey(grid)));
}

function signGrids(grids, from) {
  if (!from) return;
  for (const grid of grids) grid.from ||= from;
}
