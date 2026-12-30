/** Menu « 📤 Exporter » d'une setlist. */
import { openActionSheet } from "../../bridges/songs.js";
import { PRINT_DETAIL, SHARE_LABEL } from "../../shared/print/export-labels.js";
import { openOutputDialog } from "./print/output-dialog.js";
import { sendToApp, shareText } from "./share.js";

export const openSetlistExport = (setlist) =>
  openActionSheet(`📤 ${setlist.name}`, [
    {
      label: "🖨 Setlist : imprimer, PDF",
      detail: PRINT_DETAIL,
      action: () => openOutputDialog(setlist),
    },
    {
      label: SHARE_LABEL,
      detail: "À un musicien, avec les suites et les morceaux",
      action: () => sendToApp(setlist),
    },
    {
      label: "📝 Setlist en texte",
      detail: "La liste des titres, dans un message ou un mail",
      action: () => shareText(setlist),
    },
  ]);
