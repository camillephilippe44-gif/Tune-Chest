/** Ce que tous les écrans demandent aux autres : navigation, données, musique, messages, compte. */
import { app } from "./registry.js";
import { HELP, HELP_EN } from "../../data/help.js";
import { rankRhythm, RHYTHM_ORDER } from "../core/rhythms.js";
import { getOpenAccount } from "../services/account.js";
import { getCatalogue, saveCatalogue } from "../services/catalogue.js";
import { getCurrentApp } from "../shared/apps.js";
import { PUBLIC_VERSIONS, VERSION_CODE, VERSION_LABEL } from "../version.js";
import { createTempoControl, createTempoControls } from "../shared/playback/rhythm-tempo.js";
import { play, stopPlayback } from "../shared/playback/player.js";
import { showSuccess, showWarning } from "../shared/toast/toast.js";

export { countPartsAndBars } from "../core/tunes/measure-tune.js";
export { readSource as readAbcSource } from "../core/tunes/read-tunes.js";
export { cleanSetName, cleanTitle as displayTitle, normalizeTitle } from "../core/tunes/titles.js";
export { buildFullBackup } from "../services/backups.js";
export { readStored, writeStored } from "../services/catalogue.js";
export { getFullName } from "../services/members.js";
export { describeError, requestServer } from "../services/server.js";
export { isPlaying } from "../shared/playback/player.js";
export { createTempoControl, createTempoControls, stopPlayback };

const SCORE_OPTIONS = {
  responsive: "resize",
  add_classes: true,
  wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 },
};

/** Éléments d'un texte HTML. */
export function toElement(html) {
  const holder = document.createElement("template");
  holder.innerHTML = html;
  return holder.content;
}

/** Zone principale de la page, où chaque écran s'affiche. */
export const getScreenRoot = () => document.getElementById("v");

/** Affiche un écran. Retire aussi les gestes que l'écran précédent avait posés sur la zone. */
export function showScreen(content) {
  const root = getScreenRoot();
  root.onclick = null;
  root.oninput = null;
  root.onchange = null;
  root.replaceChildren(content);
}

// Navigation
export const refreshNavigation = () => app.drawNavigation();
export const scrollToTop = () => app.scrollToTop();
export const closeMobileMenu = () => document.body.classList.remove("navo");
export function closeSettingsMenu() {
  document.getElementById("menu").hidden = true;
}
export const getActiveTab = () => app.activeTab;
/** Redessine l'écran affiché. */
export const refreshCurrentTab = () => app.showCurrentScreen();
/** Avant de sauter vers un autre écran : un bouton « ‹ Retour » ramènera ici. */
export const rememberPlace = () => app.navigation.rememberPlace();
/** Change d'onglet comme le fait la barre du bas. */
export const goToTab = (name) => app.goToTab(name);
export function openTab(name) {
  app.activeTab = name;
  app.showCurrentScreen();
}

// Données enregistrées
/** Tout le catalogue du profil, tel qu'il est enregistré et synchronisé. */
export const getData = () => getCatalogue();
export const saveData = () => saveCatalogue();
export const getCollection = (name) => (getData()[name] ??= []);

// Catalogue et suites
export const getTunes = () => getData().tunes;
export const findTune = (id) => app.findTune(id);
export const compareRhythms = (a, b) => rankRhythm(a) - rankRhythm(b) || a.localeCompare(b);
export const suggestSetName = (tuneIds) => app.suggestSetName(tuneIds);
/** Change les morceaux d'une suite : son nom suit, sauf si la personne l'a choisi. */
export const changeSetTunes = (set, tuneIds) => app.changeSetTunes(set, tuneIds);
/** Rythmes connus, dans l'ordre où ils sont proposés (core/rhythms.js). */
export const listRhythms = () => RHYTHM_ORDER;
/** Redessine Mes morceaux ou À apprendre, si l'un des deux est affiché. */
export function redrawTuneList() {
  if (document.getElementById("list")) app.drawTuneList();
}
/** Redessine la liste des suites, si elle est affichée. */
export const redrawSetList = () => app.drawSetList();
export const levelSymbol = (level) => app.LEVEL_SYMBOLS[level];
export const getSets = () => getData().sets;
export const countSets = () => getSets().length;
/** Ouvre une suite en plein écran. */
export const openSet = (index) => app.openSetViewer(index);
export function addSet(set) {
  getSets().push(set);
  saveData();
}

