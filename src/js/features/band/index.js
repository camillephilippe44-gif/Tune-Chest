/** Espace 👥 Groupe : agenda, tâches, répertoire, setlists et comptes, partagés entre les membres. */
import { provide } from "../../bridges/registry.js";
import { listMusicians } from "./accounts/expenses.js";
import { openMusiciansDialog } from "./accounts/musicians-dialog.js";
import { createBandChoice, getChosenBand } from "./band-choice.js";
import { openBandFile } from "./band-file-dialog.js";
import { isBandFile } from "./band-file.js";
import { moveToBin } from "./bin.js";
import {
  findByFirstName,
  getFirstName,
  loadFirstNames,
  loadNamesOf,
  loadNamesOfPseudos,
  readFirstNames,
  writeFirstNames,
} from "./first-names.js";
import { knownMembers, listPseudos, loadMembers } from "./members.js";
import {
  describeSetItems,
  listSetParts,
  findBandSet,
  getSetName,
  getSetRhythm,
} from "./repertoire/sets.js";
import { showBand, showChecklists, showNotepad } from "./screen.js";
import { canUseCapo } from "./my-instruments.js";
import { addToPhoneCalendar } from "./agenda/phone-calendar.js";
import { updateSubstituteCopies } from "./substitutes/update-copies.js";
import { openStoreDialog } from "./setlists/store-setlist.js";
import { loadCatalogs } from "./repertoire/catalogs.js";
import { findBandItem, getBands, isBandTab, updateView, view } from "./store.js";

provide({
  // Appelée par js/bridges/screens.js : onglets « bda », « bdt », « bdr », « bds », « bdp » et « bdm ».
  showBandScreen: showBand,

  openBandNotepad: showNotepad,
  openBandChecklists: showChecklists,

  /** Choix du groupe, en haut du Live et du dictaphone (js/bridges/band-choice.js). */
  bandChoice: { create: createBandChoice, getChosen: getChosenBand },

  // Navigation, communauté, recherche et travail à plusieurs
  listBands: getBands,
  bandView: view,
  updateBandView: updateView,
  knownBandMembers: knownMembers,
  isBandTab,
  openBandMusicians: openMusiciansDialog,
  listBandMusicians: (band) => listMusicians(band, listPseudos(band)),
  loadBandMembers: loadMembers,
  getBandFirstName: getFirstName,
  loadBandFirstNames: loadFirstNames,
  // js/bridges/band-names.js
  findBandMusicianByName: findByFirstName,
  loadBandNamesOf: loadNamesOf,
  loadBandNamesOfPseudos: loadNamesOfPseudos,
  readBandFirstNames: readFirstNames,
  writeBandFirstNames: writeFirstNames,
  updateSubstituteCopies,
  addToPhoneCalendar,
  findBandItem,
  loadMemberCatalogs: loadCatalogs,
  findBandSet: (id) => findBandSet(getBands(), id),
  getBandSetName: getSetName,
  getBandSetRhythm: getSetRhythm,
  listBandSetParts: listSetParts,
  canUseCapoInBand: canUseCapo,
  /** Morceau d'un set : `{ item, tune, title, rhythm, key }`. */
  describeBandSetItem: (band, set, itemId) =>
    describeSetItems(band, set).find(({ item }) => item.id === itemId),
  /** `kind` : `c` chanson, `s` set, `m` morceau, `l` setlist. */
  moveToBandTrash: moveToBin,
  /** Range une setlist personnelle dans un groupe. */
  storeSetlistInBand: openStoreDialog,
  // Fichier d'un groupe, choisi dans ⚙️ → Sauvegardes
  isBandFile,
  openBandFile,
});
