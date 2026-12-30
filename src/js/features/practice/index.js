/** « Réviser » : les partitions, la grille, les paroles et l'enregistrement d'un titre, ensemble. */
import { provide } from "../../bridges/registry.js";
import { listCapos, listParts, readMaterial } from "./material.js";
import { findLatest, openSetlist, openTitles } from "./open.js";

provide({
  // Appelés par js/bridges/practice.js
  practice: { findLatest, openSetlist, openTitles },
  // Ce qu'il y a à montrer pour un titre, pour le Live (js/bridges/live-view.js)
  titleMaterial: { listCapos, listParts, read: readMaterial },
});
