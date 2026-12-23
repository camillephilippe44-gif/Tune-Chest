/** Pont vers l'ancien code : ce dont les chansons ont besoin (grilles, groupes, stylet, liens). */
/* global BDS, bdTrash, shPoolC, shPoolS, hashStr,
   INKCOL, INKPEN:writable, inkOutline, pzAttach, awkSync, Grids,
   Recorder, openSendTo, pubPush, cGet, isBdT, isCrT, vBand, vCrs, vLive, vSetlist, KEY */
import { createRandomId } from "./ids.js";
import { withSpelling } from "./legacy-chords.js";
import { readSetting, writeSetting } from "./storage.js";

// Chansons des autres : groupes et setlists partagées
export const listBandsWithSongs = () => BDS();
export const findSharedSong = (id) => shPoolC(id) || undefined;
export const findSharedSet = (uid) => shPoolS(uid) || undefined;
/** Met la chanson dans la corbeille du groupe. */
export const moveToBandTrash = (band, song) => bdTrash(band, "c", song);

// Grilles
export const isGridFilled = (grid) => Grids.isFilled(grid);
export const createGridElementId = () => createRandomId("e");
/** Grille à cases ; `capo` : positions à jouer avec ce capo. */
export const createCellGrid = (grid, fontSize, { semitones, spelling }) =>
  withSpelling(spelling, () =>
    Grids.createBarGrid(semitones ? { ...grid, capo: semitones } : grid, { textSize: fontSize }),
  );
export const createFreeSheet = (sheet, { semitones, spelling }) =>
  withSpelling(spelling, () => window.createFreeSheet(sheet, { semitones }));
export const openSongGrid = (songId, isEditing, onClose) =>
  window.openFreeSheet(songId, { isEditing, onClose });
export const createChordName = (chord) => Grids.createChordLabel(chord);
/** Adapte la taille des accords à celle des cases. */
export const fitGrids = (root) => Grids.fitGrids(root);

// Stylet
export const listInkColors = () => INKCOL;
export const isPenKnown = () => INKPEN;
/** Un stylet a été vu : le doigt sert maintenant à faire défiler. */
export function rememberPen() {
  INKPEN = true;
  document.documentElement.classList.add("penseen");
}
/** Contour SVG d'un trait `{ p: points, w: épaisseur }`. */
export const drawTraceOutline = (trace) => inkOutline(trace);
export const readInkSettings = () => readSetting(`${KEY}_zink`, {});
export const saveInkSettings = (settings) => writeSetting(`${KEY}_zink`, settings);

// Écran
export const enablePinchZoom = (element) => pzAttach(element);
export const keepScreenOn = () => awkSync();
/** Menu en bas de l'écran. `actions` : `[{ label, detail, isDanger, action }]`. */
export const openActionSheet = (title, actions) => Grids.openActionSheet(title, actions);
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
export const hashContent = (text) => hashStr(text);
export const isSignedInToShare = () => {
  const account = cGet();
  return Boolean(account && !account.dead);
};
export const isCataloguePublic = () => Boolean(cGet()?.pub);
export const sendToMusician = (content, label) => openSendTo(content, label);
export function publishSoon() {
  pubPush().catch?.(() => {});
}