// Chansons et setlists
export const getSongs = () => getCollection("songs");
export const openSong = (song, options) => app.openSongView(song, options);
export const getSetlists = () => getCollection("setlists");
export const openSetlist = (index) => app.openSetlist(index);

/** Ajoute une chanson, ou complète celle qui a le même titre. */
export const addSong = ({ title, sub, ctx: contexts, ty, r }) =>
  app.addSong(title, sub, contexts, ty, r);
/** Paroles mises en forme, grille, tonalité… : tout ce qui accompagne le texte d'une chanson. */
export const copySongDetails = (song) => app.copySongDetails(song);
/** Rend `true` si la chanson a été ajoutée ou complétée. */
export const importSong = (song, options) => Boolean(app.importSong(song, options));
export const getCeilidhPrograms = () => app.listCeilidhPrograms();

// Partitions, grilles et suites : outils de l'import
export const getGrids = (tune) => app.listGrids(tune);
export const setGrids = (tune, grids) => app.setGrids(tune, grids);
export const gridKey = (grid) => app.getGridKey(grid);
export const guessSetCategory = (tuneIds) => app.guessSetCategory(tuneIds);
export const ensureSetUid = (set) => app.ensureUid(set);
/** Donne aux morceaux d'une suite les contextes de la suite (Session, Ceilidh…). */
export const addTuneContexts = (set) => app.addTuneContexts(set);

// Groupes
export const canUseBandSpace = () => app.navigation.canUseSpace("b");
export const canCreateBand = () => app.navigation.canCreateBand();
export const canUseTeachingSpace = () => app.navigation.canUseSpace("e");
/** Droit de créer des fiches d'élèves ; un élève invité voit seulement les siennes. */
export const canTeach = () => app.navigation.canTeach();
/** Premier écran de l'appli ouverte. */
export const getFirstTab = () => app.navigation.getFirstTab();
export const getBands = () => app.listBands();
export const getBandSetName = (band, set) => app.getBandSetName(band, set);
export const openBandSets = (bandIndex) => openBandRepertoire(bandIndex, "s");
export const openBandTunes = (bandIndex) => openBandRepertoire(bandIndex, "m");
function openBandRepertoire(bandIndex, view) {
  rememberPlace();
  Object.assign(app.bandView, { c: bandIndex, r: view });
  app.goToTab("bdr");
}
/** Ouvre une setlist d'un groupe. */
export function openBandSetlist(bandIndex, id) {
  rememberPlace();
  app.updateBandView({ c: bandIndex, l: id, lp: null });
  app.goToTab("bds");
}
export function openBandAgenda(bandIndex) {
  rememberPlace();
  app.bandView.c = bandIndex;
  app.goToTab("bda");
}

// Aide
/** Rubriques de l'aide, dans la langue de l'appli (data/help.js). */
export function getHelpSections() {
  const sections = getLanguage() === "en" ? HELP_EN : HELP;
  return sections.map(([id, icon, name, articles]) => ({
    id,
    icon,
    name,
    articles: articles.map(([title, keywords, body]) => ({ title, keywords, body })),
  }));
}
export const openHelp = (searchText) => app.openHelpScreen(searchText);

// Version et écrans de l'appli
/** Code de la version installée, comme « tc-v610 ». */
export const getVersionCode = () => VERSION_CODE;
/** Version installée, comme « 6.9 β30 ». */
export const getVersionLabel = () => app.appUpdate.describeVersion(VERSION_CODE);
/** Code → numéro affiché, pour les versions que cette appli connaît. */
export const getInstalledLabels = () => ({ ...PUBLIC_VERSIONS, [VERSION_CODE]: VERSION_LABEL });
/** Appli ouverte : `s` (ReelMate), `b` (Band) ou `e` (Teach). */
export const getSpace = getCurrentApp;
/** Nom d'un onglet avec son symbole, ou rien s'il n'existe pas. */
export const findTabName = (id) => app.navigation.findTabName(id);

