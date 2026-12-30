/** Ce dont l'espace Groupe a besoin. */
import { app } from "./registry.js";

// Photo du groupe
/** Recadrage au doigt. Rend l'image (texte data:), ou rien si la personne annule. */
export const cropImage = (file) => app.cropPhoto(file);

/** Envoie aux remplaçants la nouvelle version de leurs concerts. */
export const updateSubstituteCopies = () => app.updateSubstituteCopies();

/** Réglages d'une chanson (js/features/songs/song-settings.js). */
export const getSongSettings = () => app.songSettings;

/** Bloc-notes du groupe affiché ; rend `false` sans groupe. */
export const openBandNotepad = () => app.openBandNotepad();
/** Listes à cocher, du groupe et à moi ; rend `false` sans groupe. */
export const openBandChecklists = () => app.openBandChecklists();

// Grille libre d'un set (js/features/free-sheet/)
/** `id` : un set, ou « set/morceau » pour un seul morceau de ce set. */
export const openFreeSheet = (id, options) => app.openFreeSheet(id, options);
/** Menu des grilles des musiciens ; `null` s'il n'y a rien à choisir. */
export const createSheetChoice = (id, onChoose) => app.createSheetChoice(id, onChoose);
/** Corrections de grilles qui attendent ma décision : `[{ id, owner, title, by }]`. */
export const listSheetsToDecide = (band) => app.listSheetsToDecide(band);
/** Dans le fil du groupe : une correction proposée, ou acceptée si `isAdopted`. */
export const logSheetChange = (band, change) => app.logSheetChange(band, change);
/** Grille que je regarde : `{ owner, by, sheet }`, ou `null`. */
export const findShownSheet = (id) => app.findShownSheet(id);
/**
 * Grille d'un set entier ; `parts` : ses morceaux, avec mon capo sur chacun ; `pieces` : les parties à
 * montrer, sinon tout.
 */
export const createSetSheet = (sheet, parts, pieces) => app.createSetSheet(sheet, parts, pieces);
/** `shift` : écart dû à mon capo (js/bridges/sheet.js). */
export const createSheetPreview = (sheet, shift) => app.createFreeSheet(sheet, shift);
export const createSetAttachments = (set) => app.recorder.createAttachments(`z:${set.id}`);

// Morceaux du groupe
export const viewTuneGrid = (id) => app.grids.openGridViewer(id);
export const editTuneGrid = (id) => app.grids.openGridEditor(id);
/** The Session et les autres bases ; voir js/features/databases/search/tune-choice.js. */
export const mountTuneChoice = (container, onChoose) =>
  app.databases.mountTuneChoice(container, onChoose);
/** Copie un morceau du groupe dans Mes morceaux. */
export function copyToOwnTunes(tune, bandName) {
  const { by, ...copy } = JSON.parse(JSON.stringify(tune));
  app.importMusicianTunes([{ ...copy, id: String(Date.now()) }], [], bandName);
}
/**
 * Copie, en demandant seulement quelle version garder ; `contexts` : répertoires choisis.
 * Rend une promesse : `false` si la personne annule.
 */
export const importFromBand = ({ contexts, ...content }) =>
  app.importCatalogue({
    app: "tune-chest",
    v: 2,
    sets: [],
    ...content,
    placedIn: contexts,
    onImported: () => {},
  });
export { getTuneKey } from "../core/tunes/titles.js";

// Pour la grille libre d'un set
/** Réglages d'affichage de l'espace Groupe ; `fs` : taille des grilles libres. */
export const getBandView = () => app.bandView;
/** Répertoire du groupe, sur les morceaux que tous ses membres connaissent. */
export const showBandTogether = () => updateBandView({ r: "c", s: null });
export const updateBandView = (changes) => app.updateBandView(changes);
export const getBandSetRhythm = (band, set) => app.getBandSetRhythm(band, set);
export const describeBandSetItem = (band, set, itemId) =>
  app.describeBandSetItem(band, set, itemId);
/** Morceaux tels que je les joue : `{ id, title, key, capo, heardKey }`. */
export const listBandSetParts = (band, set) => app.listBandSetParts(band, set);

// Setlists d'un groupe (js/features/setlists/)
/** Cartes des titres d'une setlist : ordre, réglages, retrait. */
export const createSetlistItems = (setlist, refresh) =>
  app.setlistTools.createItems(setlist, refresh);
/** Referme les réglages et le déplacement en cours. */
export const resetSetlistItems = () => app.setlistTools.resetItems();
/** Durée totale. */
export const createSetlistDuration = (setlist) => app.setlistTools.createDurationSummary(setlist);
/** Durées moyennes des présentations, à régler. */
export const createPresentationTimes = (setlist) =>
  app.setlistTools.createPresentationTimes(setlist);
/** Mes rappels avant un titre ; ils ne changent pas la setlist du groupe. */
export const openSetlistReminder = (item, title, onClose) =>
  app.setlistTools.openReminder(item, title, onClose);
/** Toucher `trigger` déplie, dans `card`, un aperçu de l'élément (paroles, partitions, grilles). */
export const mountSetlistListening = (button, item, name) =>
  app.setlistTools.mountListenButton(button, item, name);
export const mountSetlistPreview = (card, options) => app.setlistTools.mountPreview(card, options);
export const addSetlistNote = (setlist, refresh) => app.setlistTools.addNote(setlist, refresh);
export const openSetlistFullScreen = (setlist) => app.setlistTools.openFullScreen(setlist);
export const exportSetlistPdf = (setlist) => app.setlistTools.exportPdf(setlist);
export const printSetlist = (setlist) => app.setlistTools.printSetlist(setlist);
export const shareSetlistText = (setlist) => app.setlistTools.shareText(setlist);
export const sendSetlistToApp = (setlist) => app.setlistTools.sendToApp(setlist);
