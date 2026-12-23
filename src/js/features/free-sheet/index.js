/** Grille libre d'un set du groupe, d'une chanson ou d'un morceau. */
import { provide } from "../../bridges/registry.js";
import { chooseGridKind } from "./kind-menu.js";
import { createSheet } from "./sheet-view.js";
import { hasFreeSheet } from "./subject.js";
import { openFreeSheet } from "./window.js";

provide({
  // Groupe et chansons (js/bridges/band.js, js/bridges/songs.js)
  openFreeSheet,
  createFreeSheet: createSheet,

  // Morceaux et grilles en mesures (js/features/grids/)
  hasFreeSheet,
  chooseGridKind,
});
