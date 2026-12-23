/** Espace 👥 Groupe : agenda, tâches, répertoire et setlists, partagés entre les membres. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { moveToBin } from "./bin.js";
import { knownMembers, loadMembers } from "./members.js";
import { getSetName } from "./repertoire/sets.js";
import { showBand } from "./screen.js";
import { findBandItem, getBands, isBandInvitation, isBandTab, view } from "./store.js";

exposeToLegacy({
  // Appelée par show() (js/legacy/07-catalogue.js) : onglets « bda », « bdt », « bdr » et « bds ».
  vBand: showBand,

  // Navigation, communauté, recherche et travail à plusieurs
  BDS: getBands,
  BDV: view,
  BDM: knownMembers,
  isBdT: isBandTab,
  bdInv: isBandInvitation,
  bdMem: loadMembers,
  bdSong: findBandItem,
  zNm: getSetName,
  /** `kind` : `c` chanson, `s` set, `m` morceau. */
  bdTrash: moveToBin,
});