/** Fichier d'un groupe seul : le reconnaître, puis choisir où le ranger. */
export const isBandFile = (file) => app.isBandFile(file);
export const openBandFile = (file) => app.openBandFile(file);

/** Boîte à retours : signaler un bug, proposer une idée. */
export const openPrivacy = () => app.openPrivacy();
export const openFeedback = () => app.openFeedbackForm();

// Messages, dates et langue
export { showNotice as notify } from "../shared/toast/toast.js";
/** Message de réussite, avec un détail en dessous. */
export const toast = (message, detail) => showSuccess(translate(message), detail);
/** Message d'attention : ce qui était demandé n'a pas été fait. */
export const toastWarning = (message, detail) => showWarning(translate(message), detail);
/** Demande une confirmation. Rend une promesse : `true` si la personne accepte. */
/** `labels` : `{ accept, cancel }`, noms des boutons à la place de « OK » et « Annuler ». */
export const confirmAction = (question, labels) => app.dialogs.confirmAction(question, labels);
/** Demande un texte ; `initialText` est déjà écrit dans le champ. */
export const askText = (question, initialText) => app.dialogs.askText(question, initialText);
/** `fr` ou `en`. */
export const getLanguage = () => app.translation.language;
/** Façon d'écrire les dates. */
export const getLocale = () => (getLanguage() === "en" ? "en-GB" : "fr-FR");
export const translate = (text) => app.translation.translate(text);
/** Jour « 2026-12-25 » → « vendredi 25 décembre 2026 ». */
export const formatLongDay = (day) =>
  formatDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** Jour « 2026-12-25 » → « décembre 2026 ». */
export const formatMonth = (day) => formatDay(day, { month: "long", year: "numeric" });
/** Jour « 2026-12-25 » → « ven. 25 déc. ». */
export const formatShortDay = (day) =>
  formatDay(day, { weekday: "short", day: "numeric", month: "short" });
/** Jour abrégé, numéro et mois abrégé d'une date, pour un petit calendrier. */
export const formatDayTile = (day) =>
  [{ weekday: "short" }, { day: "numeric" }, { month: "short" }].map((part) =>
    formatDay(day, part),
  );
function formatDay(day, options) {
  const date = new Date(`${day}T12:00`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString(getLocale(), options);
}

// Compte, serveur et musiciens
export const isSignedIn = () => Boolean(getOpenAccount());
export const getMyId = () => app.getMyId();
export const isAdministrator = () => app.isAdministrator();
export const checkInbox = () => app.inbox.check();
export const openAccount = () => app.openAccountDialog();
/** Onglet Musiciens, sur les demandes d'amis reçues. */
export const openMusicianRequests = () => app.openMusicianRequests();

// Sauvegarde et export
export const restoreFullBackup = (backup) => app.restoreFullBackup(backup);
export const drawExportCard = () => app.drawExportCard();

// Lecture audio
/**
 * `pause` : silence entre deux partitions, en rondes ; sans lui, elles s'enchaînent en mesure.
 * `speeds` : vitesse de chacune, en pour cent du tempo de son rythme.
 */
export const playTunes = (abcList, { pause = null, speeds } = {}) =>
  play({ scores: abcList, pause, speeds });
/** Joue une seule partition, reprises comprises. */
export const playAbc = (abc) => play({ scores: [abc] });
/** Joue la version affichée du morceau, avec ses accords s'ils sont activés. */
export const playShownVersion = (tune) =>
  play({ scores: [app.muteChords(tune, app.versions.getShownAbc(tune))] });
export const openingBars = (tune) => app.muteChords(tune, app.takeOpening(tune.abc));

/** Dessine une partition ; une partition illisible laisse la zone vide. */
export function renderScore(element, abc) {
  try {
    app.drawScore(element, abc, SCORE_OPTIONS);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

// Carte d'un morceau, commune à tous les écrans
/** Crée la carte d'un morceau ; `before` et `after` sont des éléments placés autour du titre. */
export const createTuneRow = (tune, { before, after }) =>
  app.createTuneRow(tune, { before, after });
export const renderTuneRows = (container) => app.drawTuneRows(container);
/** Traite un clic sur une carte. Rend `true` si le clic était pour elle. */
export const handleTuneRowClick = (event, refresh) => app.handleTuneRowClick(event, refresh);
