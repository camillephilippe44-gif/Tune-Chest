/** Ce dont les chansons ont besoin (grilles, groupes, stylet, liens). */
import { app } from "./registry.js";
import { getAccount } from "../services/account.js";
import { createRandomId } from "../shared/ids.js";
import { play } from "../shared/playback/player.js";
import { renderPlayableScore, togglePlayback } from "./tune.js";

export { hashText as hashContent } from "../services/hash.js";
export { isSignedIn as isSignedInToShare } from "./common.js";

// Chansons des autres : groupes et setlists partagées
export const listBandsWithSongs = () => app.listBands();
/** Noms des musiciens du groupe, sans les remplaçants. */
export const listBandMusicians = (band) => app.listBandMusicians(band);
/** Faux si aucun de mes instruments dans ce groupe ne se joue avec un capo. */
export const canUseCapoInBand = (band) => app.canUseCapoInBand(band);
export const findSharedSong = (id) => app.sharedDocuments.findSong(id) || undefined;
export const findSharedSet = (uid) => app.sharedDocuments.findSet(uid) || undefined;
/** Set d'un groupe : `{ name, titles, rhythm, tunes, sheet, note, instruments }`. */
export const findBandSet = (id) => app.findBandSet(id) || undefined;
/** Met la chanson dans la corbeille du groupe. */
export const moveToBandTrash = (band, song) => app.moveToBandTrash(band, "c", song);

// Grilles
export const isGridFilled = (grid) => app.grids.isFilled(grid);
export const createGridElementId = () => createRandomId("e");
/** Grille à cases ; `capo` : positions à jouer avec ce capo. */
export const createCellGrid = (grid, fontSize, { semitones, spelling }) =>
  app.grids.createBarGrid(semitones ? { ...grid, capo: semitones } : grid, {
    textSize: fontSize,
    spelling,
  });
export const createFreeSheet = (sheet, shift) => app.createFreeSheet(sheet, shift);
export { createSetSheet, createSheetChoice } from "./band.js";
/** `options` : les autres options de `openFreeSheet`, comme `owner`. */
export const openSongGrid = (songId, isEditing, onClose, options) =>
  app.openFreeSheet(songId, { ...options, isEditing, onClose });
export const createChordName = (chord) => app.grids.createChordLabel(chord);
/** Adapte la taille des accords à celle des cases. */
export const fitGrids = (root) => app.grids.fitGrids(root);

// Partition facultative d'une chanson
export { arrangeBars } from "../shared/abc/bars-per-line.js";
export { transposeAbc } from "../shared/music/transpose-abc.js";
export { createTempoControl } from "../shared/playback/rhythm-tempo.js";
export { renderPlayableScore as drawPlayableScore, togglePlayback };
export const playSongScore = (abc, visual) => play({ scores: [abc], visual });
/** `arrange(mesuresParLigne)` : partition coupée ainsi, avec ses paroles. */
export const printSongScore = (song, arrange) =>
  app.openPrintDialog({ title: song.title, comp: song.auth || song.sub, arrange }, arrange(4));
export const openSongScoreEditor = ({ song, abc, onSave }) =>
  app.openScoreEditor(null, {
    title: song.title,
    abc,
    dk: "song",
    tid: song.id,
    blank: true,
    onSave,
  });

// Écran
export const keepScreenOn = () => app.updateWakeLock();
/** Menu en bas de l'écran. `actions` : `[{ label, detail, isDanger, action }]`. */
export const openActionSheet = (title, actions) => app.grids.openActionSheet(title, actions);
export const isBandTab = () => app.isBandTab();
export const isCourseTab = () => app.isTeachingTab();
/** Redessine l'écran en cours s'il montre des chansons (Live, setlists, Groupe, Enseignement). */
export function redrawSongScreens(tab) {
  if (tab === "live") app.showLiveScreen();
  else if (tab === "setlist") app.showSetlistsScreen();
  else if (tab === "kelly") app.showCeilidhScreen();
  else if (app.isBandTab()) app.showBandScreen();
  else if (app.isTeachingTab()) app.showStudentsScreen();
}

// Liens et enregistrements
/** Ouvre un lien dans son appli, ou dans le lecteur en bas de l'écran (link-player/). */
/** `isPaused` : le lecteur s'ouvre tout prêt, sans jouer. */
export const openLink = (url, name, options) => app.openLink(url, name, options);
/** Bouton « ▶ » puis « ■ » d'un lien : `{ url, name, hasLabel }`. */
export const bindListenButton = (button, link) => app.bindListenButton(button, link);
export const createSongAttachments = (song) => app.recorder.createAttachments(`g:${song.id}`);

// Partage
export const isCataloguePublic = () => Boolean(getAccount()?.pub);
export const sendToMusician = (content, label, onSent) =>
  app.inbox.openSendDialog(content, label, onSent);
export function publishSoon() {
  app.publicCatalogue.publishChanges().catch(() => {});
}
