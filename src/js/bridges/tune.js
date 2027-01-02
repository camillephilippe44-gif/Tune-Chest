/** Partition affichée, versions, grille et lecture d'un morceau. */
import { app } from "./registry.js";
import { isFreeGridFavorite } from "../shared/free-grids.js";
import { openGrid } from "./grids.js";
import { countPartsAndBars } from "../core/tunes/measure-tune.js";
import { readTunes } from "../core/tunes/read-tunes.js";
import { getTuneKey, normalizeTitle } from "../core/tunes/titles.js";
import { fetchSharedCatalogues } from "../services/shared-catalogues.js";
import { findTune, getFullName } from "./common.js";
import { isPlayingButton } from "../shared/playback/play-button.js";
import { play, setPlaybackSpeed, stopPlayback } from "../shared/playback/player.js";
import { prepareTiming } from "../shared/score-view/abcjs-timing.js";
import { startPartsOnNewLine } from "../shared/abc/parts.js";
import { showCardParts } from "../shared/score-view/card-parts.js";
import { ABC, getDefaultView, getScoreView } from "../shared/score-view/view-mode.js";

export { rankRhythm } from "../core/rhythms.js";
export { normalizeKey } from "../core/tunes/read-tunes.js";
export { matchesQuery } from "../core/tunes/titles.js";
export { createCountInButton as getCountInButton } from "../shared/playback/buttons.js";
export { createTempoControl } from "../shared/playback/rhythm-tempo.js";
export { findTouchedTime } from "../shared/playback/touched-note.js";

// Partition
export const getShownAbc = (tune) => app.versions.getShownAbc(tune);
export const getPlayableAbc = (tune) => app.muteChords(tune, app.versions.getShownAbc(tune));
/** Premières mesures d'une partition. */
/** Joue les deux premières mesures de chaque morceau, avec un court silence entre eux. */
export const playOpenings = (tunes) => app.playOpenings(tunes);
export const getOpeningBars = (abc) => app.takeOpening(abc);
export const getOpeningAbc = (tune) => app.takeOpening(getPlayableAbc(tune));
export const getTablatureLegend = () => app.tablature.createLegend();
export const isTablatureOnly = () => app.tablature.isTablatureOnly();
/** Vrai si un accompagnement peut être joué : accords écrits dans la partition, ou grille. */
export const hasAccompaniment = (tune) =>
  app.hasWrittenChords(app.versions.getShownAbc(tune)) ||
  app.grids.listGrids(tune).some(app.grids.isFilled);
export const hasGrid = (tune) => app.grids.listGrids(tune).some(app.grids.isFilled);
export const countFullGrids = (tune) => app.grids.listGrids(tune).filter(app.grids.isFilled).length;
export const hasFreeSheet = (tune) => app.hasFreeSheet(tune);

/** Dessine une partition et rend l'objet d'abcjs, prêt à être suivi pendant la lecture. */
export function renderPlayableScore(element, abc, options = {}) {
  const [visual] = app.drawScore(element, abc, {
    responsive: "resize",
    add_classes: true,
    ...options,
  });
  prepareTiming(visual);
  return visual;
}
/** Dessin de la partition de la carte ouverte, pour y suivre la lecture. */
let openScore = null;
/** Partition de la carte ouverte : accords de la grille et tablature choisie compris. */
export function renderOpenScore(element, tune) {
  // Fins de ligne de Windows : abcjs les compte autrement, les accolades se décaleraient.
  const shown = app.grids.getDisplayedAbc(tune).replace(/\r\n?/g, "\n");
  // Annotée sur des lignes coupées à chaque partie : elles le restent, le stylet suit leur place.
  const lines = app.ink.hasCutLines(tune) ? startPartsOnNewLine(shown) : shown;
  const abc = app.tablature.addButtonNumbers(lines);
  openScore = renderPlayableScore(element, abc, app.tablature.getOptions());
  showCardParts(element, openScore, abc);
  return openScore;
}
export function forgetOpenScore() {
  openScore = null;
}
/** Aperçu des premières mesures. */
export function renderPreview(element, abc) {
  const wrap = { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 };
  const padding = { paddingtop: 2, paddingbottom: 2, paddingleft: 2, paddingright: 2 };
  app.drawScore(element, abc, { responsive: "resize", ...padding, wrap });
}

// Lecture. Un bouton marqué `data-pl="1"` est remis à son texte `data-l` par `stopPlayback`.
export function togglePlayback(button, playingLabel, start) {
  const wasPlaying = isPlayingButton(button);
  stopPlayback();
  if (wasPlaying) return;
  start();
  button.textContent = playingLabel;
  button.dataset.pl = "1";
}
export const playPreview = (tune) => {
  const abc = getPlayableAbc(tune);
  play({ scores: [abc], chords: app.listTuneChords(tune, abc) });
};
export const playOpenTune = (tune) => {
  const abc = getPlayableAbc(tune);
  play({ scores: [abc], visual: openScore, chords: app.listTuneChords(tune, abc), repeats: 3 });
};
/** Comme `playOpenTune`, à partir de la note touchée : les mêmes accords. */
export function playFromTime(tune, visual, time) {
  const abc = getPlayableAbc(tune);
  play({ scores: [abc], visual, start: time, chords: app.listTuneChords(tune, abc), repeats: 3 });
}
export const playScore = (tune, visual) => play({ scores: [getPlayableAbc(tune)], visual });
/** Joue une partition en suivant les notes sur `visual`, son dessin. */
export const playWithCursor = (abc, visual) => play({ scores: [abc], visual });

// Entraînement
export const openTraining = (tune) => app.training.openTune(tune);
export { setPlaybackSpeed };

