/** Pont vers les écrans : chacun a sa fonction, appelée quand on change d'onglet. */
/* global vSets, vMet, vTun, vDic, vAgd, vSes, vOff, vMus, vMsg, vCat, vAdd, vDisco, vGrid, vSongs, vBand,
   vCrs, vCrl, vCrq, vRep, vRnd, vRec, vRev, vInst, vHelp, vCmp, vCéilí, vSetlist, vLive, vPbin */
/* global Recorder, toolLeave, drGet, drCard, invHtml, inboxBanner, selBar */

const SCREENS = {
  // Répertoire
  cat: () => vCat(),
  learn: () => vCat(),
  rev: () => vRev(),
  sets: () => vSets(),
  newset: () => vSets(),
  rep: () => vRep(),
  disco: () => vDisco(),
  grid: () => vGrid(),
  songs: () => vSongs(),
  cmp: () => vCmp(),
  pbin: () => vPbin(),
  // Actions et outils
  add: () => vAdd(),
  rec: () => vRec(),
  inst: () => vInst(),
  help: () => vHelp(),
  rnd: () => vRnd(),
  met: () => vMet(),
  tun: () => vTun(),
  dic: () => vDic(),
  // Communauté
  mus: () => vMus(),
  agd: () => vAgd(),
  ses: () => vSes(),
  off: () => vOff(),
  inb: () => vMsg(),
  // Groupe
  bda: () => vBand(),
  bdr: () => vBand(),
  bdt: () => vBand(),
  bds: () => vBand(),
  setlist: () => vSetlist(),
  live: () => vLive(),
  kelly: () => vCéilí(),
  // Enseignement
  crs: () => vCrs(),
  crl: () => vCrl(),
  crq: () => vCrq(),
};

export const listScreens = () => Object.keys(SCREENS);
export const drawScreen = (tab) => SCREENS[tab]();

/** Arrête ce que l'écran quitté faisait encore : écoute d'un enregistrement, métronome, accordeur. */
export function leaveScreen(nextTab) {
  const isPlayerOpen = document.querySelector("#zply[data-rec]");
  if (nextTab !== "dic" && !isPlayerOpen) Recorder.pause();
  toolLeave(nextTab);
}

// En haut de l'écran
const addOnTop = (html) => document.getElementById("v").insertAdjacentHTML("afterbegin", html);

/** Partition laissée en cours d'écriture. */
export function showDraftCard() {
  if (drGet()) addOnTop(drCard());
}
export const showInvitation = () => addOnTop(invHtml());
export const showInboxBanner = () => inboxBanner();
export const showLearningBanner = () => window.showReviewBanner();

// Suites et musiciens
/** Barre des morceaux choisis pour une suite. */
export const showSelectionBar = () => selBar();
export const quitSetSelection = () => window.quitSetSelection();
export const prepareMusicians = (nextTab) => window.prepareMusicians(nextTab);
