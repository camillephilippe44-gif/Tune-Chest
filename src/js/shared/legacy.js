/**
 * Pont vers l'ancien code (js/legacy/ et écrans pas encore réécrits).
 *
 * C'est le SEUL fichier moderne qui a le droit de lire les anciens noms globaux.
 * Quand une fonction ancienne est réécrite, seul ce fichier change.
 */
/* global S, KEY, BPM, ctx, F, LANG, LV, HELP, HELP_EN, SL, BDV,
   save, find, note, cfm, norm, fixT, rk, first4, setName, pAbc, vAbc, shAgo, trN,
   play, stopA, setBpm, RAbc, tRow, trRender, trClick, nav, navGo, show, topScroll,
   SGS, SLS, BDS, spOk, zNm, bdDay, bdDs, sgView, openSetView */
/* global tab:writable, open:writable, SPACE:writable, HQ:writable, HOPEN:writable */

const SCORE_OPTIONS = {
  responsive: "resize",
  add_classes: true,
  wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 },
};

/** Le temps que l'ancien code dessine la liste. */
const CARD_DELAY_MS = 80;

/** Rend des fonctions modernes appelables par l'ancien code. */
export function exposeToLegacy(functions) {
  Object.assign(window, functions);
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
export const levelSymbol = (level) => LV[level];
export const getSets = () => S.sets;
export const countSets = () => S.sets.length;
export const openSet = (index) => openSetView(index);
export function addSet(set) {
  S.sets.push(set);
  save();
}

/** Ouvre la carte d'un morceau dans son onglet (Mes morceaux ou À apprendre). */
export function openTuneCard(tune) {
  SPACE = "s";
  open = String(tune.id);
  F.q = "";
  openTab(tune.learn ? "learn" : "cat");
  setTimeout(() => {
    const card = document.querySelector(`.card.tc[data-id="${tune.id}"]`);
    card?.scrollIntoView({ block: "start" });
  }, CARD_DELAY_MS);
}

// Chansons et setlists
export const getSongs = () => SGS();
export const openSong = (song) => sgView(song);
export const getSetlists = () => SLS();
export function openSetlist(index) {
  Object.assign(SL, { cur: index, mv: -1, ed: -1 });
  navGo("setlist");
}

// Groupes
export const canUseBandSpace = () => spOk("b");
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
/** Rubriques de l'aide, dans la langue de l'appli : `[{ title, body }]`. */
export function getHelpTopics() {
  const sections = LANG === "en" ? HELP_EN : HELP;
  return sections.flatMap((section) => section[3]).map(([title, body]) => ({ title, body }));
}
export function openHelp(searchText) {
  HQ = searchText;
  HOPEN = null;
  navGo("help");
}

// Messages, dates et langue
export const notify = (message) => note(message);
/** Message de réussite, avec un détail en dessous. */
export const toast = (message, detail) => window.toast(message, detail, true);
/** Demande une confirmation. Rend une promesse : `true` si la personne accepte. */
export const confirmAction = (question) => cfm(question);
export const translate = (text) => trN(text);
export const formatTimeAgo = (timestamp) => shAgo(new Date(timestamp).toISOString());
export const formatLongDay = (day) => bdDay(day);
export const formatShortDay = (day) => bdDs(day);

// Lecture audio
export const getTempo = () => BPM;
export const setTempo = (beatsPerMinute) => setBpm(beatsPerMinute);
export const isPlaying = () => Boolean(ctx);
export const playTunes = (abcList) => play(abcList);
export const stopPlayback = () => stopA();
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
export function createTuneRow(tune, { before, after }) {
  const holder = document.createElement("template");
  holder.innerHTML = tRow(tune, { pre: `${before.outerHTML} `, right: after.outerHTML });
  return holder.content;
}
export const renderTuneRows = (container) => trRender(container);
/** Traite un clic sur une carte. Rend `true` si le clic était pour elle. */
export const handleTuneRowClick = (event, refresh) => trClick(event, refresh);
