/** Espace 👥 Groupe : agenda, tâches, répertoire, setlists et comptes, partagés entre les membres. */
import { provide } from "../../bridges/registry.js";
import { listMusicians } from "./accounts/expenses.js";
import { openBandFile } from "./band-file-dialog.js";
import { isBandFile } from "./band-file.js";
import { moveToBin } from "./bin.js";
import { knownMembers, listPseudos, loadMembers } from "./members.js";
import { describeSetItems, findBandSet, getSetName, getSetRhythm } from "./repertoire/sets.js";
import { showBand } from "./screen.js";
import { addToPhoneCalendar } from "./agenda/phone-calendar.js";
import { updateSubstituteCopies } from "./substitutes/update-copies.js";
import { openStoreDialog } from "./setlists/store-setlist.js";
import { findBandItem, getBands, isBandTab, updateView, view } from "./store.js";

provide({
  // Appelée par js/bridges/screens.js : onglets « bda », « bdt », « bdr », « bds » et « bdm ».
  showBandScreen: showBand,

  // Navigation, communauté, recherche et travail à plusieurs
  listBands: getBands,
  bandView: view,
  updateBandView: updateView,
  knownBandMembers: knownMembers,
  isBandTab,
  listBandMusicians: (band) => listMusicians(band, listPseudos(band)),
  loadBandMembers: loadMembers,
  updateSubstituteCopies,
  addToPhoneCalendar,
  findBandItem,
  findBandSet: (id) => findBandSet(getBands(), id),
  getBandSetName: getSetName,
  getBandSetRhythm: getSetRhythm,
  listBandSetKeys: (band, set) => describeSetItems(band, set).map(({ key }) => key),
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
