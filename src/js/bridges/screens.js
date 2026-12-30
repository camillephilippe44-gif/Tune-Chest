/** Les écrans : chacun a sa fonction, appelée quand on change d'onglet. */
import { app } from "./registry.js";
import { isRecorderTab } from "../shared/recorder-tabs.js";

const SCREENS = {
  // Répertoire
  cat: () => app.showCatalog(),
  learn: () => app.showCatalog(),
  learnsets: () => app.showSetsToLearn(),
  learnsongs: () => app.showSongsScreen(),
  rev: () => app.showReviewScreen(),
  sets: () => app.showSetsScreen(),
  newset: () => app.showSetsScreen(),
  subs: () => app.showSubscribedSets(),
  rep: () => app.showRepertoiresScreen(),
  disco: () => app.showDiscScreen(),
  grid: () => app.showGridScreen(),
  songs: () => app.showSongsScreen(),
  cmp: () => app.showExportScreen(),
  pbin: () => app.showTrashScreen(),
  // Actions et outils
  add: () => app.showAddScreen(),
  newsong: () => app.showNewSongScreen(),
  rec: () => app.showRecognitionScreen(),
  wri: () => app.showTranscriptionScreen(),
  access: () => app.access.showScreen(),
  sto: () => app.showStorageScreen(),
  inst: () => app.showInstallScreen(),
  help: () => app.showHelpScreen(),
  rnd: () => app.showRandomScreen(),
  met: () => app.showMetronomeScreen(),
  tun: () => app.showTunerScreen(),
  dic: () => app.showRecorderScreen(),
  aud: () => app.showRecorderScreen(),
  apr: () => app.showLearnSpace(),
  // Communauté
  mus: () => app.showMusiciansScreen(),
  agd: () => app.showSessionsScreen(),
  ses: () => app.showCommonTunesScreen(),
  off: () => app.showOfficialRepertoireScreen(),
  inb: () => app.showMessagesScreen(),
  // Groupe
  bda: () => app.showBandScreen(),
  bdr: () => app.showBandScreen(),
  bdt: () => app.showBandScreen(),
  bds: () => app.showBandScreen(),
  bdp: () => app.showBandScreen(),
  bdm: () => app.showBandScreen(),
  setlist: () => app.showSetlistsScreen(),
  live: () => app.showLiveScreen(),
  kelly: () => app.showCeilidhScreen(),
  // Enseignement
  crs: () => app.showStudentsScreen(),
  crl: () => app.showLessonsScreen(),
  crh: () => app.showHomeworkScreen(),
  vid: () => app.showVideosScreen(),
  crq: () => app.showQuestionsScreen(),
};

/** La réponse du serveur est arrivée pendant que la page d'accès est ouverte. */
export const refreshAccessScreen = () => app.access.refresh();
export const listScreens = () => Object.keys(SCREENS);
export const drawScreen = (tab) => SCREENS[tab]();

/** Arrête ce que l'écran quitté faisait encore : écoute d'un enregistrement, métronome, accordeur. */
export function leaveScreen(nextTab) {
  const isPlayerOpen = document.querySelector("#zply[data-rec]");
  if (!isRecorderTab(nextTab) && !isPlayerOpen) app.recorder.pause();
  app.stopOtherTools(nextTab);
}

// En haut de l'écran
const addOnTop = (html) => document.getElementById("v").insertAdjacentHTML("afterbegin", html);

/** Partition laissée en cours d'écriture. */
export const showDraftCard = () => app.showDraftCard();
export const showInvitation = () => addOnTop(app.createInvitationHtml());
export const showInboxBanner = () => app.inbox.showCount();
export const showLearningBanner = () => app.showReviewBanner();

// Suites et musiciens
/** Barre des morceaux choisis pour une suite. */
export const showSelectionBar = () => app.drawSelectionBar();
export const quitSetSelection = () => app.quitSetSelection();
export const prepareMusicians = (nextTab) => app.prepareMusicians(nextTab);
