/**
 * Ajoute au catalogue ce qui a été reçu, sans rien perdre de ce qu'on a déjà.
 *
 * `received` : `{ tunes, sets, sl | setlists, songs, kelly, from, onImported }`.
 * `from` : pseudo de l'expéditeur. `onImported` : appelé à la fin, à la place du message habituel.
 */
import { refreshNavigation, saveData } from "../../bridges/common.js";
import { askConflicts } from "./conflict-dialog.js";
import { importSets } from "./sets.js";
import { importCeilidhPrograms, importSetlists, importSongs } from "./setlists.js";
import { showReport } from "./report.js";
import { findConflicts, importTunes } from "./tunes.js";

export function importCatalogue(received) {
  const conflicts = findConflicts(received);
  if (!conflicts.length) {
    runImport(received, conflicts, {});
    return;
  }
  askConflicts(conflicts, received.from, (choices) => runImport(received, conflicts, choices));
}

function runImport(received, conflicts, choices) {
  const { counts, tuneIds } = importTunes(received, conflicts, choices);
  const { addedCount, setIds } = importSets(received, tuneIds);
  counts.sets = addedCount;
  counts.setlists = importSetlists(received, tuneIds, setIds);
  counts.songs = importSongs(received);
  counts.ceilidhs = importCeilidhPrograms(received, tuneIds);
  saveData();
  refreshNavigation();
  showReport(received, counts);
  received.onImported?.();
}
