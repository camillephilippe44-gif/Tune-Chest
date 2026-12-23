/**
 * Pont vers l'ancien code (js/legacy/ et écrans pas encore réécrits).
 *
 * Ce fichier et ses compléments (legacy-*.js : partage, setlists, son) sont les SEULS fichiers
 * modernes qui ont le droit de lire les anciens noms globaux. Quand une fonction ancienne est
 * réécrite, seuls ces fichiers changent.
 */
/* global APPV, vlabel, TABS, COMM, ACTS, TOOLS, ADDG, BANDT, TEACHT, SCENE */
/* global RO, stats, srcOf, list, S, KEY, BPM, ctx, F, LANG, LV, HELP, HELP_EN, BDV, NMS,
   save, find, note, cfm, ask, norm, fixT, rk, first4, setName, pAbc, vAbc, shAgo, trN,
   play, stopA, setBpm, RAbc, trRender, trClick, nav, navGo, show, topScroll,
   BDS, KS, spOk, zNm, isStand,
   gAll, gK, gPut, vNorm, vAddTo, autoCat, ctxSync,
   buildFull, restoreFull, saveFile, snapList, snapRestore, rEx, vAbo,
   sbF, cGet, cErr, meUid, isAdmin, avHtml, inboxCheck, openMine */
/* global tab:writable, SPACE:writable */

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
/** Change d'onglet comme le fait la barre du bas. */
export const goToTab = (name) => navGo(name);
export const isInstalledApp = () => isStand();
export function openTab(name) {
  tab = name;
  show();
}

// Données enregistrées
/** Tout le catalogue du profil, tel qu'il est enregistré et synchronisé. */
export const getData = () => S;
export const saveData = () => save();
export const getCollection = (name) => (S[name] ??= []);

