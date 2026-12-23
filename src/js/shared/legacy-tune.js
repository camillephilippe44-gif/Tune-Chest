/** Pont vers l'ancien code : partition affichée, versions, grille et lecture d'un morceau. */
/* global Versions, pAbc, Tablature, first4, hasAcc, Grids, tzHas,
   gAccEvs, FriendUpdates, Training, Ink, DeviceSync,
   openFix, openPrint, gPick, scoreFull, Databases, OtherVersions,
   Recorder, RAbc, setCat, catLbl, hasSty, styList */
import { countPartsAndBars } from "../core/tunes/measure-tune.js";
import { readTunes } from "../core/tunes/read-tunes.js";
import { getTuneKey, normalizeTitle } from "../core/tunes/titles.js";
import { fetchSharedCatalogues } from "../services/shared-catalogues.js";
import { findTune, getFullName } from "./legacy.js";
import { isPlayingButton } from "./playback/play-button.js";
import { followPlayback as follow, getFollower, play, stopPlayback } from "./playback/player.js";
import { prepareTiming } from "./score-view/abcjs-timing.js";
import { ABC, getDefaultView, getScoreView } from "./score-view/view-mode.js";

export { rankRhythm } from "../core/rhythms.js";
export { normalizeKey } from "../core/tunes/read-tunes.js";
export { matchesQuery } from "../core/tunes/titles.js";
export { createCountInButton as getCountInButton } from "./playback/buttons.js";
export { getTempo as getBeatsPerMinute, setTempo as applyTempo } from "./playback/settings.js";
export { findTouchedTime } from "./playback/touched-note.js";

// Partition
export const getShownAbc = (tune) => Versions.getShownAbc(tune);
export const getPlayableAbc = (tune) => pAbc(tune, Versions.getShownAbc(tune));
/** Premières mesures d'une partition. */
export const getOpeningBars = (abc) => first4(abc);
export const getOpeningAbc = (tune) => first4(getPlayableAbc(tune));
export const getTablatureLegend = () => Tablature.createLegend();
export const isTablatureOnly = () => Tablature.isTablatureOnly();
/** Vrai si un accompagnement peut être joué : accords écrits dans la partition, ou grille. */
export const hasAccompaniment = (tune) =>
  hasAcc(Versions.getShownAbc(tune)) || Grids.listGrids(tune).some(Grids.isFilled);
export const hasGrid = (tune) => Grids.listGrids(tune).some(Grids.isFilled);
export const countFullGrids = (tune) => Grids.listGrids(tune).filter(Grids.isFilled).length;
export const hasFreeSheet = (tune) => tzHas(tune);

/** Dessine une partition et rend l'objet d'abcjs, prêt à être suivi pendant la lecture. */
export function renderPlayableScore(element, abc, options = {}) {
  const [visual] = RAbc(element, abc, { responsive: "resize", add_classes: true, ...options });
  prepareTiming(visual);
  return visual;
}
/** Dessin de la partition de la carte ouverte, pour y suivre la lecture. */
let openScore = null;
/** Partition de la carte ouverte : accords de la grille et tablature choisie compris. */
export function renderOpenScore(element, tune) {
  const abc = Tablature.addButtonNumbers(Grids.getDisplayedAbc(tune));
  openScore = renderPlayableScore(element, abc, Tablature.getOptions());
  return openScore;
}
export function forgetOpenScore() {
  openScore = null;
}
/** Aperçu des premières mesures. */
export function renderPreview(element, abc) {
  const wrap = { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 };
  const padding = { paddingtop: 2, paddingbottom: 2, paddingleft: 2, paddingright: 2 };
  RAbc(element, abc, { responsive: "resize", ...padding, wrap });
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
  play({ scores: [abc], chords: gAccEvs(tune, abc) });
};
export const playOpenTune = (tune) => {
  const abc = getPlayableAbc(tune);
  play({ scores: [abc], visual: openScore, chords: gAccEvs(tune, abc), repeats: 3 });
};
export const playFromTime = (tune, visual, time) =>
  play({ scores: [getPlayableAbc(tune)], visual, start: time, repeats: 3 });
export const playScore = (tune, visual) => play({ scores: [getPlayableAbc(tune)], visual });
/** Joue une partition en suivant les notes sur `visual`, son dessin. */
export const playWithCursor = (abc, visual) => play({ scores: [abc], visual });

