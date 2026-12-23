/** Pont vers l'ancien code : partition affichée, versions, grille et lecture d'un morceau. */
/* global Versions, pAbc, scAbc, Tablature, first4, abcHasCh, abcNoCh, hasAcc, Grids, tzHas,
   gAccEvs, vFav, vUpHtml, vUpAct, VUP, Training, ciBtn, Ink, BPM, prep, noteAt,
   play, stopA, setBpm, keyLbl, normKey, transposeAbc, T_TONICS, parse, stats, delN, norm, fixT,
   openFix, openPrint, zGrid, gPick, scoreFull, Databases, commOpen,
   Recorder, RAbc, tq, rk, setCat, catLbl, abcvMode, abcvDef,
   tKey, commCats, vWho, hasSty, styList */
/* global CUR:writable */
import { findTune, toElement } from "./legacy.js";

// Partition
export const getShownAbc = (tune) => Versions.getShownAbc(tune);
export const getPlayableAbc = (tune) => pAbc(tune, Versions.getShownAbc(tune));
/** Premières mesures d'une partition. */
export const getOpeningBars = (abc) => first4(abc);
export const getOpeningAbc = (tune) => first4(getPlayableAbc(tune));
export const getTablatureLegend = () => Tablature.createLegend();
export const isTablatureOnly = () => Tablature.isTablatureOnly();
export const hasWrittenChords = (abc) => abcHasCh(abc);
export const removeWrittenChords = (abc) => abcNoCh(abc);
/** Vrai si un accompagnement peut être joué : accords écrits dans la partition, ou grille. */
export const hasAccompaniment = (tune) =>
  hasAcc(Versions.getShownAbc(tune)) || Grids.listGrids(tune).some(Grids.isFilled);
export const hasGrid = (tune) => Grids.listGrids(tune).some(Grids.isFilled);
export const countFullGrids = (tune) => Grids.listGrids(tune).filter(Grids.isFilled).length;
export const hasFreeSheet = (tune) => tzHas(tune);

/** Dessine une partition et rend l'objet d'abcjs, prêt à être suivi pendant la lecture. */
export function renderPlayableScore(element, abc, options = {}) {
  const [visual] = RAbc(element, abc, { responsive: "resize", add_classes: true, ...options });
  prep(visual);
  return visual;
}
/** Partition de la carte ouverte : accords de la grille et tablature choisie compris. */
export function renderOpenScore(element, tune) {
  const abc = Tablature.addButtonNumbers(scAbc(tune));
  CUR = renderPlayableScore(element, abc, Tablature.getOptions());
  return CUR;
}
export function forgetOpenScore() {
  CUR = null;
}
/** Aperçu des premières mesures. */
export function renderPreview(element, abc) {
  const wrap = { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 };
  const padding = { paddingtop: 2, paddingbottom: 2, paddingleft: 2, paddingright: 2 };
  RAbc(element, abc, { responsive: "resize", ...padding, wrap });
}
/** Moment de la note touchée sur la partition, ou un nombre négatif. */
export const findTouchedTime = (element, visual, event) => noteAt(element, visual, event);

// Lecture. Un bouton marqué `data-pl="1"` est remis à son texte `data-l` par stopA().
export function togglePlayback(button, playingLabel, start) {
  if (button.dataset.pl === "1") {
    stopA();
    return;
  }
  stopA();
  start();
  button.textContent = playingLabel;
  button.dataset.pl = "1";
}
export const playPreview = (tune) => {
  const abc = getPlayableAbc(tune);
  play([abc], null, 0, gAccEvs(tune, abc));
};
export const playOpenTune = (tune) => {
  const abc = getPlayableAbc(tune);
  play([abc], CUR, 0, gAccEvs(tune, abc), 3);
};
export const playFromTime = (tune, visual, time) =>
  play([getPlayableAbc(tune)], visual, time, null, 3);
export const playScore = (tune, visual) => play([getPlayableAbc(tune)], visual);
/** Joue une partition en suivant les notes sur `visual`, son dessin. */
export const playWithCursor = (abc, visual) => play([abc], visual);
export const getCountInButton = () => toElement(ciBtn());
export const applyTempo = (beatsPerMinute) => setBpm(beatsPerMinute);
export const getBeatsPerMinute = () => BPM;

