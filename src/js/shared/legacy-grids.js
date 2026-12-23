/** Pont vers l'ancien code : ce dont les grilles d'accords ont besoin (partition, lecture, éditeur). */
/* global ABCJS, prep, measMap, ordOf, abcNoCh, abcHasCh, abcWithChords, chordGrid, blankAbc, RHY,
   stats, keysOf, keyParse, TON, MODES, gTrans, chHabits, autoGrid, autoGridNew, gStyle, AH,
   play, BPM, ciBtn, melBtn, GLOOP, gLoopSet, rhC, tzHas, zGrid, openFix,
   commOpen, undoBarFn, kbHelp, syOn, syncNow, useTick, pzAttach, vSongs, vpFix, catalogFilters, S,
   dgFavL, dgFavEff, dgFavRemove, dgFavAttach, dgStrip, dgPick, dgWasLong, dgSave,
   chPrevA, cpH, chUnSym, gPal, CHSYM, kbTyping */
/* global DGKEY:writable, DGFO:writable, DGFE:writable, DGFK:writable */
import {
  getActiveTab,
  isAdministrator,
  openTuneCard,
  redrawTuneList,
  saveData,
  toElement,
} from "./legacy.js";
import { redrawSongScreens } from "./legacy-songs.js";

/** Compte l'usage de l'appli (statistiques anonymes de js/features/admin/). */
export const countUse = (name) => useTick(name);

// Partition
/**
 * Mesures d'une partition, pour suivre la grille pendant la lecture. Toutes les durées sont en
 * rondes. Rend `null` si la partition est illisible.
 *
 * `barLength`, `pickup` (levée), `barCount` ; `marks` : `[{ position, bar }]`, début des notes dans
 * le texte ; `times` : `[{ time, position, order }]`, `order` = rang de la mesure jouée ;
 * `playedBars` : numéro de la mesure de chaque rang.
 */
export function measureScore(abc) {
  const holder = document.createElement("div");
  holder.className = "hidden-score";
  document.body.append(holder);
  try {
    const [visual] = ABCJS.renderAbc(holder, abc, { add_classes: true });
    return { ...measureBars(visual), ...readTimes(visual) };
  } catch (error) {
    console.warn("Partition illisible", error);
    return null;
  } finally {
    holder.remove();
  }
}

function measureBars(visual) {
  const { num, den } = visual.getMeterFraction?.() || { num: 4, den: 4 };
  const barLength = num / den;
  const pickup = Number(visual.getPickupLength?.()) || 0;
  const notes = visual
    .setUpAudio({})
    .tracks.flat()
    .filter(({ cmd }) => cmd === "note");
  const end = Math.max(0, ...notes.map(({ start, duration }) => start + duration));
  return { barLength, pickup, barCount: Math.max(1, Math.round((end - pickup) / barLength)) };
}

const NO_TIMES = { marks: [], times: [], playedBars: null };
function readTimes(visual) {
  try {
    prep(visual);
    const { noteTimings: timings, _mpw: millisecondsPerWhole } = visual;
    if (!millisecondsPerWhole || !timings?.length) return NO_TIMES;
    const marks = measMap(visual);
    const { ord: orders, W: playedBars } = ordOf(timings, marks);
    return {
      marks: marks.map(({ s: position, i: bar }) => ({ position, bar })),
      times: timings.map(({ milliseconds, startChar }, index) => ({
        time: milliseconds / millisecondsPerWhole,
        position: startChar ?? null,
        order: orders[index],
      })),
      playedBars,
    };
  } catch (error) {
    console.warn("Durée des notes illisible", error);
    return NO_TIMES;
  }
}

export const hasWrittenChords = (abc) => abcHasCh(abc);
export const removeWrittenChords = (abc) => abcNoCh(abc);
/** Écrit les accords au-dessus des notes. `bars` : seulement ces mesures. `null` si impossible. */
export const writeChordsInScore = (abc, grid, bars = null) => abcWithChords(abc, grid, bars);
/** Grille d'après les accords écrits dans la partition, ou `null`. */
export const readGridFromScore = (abc) => chordGrid(abc);
export const countScore = (abc) => stats(abc);
/** En-têtes d'une partition vierge. */
export const createBlankScore = (title, rhythm, key) => blankAbc(title, rhythm, key);
/** `[nombre de temps, unité]` d'un rythme : `jig` → `[6, 8]`. */
export const getMeter = (rhythm) => (RHY[rhythm] || RHY.reel).slice(0, 2);
export const listScoreRhythms = () => Object.keys(RHY);
/** Éditeur de partition, pour un texte qui n'est pas encore dans le catalogue. */
export const editScoreText = ({ title, abc, draftKey, onSave }) =>
  openFix(null, { title, abc, dk: draftKey, onSave });

// Tonalité
export const listTonics = () => TON;
export const listModes = () => MODES;
/** `{ note: 0 à 11, fifths }` ; `null` si la tonalité est inconnue. */
export function parseKey(key) {
  const parsed = keyParse(key);
  return parsed && { note: parsed.pc, shift: parsed.sh };
}
/** Tonalité dans laquelle les favoris des diagrammes sont proposés, ou `null`. */
export function setDiagramKey(key) {
  DGKEY = key && { pc: key.note, sh: key.shift };
}
/** Un accord par demi-ton depuis la tonique. */
export const listColorChords = (key) => gTrans(key);
/** Accords que la personne met le plus souvent dans ce mode. */
export const listHabitualChords = (tune) => chHabits(tune.key, tune.id).list;

