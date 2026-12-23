/**
 * Pont vers l'ancien code (js/legacy/ et écrans pas encore réécrits).
 *
 * Ce fichier et ses compléments (legacy-*.js : partage, setlists, son) sont les SEULS fichiers
 * modernes qui ont le droit de lire les anciens noms globaux. Quand une fonction ancienne est
 * réécrite, seuls ces fichiers changent.
 */
/* global AppUpdate, Navigation */
/* global list, LV, BDV, find, first4, setName, pAbc, Translation, Dialogs,
   RAbc, trRender, trClick, nav, navGo, show, topScroll,
   BDS, KS, zNm, gAll, gK, gPut, Versions, autoCat, ctxSync,
   restoreFull, rEx, vAbo, meUid, isAdmin */
/* global tab:writable, SPACE:writable */
import { HELP, HELP_EN } from "../../data/help.js";
import { rankRhythm, RHYTHM_ORDER } from "../core/rhythms.js";
import { getOpenAccount } from "../services/account.js";
import { getCatalogue, saveCatalogue } from "../services/catalogue.js";
import { PUBLIC_VERSIONS, VERSION_CODE, VERSION_LABEL } from "../version.js";
import { getTempo, setTempo } from "./playback/settings.js";
import { play, stopPlayback } from "./playback/player.js";
import { showSuccess, showWarning } from "./toast/toast.js";

export { countPartsAndBars } from "../core/tunes/measure-tune.js";
export { readSource as readAbcSource } from "../core/tunes/read-tunes.js";
export { cleanTitle as displayTitle, normalizeTitle } from "../core/tunes/titles.js";
export { buildFullBackup } from "../services/backups.js";
export { readStored, writeStored } from "../services/catalogue.js";
export { getFullName } from "../services/members.js";
export { describeError, requestServer } from "../services/server.js";
export { isPlaying } from "./playback/player.js";
export { getTempo, setTempo, stopPlayback };

const SCORE_OPTIONS = {
  responsive: "resize",
  add_classes: true,
  wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 },
};

/** Élément dessiné par l'ancien code, qui rend du texte HTML. */
export function toElement(html) {
  const holder = document.createElement("template");
  holder.innerHTML = html;
  return holder.content;
}

/** Rend des fonctions modernes appelables par l'ancien code. */
export function exposeToLegacy(functions) {
  Object.assign(window, functions);
}

