/** Menu « 📤 Exporter » d'une chanson : paroles et grille, partition, texte, envoi dans ReelMate. */
import { openActionSheet } from "../../bridges/songs.js";
import { PRINT_DETAIL, SHARE_LABEL } from "../../shared/print/export-labels.js";
import { shareText } from "../../shared/share-text.js";
import { isOwnSong } from "./library.js";
import { getShownLyrics, hasLyrics } from "./lyrics-versions.js";
import { openPrintDialog } from "./print/print-dialog.js";
import { hasScore, printScore } from "./score/song-score.js";
import { openShareDialog } from "./share-dialog.js";
import { hasGrid } from "./song-grid.js";

export function openSongExport(song) {
  const page = {
    label: hasLyrics(song) ? "🖨 Paroles : imprimer, PDF" : "🖨 Grille : imprimer, PDF",
    detail: PRINT_DETAIL,
    action: () => openPrintDialog(song),
  };
  const score = {
    label: "🖨 Partition : imprimer, PDF",
    detail: PRINT_DETAIL,
    action: () => printScore(song),
  };
  const share = {
    label: `${SHARE_LABEL}${song.pub ? " 🌍" : ""}`,
    detail: isOwnSong(song) ? "À un musicien, ou sur ta page publique" : "À un musicien",
    action: () => openShareDialog(song),
  };
  const text = {
    label: "📝 Paroles en texte",
    detail: "Dans un message ou un mail, avec les accords entre crochets",
    action: () => shareText(`${song.title}\n\n${getShownLyrics(song).ltx}`, "Paroles copiées."),
  };
  openActionSheet(`📤 ${song.title}`, [
    ...(hasLyrics(song) || hasGrid(song) ? [page] : []),
    ...(hasScore(song) ? [score] : []),
    share,
    ...(hasLyrics(song) ? [text] : []),
  ]);
}