// Grille automatique
/** Nouvelle proposition, différente des précédentes ; `null` si la partition est illisible. */
export const proposeGrid = (tune, { isRich }) => autoGridNew(tune, isRich, false);
/** `avoided` : grilles dont il faut s'éloigner. */
export function proposeOtherGrid(tune, { isRich, hasSevenths, avoided }) {
  const others = Object.assign([avoided], { pen: 0.45, seed: Date.now() % 9973 });
  const propose = (grids) => autoGrid(tune.abc, keysOf(tune), isRich, grids, hasSevenths);
  return propose(others) || propose(null);
}
/** Ajoute une couleur (`7e`, `jazz`…) à une proposition, en gardant de quoi en ajouter une autre. */
export const colorGrid = (grid, tune, color) => gStyle(grid, tune, color, false, true);
/** Dernière étape : accords parfois avancés d'un temps, puis nettoyage. */
export const finishGrid = (grid, tune, { isAnticipated }) => gStyle(grid, tune, "", isAnticipated);
const MAX_REFUSED = 4;
/** Retient une proposition remplacée, pour ne pas la refaire. */
export function rememberRefusedGrid(tune, { m, k, rep }) {
  const refused = (AH[tune.id] ??= []);
  refused.push(JSON.parse(JSON.stringify({ m, k, rep })));
  if (refused.length > MAX_REFUSED) refused.shift();
}
/** Couleurs à l'essai, visibles de l'administrateur seulement. */
export function canTryNewColors() {
  try {
    return isAdministrator();
  } catch {
    return false;
  }
}

// Lecture
export const isLooping = () => GLOOP;
export const setLooping = (isOn) => gLoopSet(isOn);
/** `events` : accords à jouer (playback/chord-events.js) ; `start` : moment de départ, en rondes. */
export const playWithChords = (abc, events, start = 0) =>
  play([abcNoCh(abc)], null, start, events, GLOOP ? -1 : 0);
export const getPlaybackTempo = () => BPM;
export const createCountInButton = () => toElement(ciBtn());
export const createMelodyButton = () => toElement(melBtn());
/** `follow` reçoit le temps écoulé, en rondes ; un nombre négatif à l'arrêt. */
export function followTime(follow) {
  window.GHK = follow;
}

// Noms d'accords
/** Ramène les symboles (Δ, ø, °…) à l'écriture simple. */
export const unifyChord = (chord) => chUnSym(chord);
/** Vrai si les accords s'écrivent avec des symboles : Δ, ø, °. */
export const areSymbolsShown = () => CHSYM();
/** Accords les plus courants d'une tonalité, comme « E dor ». */
export const listKeyChords = (key) => gPal(key);

// Diagrammes
/** `keyChords` : accords de la tonalité ; `usualChords` : accords habituels de la personne. */
export const createEditorStrip = (grid, { showChord, keyChords, usualChords }) =>
  toElement(dgStrip(grid, showChord, true, keyChords, usualChords));
/** Diagrammes des accords d'une grille ; `showChord` : l'accord tel que la grille l'affiche. */
export const createViewerStrip = (grid, showChord) => toElement(dgStrip(grid, showChord, false));
/** Fait entendre la position choisie dans cette grille pour un accord. */
export function playChordPosition(grid, chord) {
  const frets = dgPick(grid, chord);
  if (frets) chPrevA(frets);
}
export const playPosition = (frets) => chPrevA(frets);
export const wasDiagramPressed = (button) => dgWasLong(button);
/** Accord favori adapté à la tonalité : `{ chord, position }`. */
export function getFavorite(index) {
  const favorite = dgFavL()[index];
  if (!favorite) return null;
  const { n: chord, f: position } = dgFavEff(favorite);
  return { chord, position };
}
export const removeFavorite = (index) => dgFavRemove(index);
export const attachFavorites = () => dgFavAttach();
export function toggleFavorites() {
  DGFO = !DGFO;
  DGFE = false;
}
export const isRemovingFavorites = () => DGFE;
export function toggleFavoriteRemoval() {
  DGFE = !DGFE;
}
export function setFavoritesFollowKey(follows) {
  DGFK = follows;
  dgSave();
}

// Autres écrans
/** Compositeur, écrit après le titre. */
export const createComposer = (tune) => toElement(cpH(tune));
export const getRhythmColor = (rhythm) => rhC(rhythm);
export const hasFreeSheet = (tune) => tzHas(tune);
export const openFreeSheet = (id, { isEditing, onClose }) => zGrid(String(id), isEditing, onClose);
export const openGridsOfOthers = (id, onClose) => commOpen(id, "g", onClose);
export const showKeyboardHelp = () => kbHelp();
export const enablePinchZoom = (element) => pzAttach(element);
/** Remet la page en place après la fermeture du clavier de l'iPhone. */
export const settleViewport = () => vpFix();
/** Bandeau « Annuler », affiché quelques secondes. */
export function offerUndo(text, onUndo, duration) {
  const holder = document.createElement("i");
  holder.textContent = text;
  undoBarFn(holder.innerHTML, onUndo, null, duration);
}
/** Redessine l'écran qui était sous une grille. */
export function redrawCurrentScreen() {
  const tab = getActiveTab();
  if (tab === "grid") window.vGrid();
  else if (tab === "songs") vSongs();
  else if (tab === "cat" || tab === "learn") redrawTuneList();
  else redrawSongScreens(tab);
}
/** Montre un morceau dans son onglet, sans filtre qui le cacherait. */
export function revealTune(tune) {
  catalogFilters.q = "";
  if (!S.tunes.some((other) => other.draft)) catalogFilters.dr = "";
  openTuneCard(tune);
}
/** Enregistre, puis synchronise. Rend `true` ou `false` ; `null` sans compte. */
export async function saveAndSync() {
  saveData();
  try {
    return syOn() ? (await syncNow()) === true : null;
  } catch {
    return false;
  }
}
export const isTyping = (event) => Boolean(kbTyping(event));
