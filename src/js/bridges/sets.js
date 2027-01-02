/** Brouillon de suite, bases de morceaux, lecture et grilles d'une suite. */
import { app } from "./registry.js";
import { getData, getSetlists, getSongs, openTab, scrollToTop, stopPlayback } from "./common.js";
import { removeWrittenChords } from "../shared/music/written-chords.js";
import { followPlayback as follow, getScoreStarts, play } from "../shared/playback/player.js";
import { rememberDrawnScore } from "../shared/score-view/drawn-scores.js";
export { createMelodyButton } from "../shared/playback/buttons.js";
export {
  applyScoreViews as applyScoreView,
  getDefaultView as getDefaultScoreView,
} from "../shared/score-view/view-mode.js";

/** Menu en bas de l'écran : `actions` : `[{ label, detail, action }]`. */
export const openActionSheet = (title, actions) => app.grids.openActionSheet(title, actions);

// Bases de morceaux et de disques
export async function hasTuneDatabase() {
  try {
    return (await app.databases.loadAllTunes()).length > 0;
  } catch {
    return false;
  }
}
/** Cherche un titre ; `options` : `{ accepts, isWantedKey }`, voir databases/search/engine.js. */
export const searchDatabase = (title, options) => app.databases.search(title, options);
/** Texte et bouton pour télécharger The Session ; `onDone` : une fois la base arrivée. */
export const createDatabaseDownload = (onDone) =>
  app.databases.createDownload("missing-database", onDone);
export const addDatabaseTune = (record) => app.databases.addRecord(record);
/** La discographie, ouverte depuis une suite, ne ramènera plus à elle. */
export const forgetDiscSearch = () => app.databases.forgetOrigin();
/** Disques de The Session : `[{ key, artist, title }]`. */
export const loadDiscs = async () => [...(await app.databases.loadAlbums()).albums.values()];
/** Ouvre la discographie sur un artiste, ou sur un disque. */
export const openDiscs = ({ artist, discKey }) =>
  app.databases.openDiscs({ artist, discKey, origin: "sets" });

// Répertoires (js/features/repertoires/) et pièces jointes
export const openRepertoireManager = () => app.openRepertoireManager();
/** Suit, dans les filtres des suites, un répertoire renommé ou supprimé. */
export const renameFilteredContext = (name, newName) => app.renameFilteredContext(name, newName);
/** Fichiers joints ; `owner` : « s: » suivi de la date de création de la suite. */
export const createSetAttachments = (set) =>
  app.recorder.createAttachments(`s:${set.t || set.name}`);

/** Éditeur de partition, pour un extrait qui n'est pas un morceau du catalogue. */
export const editExcerpt = ({ title, abc, onSave }) =>
  app.openScoreEditor(null, { title, abc, onSave });
export const importReceived = (received) => app.importCatalogue(received);

// Mes feuilles libres
/** Choisir ma partition ou ma grille libre sur une suite. `options` : `{ title, onClose }`. */
export const chooseMySheet = (key, options) => app.chooseMySheet(key, options);

// Accords et grilles
export const removeChords = (abc) => removeWrittenChords(abc);
/** Accords à jouer : ceux de la grille du morceau, sinon ceux écrits dans la partition. */
export function listChordEvents(tune, abc) {
  const grid = app.grids.listGrids(tune).some(app.grids.isFilled)
    ? app.grids.listGrids(tune)[0]
    : app.grids.readGridFromScore(abc);
  return (grid && app.grids.listChordEvents(grid, app.grids.measureScore(abc))) || [];
}
export const createGrid = (grid, textSize) => app.grids.createBarGrid(grid, { textSize });
export const openGridEditor = (tuneId) => app.grids.openGridEditor(tuneId);
/** Mesures de la partition, pour suivre la grille pendant la lecture. */
export const measureTune = ({ abc }) => app.grids.measureScore(abc);
export const listGridEvents = (tune, score) =>
  app.grids.listChordEvents(app.grids.listGrids(tune)[0], score) || [];
export const clearGridCursor = (root) => app.grids.clearCursor(root);
/** Montre la mesure et l'accord joués à cet instant du morceau. Rend la mesure. */
export const showGridCursor = (root, tune, score, time) =>
  app.grids.showCursor(root, {
    grid: app.grids.listGrids(tune)[0],
    score,
    time,
    partCount: tune.parts,
  }).element;

/** Mes suites, ou celles d'un musicien auquel je suis abonné (js/features/musicians/). */
export const createSubscriptionBar = () => app.createSubscriptionBar();

// Suites, pour l'onglet Répertoires (js/features/sets/)
export const showSets = () => app.showSetsScreen();
export const countSetBars = ({ ids }) => app.countSetBars(ids);
export const listSetScores = (set) => app.listSetScores(set);
export const editSet = (index) => app.editSet(index);
export const shareSet = (index) => app.shareSet(index);

// Lecture
/** Joue les partitions à la suite. `accompaniment` : accords de chacune, à la place des siens. */
export const playAccompanied = (scores, accompaniment) =>
  play({ scores, chordsByScore: accompaniment || null });
/** Ouvre « S'entraîner » ; `pieces` : `[{ tune, abc, lastAbc, speed, onSpeed }]`. */
export const openTraining = (title, pieces) => app.training.openPieces(title, pieces);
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
    app.drawScore(element, abc, { responsive: "resize", ...(sidePadding && paddings), ...options });
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

// Export
/** Setlists, chansons et programmes de ceilidh, prêts à écrire dans une sauvegarde. */
export function packCollections() {
  return {
    setlists: getSetlists().map((setlist) => app.packSetlist(setlist)),
    songs: getSongs().map((song) => ({
      title: song.title,
      sub: song.sub || "",
      ty: song.ty || "",
      r: song.r || "",
      ctx: song.ctx || [],
      ltx: song.ltx || "",
      ...app.copySongDetails(song),
      lnk: song.lnk || undefined,
      notes: song.notes || undefined,
    })),
    kelly: app.listCeilidhPrograms().map(packCeilidh),
    // Morceaux gardés seulement dans Céilí (js/shared/ceilidh-tunes.js)
    ktunes: getData().ktunes?.length ? getData().ktunes : undefined,
    // Répertoires de groupe (js/shared/ceilidh-groups.js), sans leur partage
    kreps: getData().kreps?.map(({ sh: sharing, shb: base, jn: isJoined, ...rep }) => rep),
  };
}
function packCeilidh(program) {
  const copy = JSON.parse(JSON.stringify(program));
  const items = (copy.sets || [])
    .flatMap(({ figs }) => figs || [])
    .flatMap((figure) => figure.items);
  for (const item of items) if (item?.id != null) item.id = String(item.id);
  return copy;
}
export const getSetId = (set) => app.ensureUid(set);
/** Reprise des répertoires des suites dans leurs morceaux : faite une seule fois par profil. */
export const needsContextMigration = () => !getData().ctxmig;
export function markContextMigrationDone() {
  getData().ctxmig = 1;
}
