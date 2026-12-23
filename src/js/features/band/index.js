/** Espace 👥 Groupe : agenda, tâches, répertoire et setlists, partagés entre les membres. */
import { provide } from "../../bridges/registry.js";
import { moveToBin } from "./bin.js";
import { knownMembers, loadMembers } from "./members.js";
import { describeSetItems, getSetName, getSetRhythm } from "./repertoire/sets.js";
import { showBand } from "./screen.js";
import { findBandItem, getBands, isBandTab, updateView, view } from "./store.js";

provide({
  // Appelée par js/bridges/screens.js : onglets « bda », « bdt », « bdr » et « bds ».
  showBandScreen: showBand,

  // Navigation, communauté, recherche et travail à plusieurs
  listBands: getBands,
  bandView: view,
  updateBandView: updateView,
  knownBandMembers: knownMembers,
  isBandTab,
  loadBandMembers: loadMembers,
  findBandItem,
  getBandSetName: getSetName,
  getBandSetRhythm: getSetRhythm,
  listBandSetKeys: (band, set) => describeSetItems(band, set).map(({ key }) => key),
  /** `kind` : `c` chanson, `s` set, `m` morceau. */
  moveToBandTrash: moveToBin,
});
