/** Menu « 📤 Exporter » d'un morceau : partition, grille, envoi dans ReelMate, fichiers. */
import { displayTitle } from "../../bridges/common.js";
import { listGrids, openGridOutput } from "../../bridges/grids.js";
import { openActionSheet } from "../../bridges/sets.js";
import { printTune } from "../../bridges/tune.js";
import { PRINT_DETAIL, SHARE_DETAIL, SHARE_LABEL } from "../../shared/print/export-labels.js";
import { exportAbc, exportMusicXml } from "./files.js";
import { openSessionDialog } from "./the-session.js";
import { openShareWindow } from "./window.js";

/** `grid` : celle qu'on a sous les yeux, proposée en premier. */
export function openTuneExport(tune, { grid } = {}) {
  const exportedGrid = grid || listGrids(tune)[0];
  const score = tune.abc && {
    label: "🖨 Partition : imprimer, PDF",
    detail: PRINT_DETAIL,
    action: () => printTune(tune),
  };
  const chords = exportedGrid && {
    label: "🖨 Grille : imprimer, PDF",
    detail: PRINT_DETAIL,
    action: () => openGridOutput(tune, exportedGrid),
  };
  const files = [
    {
      label: "📝 Fichier ABC",
      detail: "Les notes en texte, pour un mail ou une autre appli",
      action: () => exportAbc(tune),
    },
    {
      label: "🎼 Fichier MusicXML",
      detail: "Pour MuseScore ou un autre logiciel de partition",
      action: () => exportMusicXml([tune], tune.title),
    },
    {
      label: "🎻 Proposer sur The Session",
      detail: "Copie les notes, puis ouvre le site",
      action: () => openSessionDialog(tune),
    },
  ];
  const actions = [
    ...(grid ? [chords, score] : [score, chords]),
    {
      label: SHARE_LABEL,
      detail: SHARE_DETAIL,
      action: () => openShareWindow({ tunes: [tune], label: tune.title }),
    },
    ...(tune.abc ? files : []),
  ];
  openActionSheet(`📤 ${displayTitle(tune.title)}`, actions.filter(Boolean));
}
