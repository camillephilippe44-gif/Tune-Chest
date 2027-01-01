/** Nouvelle grille d'un morceau : en mesures, ou libre. */
import { displayTitle } from "../../bridges/common.js";
import { addTuneGrid } from "../../bridges/band.js";
import { openActionSheet } from "../../bridges/songs.js";
import { addFreeGrid } from "../../shared/free-grids.js";
import { openFreeSheet } from "./window.js";

/** `onStart` : avant d'ouvrir la nouvelle grille ; `onClose` : quand la grille libre se ferme. */
export function chooseGridKind(tune, { onClose, onStart = () => {} }) {
  const id = String(tune.id);
  openActionSheet(displayTitle(tune.title), [
    {
      label: "📏 Grille en mesures",
      detail: "Mesure par mesure, d’après la partition ou un nombre de mesures connu",
      action() {
        onStart();
        addTuneGrid(id);
      },
    },
    {
      label: "✏️ Grille libre",
      detail: "Noter vite une suite d’accords, une partie, un plan, sans durée définie",
      action() {
        onStart();
        openFreeSheet(id, { version: addFreeGrid(tune), isEditing: true, onClose });
      },
    },
  ]);
}
