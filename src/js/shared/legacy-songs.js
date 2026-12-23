/** Pont vers l'ancien code : ce dont les chansons ont besoin (grilles, groupes, stylet, liens). */
/* global BDS, bdTrash, shPoolC, shPoolS, gFull, gridHtml, zSheet, zGrid, chHtml, gid, hashStr,
   INKCOL, INKPEN:writable, inkOutline, pzAttach, awkSync, fitGrid, fitGalt, gSheet, zAu, lkIc,
   lkOpen, attHtml, openSendTo, pubPush, cGet, isBdT, isCrT, vBand, vCrs, vLive, vSetlist, KEY */
import { toElement } from "./legacy.js";
import { withSpelling } from "./legacy-chords.js";
import { readSetting, writeSetting } from "./storage.js";

// Chansons des autres : groupes et setlists partagées
export const listBandsWithSongs = () => BDS();
export const findSharedSong = (id) => shPoolC(id) || undefined;
export const findSharedSet = (uid) => shPoolS(uid) || undefined;
/** Met la chanson dans la corbeille du groupe. */
export const moveToBandTrash = (band, song) => bdTrash(band, "c", song);

// Grilles
export const isGridFilled = (grid) => gFull(grid);
export const createGridElementId = () => gid("e");
/** Grille à cases ; `capo` : positions à jouer avec ce capo. */
export const createCellGrid = (grid, fontSize, { semitones, spelling }) =>
  withSpelling(spelling, () =>
    toElement(gridHtml(semitones ? { ...grid, capo: semitones } : grid, -1, false, fontSize)),
  );
export const createFreeSheet = (sheet, { semitones, spelling }) =>
  withSpelling(spelling, () => toElement(zSheet(sheet, false, null, semitones)));
export const openSongGrid = (songId, isEditing, onClose) => zGrid(songId, isEditing, onClose);
export const createChordName = (chord) => toElement(chHtml(chord));
/** Adapte la taille des accords à celle des cases. */
export function fitGrids(root) {
  fitGrid(root);
  fitGalt(root);
}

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
/** Menu en bas de l'écran. `items` : `{ label, detail, isDanger, action }`. */
export function openActionSheet(title, items) {
  const holder = document.createElement("i");
  holder.textContent = title;
  gSheet(
    holder.innerHTML,
    items.map(({ label, detail, isDanger, action }) => ({
      l: label,
      sub: detail || "",
      danger: isDanger,
      fn: action,
    })),
  );
}
/** Redessine l'écran en cours s'il montre des chansons (Live, setlists, Groupe, Enseignement). */
export function redrawSongScreens(tab) {
  if (tab === "live") vLive();
  else if (tab === "setlist") vSetlist();
  else if (isBdT()) vBand();
  else if (isCrT()) vCrs();
}

// Liens et enregistrements
export const isLink = (url) => Boolean(zAu(url));
export const getSiteName = (url) => zAu(url)?.s;
export const getLinkIcon = (url) => lkIc(url);
export const openLink = (url, name) => lkOpen({ u: url, n: name });
export const createSongAttachments = (song) => toElement(attHtml(`g:${song.id}`));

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