// Versions
/** Cartes « un ami a modifié sa version » du morceau. */
export const createVersionUpdates = (tune) => app.friendUpdates.createCards(tune);
export const countVersionUpdates = (tune) => app.friendUpdates.count(tune);
export const getShownVersion = (id) => app.versions.getShownIndex(id);
export const setShownVersion = (id, index) => app.versions.showVersion(id, index);
export const makeFavoriteVersion = (tune, index) => app.versions.makeFavorite(tune, index);

// Présentation
export { getRhythmColor } from "../shared/music/rhythms.js";
/** Annoter au stylet : la partition de la carte, ou celle de l'éditeur. */
export const isAnnotating = (tune) => app.ink.isAnnotating(tune.id);
export const toggleAnnotation = (tune) => app.ink.toggleCard(tune.id);
export const toggleEditorAnnotation = (tuneId) => app.ink.toggleEditor(tuneId);
export const createAttachments = (tune) => app.recorder.createAttachments(`t:${tune.id}`);
/** Suites et enregistrements où l'on retrouve le morceau, cherchés après l'affichage. */
export function fillTuneTraces(id) {
  app.databases.showNeighbours(findTune(id));
  const recordings = document.querySelector(`.trx[data-trx="${id}"]`);
  if (recordings) app.recorder.fillTunePanel(recordings, id);
}
/** Styles et origines (Donegal, Clare…) proposés, et présence de l'un d'eux dans un morceau. */
export const listStyles = () => app.listStyles();
export const hasStyle = (tune, style) => app.hasStyle(tune, style);
export const getSetCategoryLabel = (set) => app.getSetCategoryLabel(app.getSetCategory(set));

// Modifier
export const parseTune = (abc) => readTunes(abc, app.grids.readGridFromScore)[0];
export const rememberSessionId = (tune) => {
  if (!tune.tsid) tune.tsid = app.databases.findSessionId(tune) || tune.tsid;
};
/** Numéro du morceau sur The Session, cherché dans la base ; `null` s'il est inconnu. */
export const loadSessionId = (tune) => app.databases.loadSessionId(tune);
export const recomputeStats = (tune) => Object.assign(tune, countPartsAndBars(tune.abc));
/** Compte les suppressions voulues, pour que la synchro ne les prenne pas pour une perte. */
export const declareDeletions = (count) => app.deviceSync.declareDeletions(count);

// Vidéos (js/features/videos/)
/** Garde un lien YouTube dans mes vidéos, et l'ouvre pour le travailler. */
export const practiseOnline = (url, name) => app.videos.practiseOnline(url, name);

// Fenêtres
/** Corrige la partition d'un de mes morceaux ; `onSaved` : une fois enregistrée. */
export const editTuneScore = (id, onSaved) => app.openScoreEditor(id, null, onSaved);
/** Ouvre l'éditeur ; `card` : si elle affiche l'ABC, l'éditeur s'ouvre sur l'ABC. */
export function editScore(id, card) {
  const editor = card.querySelector(".abcvE");
  const showsAbc = (editor ? getScoreView(editor) : getDefaultView()) === ABC;
  app.openScoreEditor(id);
  if (showsAbc) document.querySelector('.score-editor [data-action="editText"]')?.click();
}
/** Avec les accords affichés sur la fiche : écrits, ou ceux de la grille. */
export const printTune = (tune) =>
  app.openPrintDialog(String(tune.id), app.grids.getDisplayedAbc(tune));
export const openFullScore = (id) => app.openFullScore(id);

// Diagrammes d'accords sur la partition : même réglage que le plein écran
export const areDiagramsOnTop = () => app.scoreDiagrams.isOnTop();
export const showDiagramsOnTop = (isShown) => app.scoreDiagrams.showOnTop(isShown);
export const openScoreWithDiagrams = (id) => app.scoreDiagrams.openFullScore(id);
export const createScoreDiagrams = (tune) =>
  app.scoreDiagrams.createList(tune, app.grids.getDisplayedAbc(tune));
/** Ma partition libre sur ce morceau. `options` : `{ title, onClose }`. */
export const openMySheet = (key, part, options) => app.openMySheet(key, part, options);
/** Ma grille préférée ; s'il n'y en a aucune, le choix : en mesures ou libre. */
export function openTuneGrid(tune, onChange) {
  const isFree = isFreeGridFavorite(tune) || (!hasGrid(tune) && app.hasFreeSheet(tune));
  if (!isFree && !hasGrid(tune)) {
    app.chooseGridKind(tune, { onClose: onChange });
    return;
  }
  openGrid(tune, { isFree, index: 0 }, onChange);
}
export const writeScoreOnGrid = (id) => app.grids.writeScoreOnGrid(id);
export const linkGridToTune = (id) => app.grids.linkGridToTune(id);
/** Versions d'un titre sur The Session : `{ versions: [{ abc, key }], isLoaded }`. */
export const loadSessionVersions = (tune) => app.databases.loadSessionVersions(tune);
export const openSessionVersions = (id) => app.databases.openSessionVersions(id);
export const openFriendVersions = (id) => app.otherVersions.openVersions(id);
export const openFriendGrids = (id) => app.otherVersions.openGrids(id);

// Catalogues des amis
/** Catalogues partagés : `[{ userId, name, pseudo, tunes }]`. */
export async function fetchFriendCatalogs() {
  const catalogs = await fetchSharedCatalogues();
  return catalogs.map(({ user_id: userId, pseudo, data }) => ({
    userId,
    pseudo,
    name: getFullName(userId) || pseudo || "?",
    tunes: data?.tunes || [],
  }));
}
export const isSameTune = (tune, other) =>
  getTuneKey(tune) === getTuneKey(other) ||
  normalizeTitle(tune.title) === normalizeTitle(other.title);
