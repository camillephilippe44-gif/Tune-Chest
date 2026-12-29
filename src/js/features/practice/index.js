/** « Réviser » : les partitions, la grille, les paroles et l'enregistrement d'un titre, ensemble. */
import { provide } from "../../bridges/registry.js";
import { findLatest, openSetlist, openTitles } from "./open.js";

// Appelés par js/bridges/practice.js
provide({ practice: { findLatest, openSetlist, openTitles } });
