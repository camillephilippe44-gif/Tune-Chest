/** « Grille » d'un morceau qui n'en a pas : en mesures, ou libre. */
import { displayTitle } from "../../shared/legacy.js";
import { editTuneGrid } from "../../shared/legacy-band.js";
import { openActionSheet } from "../../shared/legacy-songs.js";
import { openFreeSheet } from "./window.js";

export function chooseGridKind(tune, onClose) {
  const id = String(tune.id);
  openActionSheet(displayTitle(tune.title), [
    {
      label: "📏 Grille en mesures",
      detail: "Mesure par mesure, d’après la partition ou un nombre de mesures connu",
      action: () => editTuneGrid(id),
    },
    {
      label: "✏️ Grille libre",
      detail: "Noter vite une suite d’accords, une partie, un plan, sans durée définie",
      action: () => openFreeSheet(id, { isEditing: true, onClose }),
    },
  ]);
}
