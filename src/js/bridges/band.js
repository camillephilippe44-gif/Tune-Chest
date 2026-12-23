/** Ce dont l'espace Groupe a besoin. */
import { app } from "./registry.js";

// Photo du groupe
/** Recadrage au doigt. Rend l'image (texte data:), ou rien si la personne annule. */
export const cropImage = (file) => app.cropPhoto(file);

export const editNewSong = (song) => app.openSongInfo(song, { isNew: true });

// Grille libre d'un set (js/features/free-sheet/)
export const openFreeSheet = (setId, isEditing) => app.openFreeSheet(setId, { isEditing });
export const createSheetPreview = (sheet) => app.createFreeSheet(sheet);
export const createSetAttachments = (set) => app.recorder.createAttachments(`z:${set.id}`);

// Morceaux du groupe
export const viewTuneGrid = (id) => app.grids.openGridViewer(id);
export const editTuneGrid = (id) => app.grids.openGridEditor(id);
/** Copie un morceau du groupe dans Mes morceaux. */
export function copyToOwnTunes(tune, bandName) {
  const { by, ...copy } = JSON.parse(JSON.stringify(tune));
  app.importMusicianTunes([{ ...copy, id: String(Date.now()) }], [], bandName);
}
export { getTuneKey } from "../core/tunes/titles.js";

// Pour la grille libre d'un set
/** Réglages d'affichage de l'espace Groupe ; `fs` : taille des grilles libres. */
export const getBandView = () => app.bandView;
/** Répertoire du groupe, sur les morceaux que tous ses membres connaissent. */
export const showBandTogether = () => updateBandView({ r: "c", s: null });
export const updateBandView = (changes) => app.updateBandView(changes);
export const getBandSetRhythm = (band, set) => app.getBandSetRhythm(band, set);
export const listBandSetKeys = (band, set) => app.listBandSetKeys(band, set);
