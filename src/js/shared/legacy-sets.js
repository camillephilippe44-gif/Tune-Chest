/** Pont vers l'ancien code : brouillon de suite, bases de morceaux, lecture et grilles d'une suite. */
/* global Databases, openFix, importCatalogue, RAbc, Recorder, KS, Grids */
import { getData, getSetlists, getSongs, openTab, scrollToTop, stopPlayback } from "./legacy.js";
import { removeWrittenChords } from "./music/written-chords.js";
import { followPlayback as follow, getScoreStarts, play } from "./playback/player.js";
import { rememberDrawnScore } from "./score-view/drawn-scores.js";
export { createMelodyButton } from "./playback/buttons.js";
export {
  applyScoreViews as applyScoreView,
  getDefaultView as getDefaultScoreView,
} from "./score-view/view-mode.js";

// Bases de morceaux et de disques
export async function hasTuneDatabase() {
  try {
    return (await Databases.loadAllTunes()).length > 0;
  } catch {
    return false;
  }
}
/** Cherche un titre ; `accepts` garde ou non chaque morceau trouvé. */
export const searchDatabase = (title, accepts) => Databases.search(title, accepts);
export const addDatabaseTune = (record) => Databases.addRecord(record, false);
/** La discographie, ouverte depuis une suite, ne ramènera plus à elle. */
export const forgetDiscSearch = () => Databases.forgetOrigin();
/** Disques de The Session : `[{ key, artist, title }]`. */
export const loadDiscs = async () => [...(await Databases.loadAlbums()).albums.values()];
/** Ouvre la discographie sur un artiste, ou sur un disque. */
export const openDiscs = ({ artist, discKey }) =>
  Databases.openDiscs({ artist, discKey, origin: "sets" });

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
export const removeChords = (abc) => removeWrittenChords(abc);
/** Accords à jouer : ceux de la grille du morceau, sinon ceux écrits dans la partition. */
export function listChordEvents(tune, abc) {
  const grid = Grids.listGrids(tune).some(Grids.isFilled)
    ? Grids.listGrids(tune)[0]
    : Grids.readGridFromScore(abc);
  return (grid && Grids.listChordEvents(grid, Grids.measureScore(abc))) || [];
}
export const createGrid = (grid, textSize) => Grids.createBarGrid(grid, { textSize });
export const openGridEditor = (tuneId) => Grids.openGridEditor(tuneId);
/** Mesures de la partition, pour suivre la grille pendant la lecture. */
export const measureTune = ({ abc }) => Grids.measureScore(abc);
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
  play({ scores, chordsByScore: accompaniment || null });
/** Partition où l'on peut toucher une note pour jouer à partir d'elle. */
export function drawClickableScore(element, abc, { playedAbc = abc, padding = 0, wrap } = {}) {
  element.classList.add("clickable-score");
  rememberDrawnScore(element, { playedAbc });
  drawScore(element, abc, { padding, wrap, add_classes: true });
}
/** Suit la lecture : `onMove` reçoit le numéro du morceau et le temps écoulé dedans, ou rien à l'arrêt. */
export function followPlayback(onMove) {
  follow((position) => {
    if (position < 0) {
      onMove(null);
      return;
    }
    const starts = getScoreStarts();
    const index = Math.max(
      0,
      starts.reduce((found, start, candidate) => (start <= position ? candidate : found), 0),
    );
    onMove({ index, time: position - (starts[index] || 0) });
  });
}
export function stopFollowing() {
  follow(null);
}

// Plein écran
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
export const needsContextMigration = () => !getData().ctxmig;
export function markContextMigrationDone() {
  getData().ctxmig = 1;
}