// Entraînement
export const isTraining = (tune) => Training.isOpen(tune);
export const toggleTraining = (tune) => Training.toggle(tune);
/** `getTempo` rend le tempo choisi pour le morceau. */
export const createTrainingPanel = (tune, getTempo) => Training.createPanel(tune, getTempo);
/** Joue `loops` fois ; `hasCursor` : montre la note jouée sur la partition ouverte. */
export const playLoops = (abc, loops, { hasCursor = false } = {}) =>
  play([abc], hasCursor ? CUR : null, 0, null, loops);
/** `onLoop(tour)` au début de chaque tour après le premier ; `onStop()` quand la lecture s'arrête. */
export function followPlayback({ onLoop = () => {}, onStop }) {
  const previousListener = window.GHK;
  let loop = 0;
  let lastPosition = 0;
  window.GHK = (position) => {
    if (position < 0) {
      window.GHK = previousListener;
      onStop();
      return;
    }
    if (position < lastPosition) onLoop(++loop);
    lastPosition = position;
  };
}

// Versions. Les boutons dessinés ici portent `data-a` ; voir catalog/versions.js.
export const createVersionButtons = (tune) => toElement(vRow(tune));
export const createVersionUpdates = (tune) => toElement(vUpHtml(tune));
export const countVersionUpdates = (tune) => (VUP[String(tune.id)] || []).length;
export const answerVersionUpdate = (action, id, button) => vUpAct(action, id, button);
export const getShownVersion = (id) => Versions.getShownIndex(id);
export const setShownVersion = (id, index) => Versions.showVersion(id, index);
export const makeFavoriteVersion = (tune, index) => vFav(tune, index);

// Présentation
export { getRhythmColor } from "./music/rhythms.js";
export const getKeyLabel = (tune) => keyLbl(tune);
export const rankRhythm = (rhythm) => rk(rhythm);
export const matchesQuery = (text, query) => tq(text, query);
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
export const listTonics = () => T_TONICS;
export const transposeScore = (abc, target) => transposeAbc(abc, target);
export const parseTune = (abc) => parse(abc)[0];
export const rememberSessionId = (tune) => {
  if (!tune.tsid) tune.tsid = Databases.findSessionId(tune) || tune.tsid;
};
/** « Edor », « E dorian » → « E dor ». */
export const normalizeKey = (key) => normKey(key);
export const recomputeStats = (tune) => Object.assign(tune, stats(tune.abc));
/** Compte les suppressions voulues, pour que la synchro ne les prenne pas pour une perte. */
export const declareDeletions = (count) => delN(count);

// Fenêtres de l'ancien code
/** Ouvre l'éditeur ; `card` : si elle affiche l'ABC, l'éditeur s'ouvre sur l'ABC. */
export function editScore(id, card) {
  const editor = card.querySelector(".abcvE");
  const showsAbc = (editor ? abcvMode(editor) : abcvDef()) === "abc";
  openFix(id);
  if (showsAbc) document.querySelector('.score-editor [data-action="editText"]')?.click();
}
export const printTune = (tune) => openPrint(String(tune.id), Versions.getShownAbc(tune));
export const openFullScore = (id) => scoreFull(id);
export function openTuneGrid(tune, onChange) {
  if (hasGrid(tune)) Grids.openGridViewer(String(tune.id));
  else if (tzHas(tune)) zGrid(String(tune.id), false, onChange);
  else gPick(tune, onChange);
}
export const writeScoreOnGrid = (id) => Grids.writeScoreOnGrid(id);
export const linkGridToTune = (id) => Grids.linkGridToTune(id);
export const openSessionVersions = (id) => Databases.openSessionVersions(id);
export const openFriendVersions = (id) => commOpen(id, "v");
export const openFriendGrids = (id) => commOpen(id, "g");
export const openDiscography = (id) => Databases.openTuneDiscs(id);

// Catalogues des amis
/** Catalogues partagés : `[{ userId, name, pseudo, tunes }]`. */
export async function fetchFriendCatalogs() {
  const catalogs = await commCats();
  return catalogs.map(({ user_id: userId, pseudo, data }) => ({
    userId,
    pseudo,
    name: vWho(userId, pseudo),
    tunes: data?.tunes || [],
  }));
}
export const isSameTune = (tune, other) =>
  tKey(tune) === tKey(other) || norm(tune.title) === norm(other.title);
