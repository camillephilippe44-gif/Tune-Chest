/** Pont vers l'ancien code : brouillon de suite, bases de morceaux, lecture et grilles d'une suite. */
/* global DS, S */
/* global dbAllP, dbSearch, addFromDb,
   dsLoad, openFix, importCatalogue, abcNoCh, melBtn, abcvDef, abcvAll,
   play, RAbc, Recorder, KS, Grids */
import { getSetlists, getSongs, openTab, scrollToTop, stopPlayback, toElement } from "./legacy.js";
import { measureScore, readGridFromScore } from "./legacy-grids.js";

// Bases de morceaux et de disques
export async function hasTuneDatabase() {
  try {
    return (await dbAllP()).length > 0;
  } catch {
    return false;
  }
}
/** Cherche un titre ; `accepts` garde ou non chaque morceau trouvé. */
export const searchDatabase = (title, accepts) => dbSearch(title, "", accepts);
export const addDatabaseTune = (record) => addFromDb(record, false);
/** La discographie, ouverte depuis une suite, ne ramènera plus à elle. */
export function forgetDiscSearch() {
  Object.assign(DS, { back: 0, ar: null });
}
/** Disques de The Session : `Map` de `{ a: artiste, al: album }`. */
export const loadDiscs = () => dsLoad();
/** Ouvre la discographie sur un artiste, ou sur un disque. */
export function openDiscs({ artist, discKey = null }) {
  Object.assign(DS, { back: "sets", q: artist || "", ar: artist, k: discKey });
  stopPlayback();
  openTab("disco");
  scrollToTop();
}

// Répertoires (js/features/repertoires/) et pièces jointes
export const openRepertoireManager = () => window.openRepertoireManager();
/** Suit, dans les filtres des suites, un répertoire renommé ou supprimé. */
export const renameFilteredContext = (name, newName) => window.renameFilteredContext(name, newName);
/** Fichiers joints ; `owner` : « s: » suivi de la date de création de la suite. */
export const createSetAttachments = (set) => Recorder.createAttachments(`s:${set.t || set.name}`);

/** Éditeur de partition, pour un extrait qui n'est pas un morceau du catalogue. */
export const editExcerpt = ({ title, abc, onSave }) => openFix(null, { title, abc, onSave });
export const importReceived = (received) => importCatalogue(received);

// Accords et grilles
export const removeChords = (abc) => abcNoCh(abc);
/** Accords à jouer : ceux de la grille du morceau, sinon ceux écrits dans la partition. */
export function listChordEvents(tune, abc) {
  const grid = Grids.listGrids(tune).some(Grids.isFilled)
    ? Grids.listGrids(tune)[0]
    : readGridFromScore(abc);
  return (grid && Grids.listChordEvents(grid, measureScore(abc))) || [];
}
export const createGrid = (grid, textSize) => Grids.createBarGrid(grid, { textSize });
export const openGridEditor = (tuneId) => Grids.openGridEditor(tuneId);
/** Mesures de la partition, pour suivre la grille pendant la lecture. */
export const measureTune = ({ abc }) => measureScore(abc);
export const listGridEvents = (tune, score) =>
  Grids.listChordEvents(Grids.listGrids(tune)[0], score) || [];
export const clearGridCursor = (root) => Grids.clearCursor(root);
/** Montre la mesure et l'accord joués à cet instant du morceau. Rend la mesure. */
export const showGridCursor = (root, tune, score, time) =>
  Grids.showCursor(root, {
    grid: Grids.listGrids(tune)[0],
    score,
    time,
    partCount: tune.parts,
  }).element;

// Suites, pour l'onglet Répertoires (js/features/sets/)
export const showSets = () => window.vSets();
export const countSetBars = ({ ids }) => window.barsOf(ids);
export const listSetScores = (set) => window.setAbcs(set);
export const editSet = (index) => window.editSet(index);
export const shareSet = (index) => window.shareSet(index);

// Lecture
/** Joue les partitions à la suite. `accompaniment` : accords de chacune, à la place des siens. */
export const playAccompanied = (scores, accompaniment) =>
  play(scores, null, 0, accompaniment && { per: accompaniment });
/** Partition où l'on peut toucher une note pour jouer à partir d'elle. */
export function drawClickableScore(element, abc, { playedAbc = abc, padding = 0, wrap } = {}) {
  element.classList.add("clickable-score");
  element._pa = playedAbc;
  drawScore(element, abc, { padding, wrap, add_classes: true });
}
/** Suit la lecture : `follow` reçoit le numéro du morceau et le temps écoulé dedans, ou rien à l'arrêt. */
export function followPlayback(follow) {
  window.GHK = (position) => {
    if (position < 0) {
      follow(null);
      return;
    }
    const starts = window.PLO || [];
    const index = Math.max(
      0,
      starts.reduce((found, start, candidate) => (start <= position ? candidate : found), 0),
    );
    follow({ index, time: position - (starts[index] || 0) });
  };
}
export function stopFollowing() {
  window.GHK = null;
}

// Plein écran
export const createMelodyButton = () => toElement(melBtn());
/** `abc` ou `sc` (partition) : l'affichage choisi dans les réglages. */
export const getDefaultScoreView = () => abcvDef();
export const applyScoreView = (root) => abcvAll(root);
/** Dessine une partition ; illisible, elle laisse la zone vide. */
export function drawScore(element, abc, { padding = 0, sidePadding = padding, ...options } = {}) {
  const paddings = {
    paddingtop: padding,
    paddingbottom: padding,
    paddingleft: sidePadding,
    paddingright: sidePadding,
  };
  try {
    RAbc(element, abc, { responsive: "resize", ...(sidePadding && paddings), ...options });
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

// Export
/** Setlists, chansons et programmes de ceilidh, prêts à écrire dans une sauvegarde. */
export function packCollections() {
  return {
    setlists: getSetlists().map((setlist) => window.slPack(setlist)),
    songs: getSongs().map((song) => ({
      title: song.title,
      sub: song.sub || "",
      ty: song.ty || "",
      r: song.r || "",
      ctx: song.ctx || [],
      ltx: song.ltx || "",
      ...window.lyP(song),
      lnk: song.lnk || undefined,
      notes: song.notes || undefined,
    })),
    kelly: KS().map(packCeilidh),
  };
}
function packCeilidh(program) {
  const copy = JSON.parse(JSON.stringify(program));
  const items = (copy.sets || [])
    .flatMap(({ figs }) => figs || [])
    .flatMap((figure) => figure.items);
  for (const item of items) if (item) item.id = String(item.id);
  return copy;
}
export const getSetId = (set) => window.slUid(set);
/** Reprise des répertoires des suites dans leurs morceaux : faite une seule fois par profil. */
export const needsContextMigration = () => !S.ctxmig;
export function markContextMigrationDone() {
  S.ctxmig = 1;
}
