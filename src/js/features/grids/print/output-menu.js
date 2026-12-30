/** Menu « 📤 » d'une grille : imprimer, faire un PDF, envoyer à un musicien. */
import { displayTitle } from "../../../bridges/common.js";
import { shareTune } from "../../../bridges/sharing.js";
import { openActionSheet } from "../action-sheet.js";
import { EXPORT, openGridOutput, PRINT } from "./output-dialog.js";

/** `isReadOnly` : la grille d'un autre musicien, qu'on n'envoie pas à sa place. */
export function chooseOutput(tune, grid, { isReadOnly }) {
  const actions = [
    {
      label: "🖨 Imprimer",
      detail: "Taille, orientation et diagrammes au choix.",
      action: () => openGridOutput(tune, grid, PRINT),
    },
    {
      label: "📄 Exporter en PDF",
      detail: "À enregistrer, ou à envoyer par message ou par mail.",
      action: () => openGridOutput(tune, grid, EXPORT),
    },
    {
      label: "📤 Partager dans ReelMate",
      detail: "Le morceau et ses grilles visibles, par lien ou QR code.",
      action: () => shareTune(tune),
    },
  ];
  openActionSheet(displayTitle(tune.title), isReadOnly ? actions.slice(0, 2) : actions);
}