/** Rend un état moderne lisible et modifiable par l'ancien code : `{ NOM: { get, set } }`. */
export function exposeStateToLegacy(properties) {
  Object.defineProperties(window, properties);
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
export const refreshNavigation = () => nav();
export const scrollToTop = () => topScroll();
export const closeMobileMenu = () => document.body.classList.remove("navo");
export function closeSettingsMenu() {
  document.getElementById("menu").hidden = true;
}
export const getActiveTab = () => tab;
/** Redessine l'écran affiché. */
export const refreshCurrentTab = () => show();
/** Change d'onglet comme le fait la barre du bas. */
export const goToTab = (name) => navGo(name);
export function openTab(name) {
  tab = name;
  show();
}

// Données enregistrées
/** Tout le catalogue du profil, tel qu'il est enregistré et synchronisé. */
export const getData = () => getCatalogue();
export const saveData = () => saveCatalogue();
export const getCollection = (name) => (getData()[name] ??= []);

// Catalogue et suites
export const getTunes = () => getData().tunes;
export const findTune = (id) => find(id);
export const compareRhythms = (a, b) => rankRhythm(a) - rankRhythm(b) || a.localeCompare(b);
export const suggestSetName = (tuneIds) => setName(tuneIds);
/** Rythmes connus, dans l'ordre où ils sont proposés (core/rhythms.js). */
export const listRhythms = () => RHYTHM_ORDER;
/** Redessine Mes morceaux ou À apprendre, si l'un des deux est affiché. */
export function redrawTuneList() {
  if (document.getElementById("list")) list();
}
export const levelSymbol = (level) => LV[level];
export const getSets = () => getData().sets;
export const countSets = () => getSets().length;
/** Ouvre une suite en plein écran. */
export const openSet = (index) => window.openSetViewer(index);
export function addSet(set) {
  getSets().push(set);
  saveData();
}

/** Revient à l'espace Session, où sont Mes morceaux et À apprendre. */
export function goToSessionSpace() {
  SPACE = "s";
}

// Chansons et setlists
export const getSongs = () => getCollection("songs");
export const openSong = (song) => window.sgView(song);
export const getSetlists = () => getCollection("setlists");
export const openSetlist = (index) => window.openSetlist(index);

/** Ajoute une chanson, ou complète celle qui a le même titre. */
export const addSong = ({ title, sub, ctx: contexts, ty, r }) =>
  window.slSongAdd(title, sub, contexts, ty, r);
/** Paroles mises en forme, grille, tonalité… : tout ce qui accompagne le texte d'une chanson. */
export const copySongDetails = (song) => window.lyP(song);
/** Rend `true` si la chanson a été ajoutée ou complétée. */
export const importSong = (song) => Boolean(window.sgImp(song));
export const getCeilidhPrograms = () => KS();

// Partitions, grilles et suites : outils de l'import
export const getGrids = (tune) => gAll(tune);
export const setGrids = (tune, grids) => gPut(tune, grids);
export const gridKey = (grid) => gK(grid);
export const guessSetCategory = (tuneIds) => autoCat(tuneIds);
export const ensureSetUid = (set) => window.slUid(set);
/** Donne aux morceaux d'une suite les contextes de la suite (Session, Ceilidh…). */
export const addTuneContexts = (set) => ctxSync(set);

// Groupes
export const canUseBandSpace = () => Navigation.canUseSpace("b");
export const canUseTeachingSpace = () => Navigation.canUseSpace("e");
export const getBands = () => BDS();
export const getBandSetName = (band, set) => zNm(band, set);
export const openBandSets = (bandIndex) => openBandRepertoire(bandIndex, "s");
export const openBandTunes = (bandIndex) => openBandRepertoire(bandIndex, "m");
function openBandRepertoire(bandIndex, view) {
  Object.assign(BDV, { c: bandIndex, r: view });
  navGo("bdr");
}
export function openBandAgenda(bandIndex) {
  BDV.c = bandIndex;
  navGo("bda");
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
export const openHelp = (searchText) => window.openHelpScreen(searchText);

// Version et écrans de l'appli
/** Code de la version installée, comme « tc-v610 ». */
export const getVersionCode = () => VERSION_CODE;
/** Version installée, comme « 6.9 β30 ». */
export const getVersionLabel = () => AppUpdate.describeVersion(VERSION_CODE);
/** Code → numéro affiché, pour les versions que cette appli connaît. */
export const getInstalledLabels = () => ({ ...PUBLIC_VERSIONS, [VERSION_CODE]: VERSION_LABEL });
/** Espace affiché : `s` (Session), `b` (Groupe) ou `e` (Enseignement). */
export const getSpace = () => SPACE;
/** Nom d'un onglet avec son symbole, ou rien s'il n'existe pas. */
export const findTabName = (id) => Navigation.findTabName(id);

/** Boîte à retours : signaler un bug, proposer une idée. */
export const openFeedback = () => window.fbOpen();

// Messages, dates et langue
export { showNotice as notify } from "./toast/toast.js";
/** Message de réussite, avec un détail en dessous. */
export const toast = (message, detail) => showSuccess(translate(message), detail);
/** Message d'attention : ce qui était demandé n'a pas été fait. */
export const toastWarning = (message, detail) => showWarning(translate(message), detail);
/** Demande une confirmation. Rend une promesse : `true` si la personne accepte. */
export const confirmAction = (question) => Dialogs.confirmAction(question);
/** Demande un texte ; `initialText` est déjà écrit dans le champ. */
export const askText = (question, initialText) => Dialogs.askText(question, initialText);
/** `fr` ou `en`. */
export const getLanguage = () => Translation.language;
/** Façon d'écrire les dates. */
export const getLocale = () => (getLanguage() === "en" ? "en-GB" : "fr-FR");
export const translate = (text) => Translation.translate(text);
/** Jour « 2026-12-25 » → « vendredi 25 décembre 2026 ». */
export const formatLongDay = (day) =>
  formatDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** Jour « 2026-12-25 » → « ven. 25 déc. ». */
export const formatShortDay = (day) =>
  formatDay(day, { weekday: "short", day: "numeric", month: "short" });
function formatDay(day, options) {
  const date = new Date(`${day}T12:00`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString(getLocale(), options);
}

// Compte, serveur et musiciens
export const isSignedIn = () => Boolean(getOpenAccount());
export const getMyId = () => meUid();
export const isAdministrator = () => isAdmin();
export const checkInbox = () => window.Inbox.check();
export const openAccount = () => window.openAccount();
/** Onglet Musiciens, sur les demandes d'amis reçues. */
export const openMusicianRequests = () => window.openMusicianRequests();

// Sauvegarde et export
export const restoreFullBackup = (backup) => restoreFull(backup);
export const drawExportCard = () => rEx();
export const drawSubscriptionCard = () => vAbo();

// Lecture audio
export const playTunes = (abcList) => play({ scores: abcList });
/** Joue une seule partition, reprises comprises. */
export const playAbc = (abc) => play({ scores: [abc] });
/** Joue la version affichée du morceau, avec ses accords s'ils sont activés. */
export const playShownVersion = (tune) =>
  play({ scores: [pAbc(tune, Versions.getShownAbc(tune))] });
export const openingBars = (tune) => pAbc(tune, first4(tune.abc));

/** Dessine une partition ; une partition illisible laisse la zone vide. */
export function renderScore(element, abc) {
  try {
    RAbc(element, abc, SCORE_OPTIONS);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

// Carte d'un morceau, commune à tous les écrans
/** Crée la carte d'un morceau ; `before` et `after` sont des éléments placés autour du titre. */
export const createTuneRow = (tune, { before, after }) =>
  window.createTuneRow(tune, { before, after });
export const renderTuneRows = (container) => trRender(container);
/** Traite un clic sur une carte. Rend `true` si le clic était pour elle. */
export const handleTuneRowClick = (event, refresh) => trClick(event, refresh);
