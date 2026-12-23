/** Pont vers l'ancien code : ce dont les chansons ont besoin (grilles, groupes, stylet, liens). */
/* global BDS, bdTrash, SharedDocuments,
   Grids,
   Recorder, Inbox, PublicCatalogue, isBdT, isCrT, vBand, vCrs, vLive, vSetlist */
import { getAccount } from "../services/account.js";
import { createRandomId } from "./ids.js";

export { hashText as hashContent } from "../services/hash.js";
export { isSignedIn as isSignedInToShare } from "./legacy.js";

// Chansons des autres : groupes et setlists partagées
export const listBandsWithSongs = () => BDS();
export const findSharedSong = (id) => SharedDocuments.findSong(id) || undefined;
export const findSharedSet = (uid) => SharedDocuments.findSet(uid) || undefined;
/** Met la chanson dans la corbeille du groupe. */
export const moveToBandTrash = (band, song) => bdTrash(band, "c", song);

// Grilles
export const isGridFilled = (grid) => Grids.isFilled(grid);
export const createGridElementId = () => createRandomId("e");
/** Grille à cases ; `capo` : positions à jouer avec ce capo. */
export const createCellGrid = (grid, fontSize, { semitones, spelling }) =>
  Grids.createBarGrid(semitones ? { ...grid, capo: semitones } : grid, {
    textSize: fontSize,
    spelling,
  });
export const createFreeSheet = (sheet, shift) => window.createFreeSheet(sheet, shift);
export const openSongGrid = (songId, isEditing, onClose) =>
  window.openFreeSheet(songId, { isEditing, onClose });
export const createChordName = (chord) => Grids.createChordLabel(chord);
/** Adapte la taille des accords à celle des cases. */
export const fitGrids = (root) => Grids.fitGrids(root);

// Écran
export const keepScreenOn = () => window.updateWakeLock();
/** Menu en bas de l'écran. `actions` : `[{ label, detail, isDanger, action }]`. */
export const openActionSheet = (title, actions) => Grids.openActionSheet(title, actions);
export const isBandTab = () => isBdT();
export const isCourseTab = () => isCrT();
/** Redessine l'écran en cours s'il montre des chansons (Live, setlists, Groupe, Enseignement). */
export function redrawSongScreens(tab) {
  if (tab === "live") vLive();
  else if (tab === "setlist") vSetlist();
  else if (isBdT()) vBand();
  else if (isCrT()) vCrs();
}

// Liens et enregistrements
/** Ouvre un lien dans son appli, ou dans le lecteur en bas de l'écran (link-player/). */
export const openLink = (url, name) => window.openLink(url, name);
export const createSongAttachments = (song) => Recorder.createAttachments(`g:${song.id}`);

// Partage
export const isCataloguePublic = () => Boolean(getAccount()?.pub);
export const sendToMusician = (content, label, onSent) =>
  Inbox.openSendDialog(content, label, onSent);
export function publishSoon() {
  PublicCatalogue.publishChanges().catch(() => {});
}