// Entraînement
export const isTraining = (tune) => Training.isOpen(tune);
export const toggleTraining = (tune) => Training.toggle(tune);
/** `getTempo` rend le tempo choisi pour le morceau. */
export const createTrainingPanel = (tune, getTempo) => Training.createPanel(tune, getTempo);
/** Joue `loops` fois ; `hasCursor` : montre la note jouée sur la partition ouverte. */
export const playLoops = (abc, loops, { hasCursor = false } = {}) =>
  play({ scores: [abc], visual: hasCursor ? openScore : null, repeats: loops });
/** `onLoop(tour)` au début de chaque tour après le premier ; `onStop()` quand la lecture s'arrête. */
export function followPlayback({ onLoop = () => {}, onStop }) {
  const previousListener = getFollower();
  let loop = 0;
  let lastPosition = 0;
  follow((position) => {
    if (position < 0) {
      follow(previousListener);
      onStop();
      return;
    }
    if (position < lastPosition) onLoop(++loop);
    lastPosition = position;
  });
}

// Versions
/** Cartes « un ami a modifié sa version » du morceau. */
export const createVersionUpdates = (tune) => FriendUpdates.createCards(tune);
export const countVersionUpdates = (tune) => FriendUpdates.count(tune);
export const getShownVersion = (id) => Versions.getShownIndex(id);
export const setShownVersion = (id, index) => Versions.showVersion(id, index);
export const makeFavoriteVersion = (tune, index) => Versions.makeFavorite(tune, index);

// Présentation
export { getRhythmColor } from "./music/rhythms.js";
/** Annoter au stylet : la partition de la carte, ou celle de l'éditeur. */
export const isAnnotating = (tune) => Ink.isAnnotating(tune.id);
export const toggleAnnotation = (tune) => Ink.toggleCard(tune.id);
export const toggleEditorAnnotation = (tuneId) => Ink.toggleEditor(tuneId);
export const createAttachments = (tune) => Recorder.createAttachments(`t:${tune.id}`);
/** Suites et enregistrements où l'on retrouve le morceau, cherchés après l'affichage. */
export function fillTuneTraces(id) {
  Databases.showNeighbours(findTune(id));
  const recordings = document.querySelector(`.trx[data-trx="${id}"]`);
  if (recordings) Recorder.fillTunePanel(recordings, id);
}
/** Styles et origines (Donegal, Clare…) proposés, et présence de l'un d'eux dans un morceau. */
export const listStyles = () => styList();
export const hasStyle = (tune, style) => hasSty(tune, style);
export const getSetCategoryLabel = (set) => catLbl(setCat(set));

// Modifier
export const parseTune = (abc) => readTunes(abc, Grids.readGridFromScore)[0];
export const rememberSessionId = (tune) => {
  if (!tune.tsid) tune.tsid = Databases.findSessionId(tune) || tune.tsid;
};
export const recomputeStats = (tune) => Object.assign(tune, countPartsAndBars(tune.abc));
/** Compte les suppressions voulues, pour que la synchro ne les prenne pas pour une perte. */
export const declareDeletions = (count) => DeviceSync.declareDeletions(count);

// Fenêtres de l'ancien code
/** Ouvre l'éditeur ; `card` : si elle affiche l'ABC, l'éditeur s'ouvre sur l'ABC. */
export function editScore(id, card) {
  const editor = card.querySelector(".abcvE");
  const showsAbc = (editor ? getScoreView(editor) : getDefaultView()) === ABC;
  openFix(id);
  if (showsAbc) document.querySelector('.score-editor [data-action="editText"]')?.click();
}
export const printTune = (tune) => openPrint(String(tune.id), Versions.getShownAbc(tune));
export const openFullScore = (id) => scoreFull(id);
export function openTuneGrid(tune, onChange) {
  if (hasGrid(tune)) Grids.openGridViewer(String(tune.id));
  else if (tzHas(tune)) window.openFreeSheet(String(tune.id), { onClose: onChange });
  else gPick(tune, onChange);
}
export const writeScoreOnGrid = (id) => Grids.writeScoreOnGrid(id);
export const linkGridToTune = (id) => Grids.linkGridToTune(id);
export const openSessionVersions = (id) => Databases.openSessionVersions(id);
export const openFriendVersions = (id) => OtherVersions.openVersions(id);
export const openFriendGrids = (id) => OtherVersions.openGrids(id);
export const openDiscography = (id) => Databases.openTuneDiscs(id);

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
