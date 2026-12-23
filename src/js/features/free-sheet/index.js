/** Grille libre d'un set du groupe, d'une chanson ou d'un morceau. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { chooseGridKind } from "./kind-menu.js";
import { createSheet } from "./sheet-view.js";
import { hasFreeSheet } from "./subject.js";
import { openFreeSheet } from "./window.js";

exposeToLegacy({
  // Groupe et chansons (js/shared/legacy-band.js, js/shared/legacy-songs.js)
  openFreeSheet,
  createFreeSheet: createSheet,

  // Morceaux et grilles en mesures (js/features/grids/)
  tzHas: hasFreeSheet,
  gPick: chooseGridKind,
  zGrid: (id, isEditing, onClose) => openFreeSheet(id, { isEditing, onClose }),
});