/** Lit une donnée gardée à part du catalogue, sur cet appareil. `null` si absente ou illisible. */
export function readStored(name) {
  try {
    return JSON.parse(localStorage.getItem(KEY + name));
  } catch {
    return null;
  }
}
export function writeStored(name, value) {
  try {
    localStorage.setItem(KEY + name, JSON.stringify(value));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}

// Catalogue et suites
export const getTunes = () => S.tunes;
export const findTune = (id) => find(id);
export const normalizeTitle = (title) => norm(title);
export const displayTitle = (title) => fixT(title);
export const compareRhythms = (a, b) => rk(a) - rk(b) || a.localeCompare(b);
export const suggestSetName = (tuneIds) => setName(tuneIds);
/** Rythmes connus, dans l'ordre où ils sont proposés (core/rhythms.js). */
export const listRhythms = () => RO;
/** Rend `{ parts, bars }`. */
export const countPartsAndBars = (abc) => stats(abc);
/** Recueil d'où vient une partition, s'il y est écrit. */
export const readAbcSource = (abc) => srcOf(abc, "");
/** Redessine Mes morceaux ou À apprendre, si l'un des deux est affiché. */
export function redrawTuneList() {
  if (document.getElementById("list")) list();
}
export const levelSymbol = (level) => LV[level];
export const getSets = () => S.sets;
export const countSets = () => S.sets.length;
/** Ouvre une suite en plein écran. */
export const openSet = (index) => window.openSetViewer(index);
export function addSet(set) {
  S.sets.push(set);
  save();
}

/** Ouvre la carte d'un morceau dans son onglet (Mes morceaux ou À apprendre). */
export function openTuneCard(tune) {
  SPACE = "s";
  openMine(tune.id);
}

// Chansons et setlists
export const getSongs = () => (S.songs ??= []);
export const openSong = (song) => window.sgView(song);
export const getSetlists = () => (S.setlists ??= []);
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
/** Partition sans en-têtes ni espaces, pour comparer. */
export const normalizeAbc = (abc) => vNorm(abc);
/** Ajoute la partition de `other` comme version de `tune`. Rend `false` si elle y est déjà. */
export const addVersion = (tune, other, from) => Boolean(vAddTo(tune, other, from));
export const getGrids = (tune) => gAll(tune);
export const setGrids = (tune, grids) => gPut(tune, grids);
export const gridKey = (grid) => gK(grid);
export const guessSetCategory = (tuneIds) => autoCat(tuneIds);
export const ensureSetUid = (set) => window.slUid(set);
/** Donne aux morceaux d'une suite les contextes de la suite (Session, Ceilidh…). */
export const addTuneContexts = (set) => ctxSync(set);

// Groupes
export const canUseBandSpace = () => spOk("b");
export const canUseTeachingSpace = () => spOk("e");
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
  const sections = LANG === "en" ? HELP_EN : HELP;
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
export const getVersionCode = () => APPV;
/** Version installée, comme « 6.9 β30 ». */
export const getVersionLabel = () => vlabel(APPV);
/** Espace affiché : `s` (Session), `b` (Groupe) ou `e` (Enseignement). */
export const getSpace = () => SPACE;
/** Nom d'un onglet avec son symbole, ou rien s'il n'existe pas. */
export function findTabName(id) {
  const tabs = [TABS, COMM, ACTS, TOOLS, ADDG, BANDT, TEACHT, SCENE].flat();
  return tabs.find(([tabId]) => tabId === id)?.[1];
}

/** Boîte à retours : signaler un bug, proposer une idée. */
export const openFeedback = () => window.fbOpen();

// Messages, dates et langue
export const notify = (message) => note(message);
/** Message de réussite, avec un détail en dessous. */
export const toast = (message, detail) => window.toast(message, detail, true);
/** Message d'attention : ce qui était demandé n'a pas été fait. */
export const toastWarning = (message, detail) => window.toast(message, detail, false);
/** Demande une confirmation. Rend une promesse : `true` si la personne accepte. */
export const confirmAction = (question) => cfm(question);
/** Demande un texte ; `initialText` est déjà écrit dans le champ. */
export const askText = (question, initialText) => ask(question, initialText);
/** `fr` ou `en`. */
export const getLanguage = () => LANG;
/** Façon d'écrire les dates. */
export const getLocale = () => (LANG === "en" ? "en-GB" : "fr-FR");
export const translate = (text) => trN(text);
export const formatTimeAgo = (timestamp) => shAgo(new Date(timestamp).toISOString());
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
export function isSignedIn() {
  const account = cGet();
  return Boolean(account && !account.dead);
}
export const getMyId = () => meUid();
export const isAdministrator = () => isAdmin();
/** Appelle le serveur avec le compte de la personne. Rend la réponse, ou échoue avec une erreur. */
export const requestServer = (path, options = {}) => sbF(path, options, true);
export const describeError = (error) => cErr(error);
export const checkInbox = () => inboxCheck();
export const openAccount = () => window.openAccount();
export const getFullName = (userId) => NMS[userId] || "";
export const createAvatar = (userId, pseudo, size) => toElement(avHtml(userId, pseudo, size));
/** Onglet Musiciens, sur les demandes d'amis reçues. */
export const openMusicianRequests = () => window.openMusicianRequests();

// Sauvegarde et export
export const buildFullBackup = () => buildFull();
export const restoreFullBackup = (backup) => restoreFull(backup);
export const saveTextFile = (name, text) => saveFile(name, text);
export const listSnapshots = () => snapList();
export const restoreSnapshot = (snapshot) => snapRestore(snapshot);
export const drawExportCard = () => rEx();
export const drawSubscriptionCard = () => vAbo();

// Lecture audio
export const getTempo = () => BPM;
export const setTempo = (beatsPerMinute) => setBpm(beatsPerMinute);
export const isPlaying = () => Boolean(ctx);
export const playTunes = (abcList) => play(abcList);
export const stopPlayback = () => stopA();
/** Joue une seule partition, reprises comprises. */
export const playAbc = (abc) => play([abc], null, 0, null, 1);
/** Joue la version affichée du morceau, avec ses accords s'ils sont activés. */
export const playShownVersion = (tune) => play([pAbc(tune, vAbc(tune))], null, 0, null, 1);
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
