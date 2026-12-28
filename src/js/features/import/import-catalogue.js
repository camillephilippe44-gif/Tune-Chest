/**
 * Ajoute au catalogue ce qui a été reçu, sans rien perdre de ce qu'on a déjà.
 *
 * `received` : `{ tunes, sets, sl | setlists, songs, kelly, from, onImported }`.
 * `choice` : `{ contexts, isNewVersion(conflit) }`, quand les choix sont déjà faits : la fenêtre ne
 * s'ouvre pas, et rien n'est remplacé.
 * `from` : pseudo de l'expéditeur. `onImported` : appelé à la fin, à la place du message habituel.
 */
import { findTune, refreshNavigation, saveData } from "../../bridges/common.js";
import { askImport } from "./import-dialog.js";
import { importSets } from "./sets.js";
import { importCeilidhPrograms, importSetlists, importSongs } from "./setlists.js";
import { showReport } from "./report.js";
import { ADD_VERSION, findConflicts, findNewTunes, importTunes, KEEP } from "./tunes.js";

/** Rend `false` si la personne a annulé. */
export async function importCatalogue(received) {
  const conflicts = findConflicts(received);
  // Ce qui vient de moi (fichier, autre profil) garde ses propres répertoires.
  const mustAsk = conflicts.length || received.from;
  let answer = { choices: {} };
  if (received.choice) answer = applyChoice(received.choice, conflicts);
  else if (mustAsk) {
    answer = await askImport(received, conflicts, findNewTunes(received, conflicts));
  }
  if (!answer) return false;
  const { choices, learning, isDraft = false, isToLearn = false, contexts = [] } = answer;
  const options = { isDraft, isToLearn, contexts, learning };
  runImport({ ...received, ...options }, conflicts, choices);
  return true;
}

function applyChoice({ contexts, isNewVersion }, conflicts) {
  const decide = (conflict) =>
    conflict.kind === "grid" || isNewVersion(conflict) ? ADD_VERSION : KEEP;
  return {
    contexts,
    choices: Object.fromEntries(conflicts.map((conflict) => [conflict.index, decide(conflict)])),
  };
}

function runImport(received, conflicts, choices) {
  const { counts, tuneIds } = importTunes(received, conflicts, choices);
  const { addedCount, setIds } = importSets(received, tuneIds);
  fileTunes(received.contexts, Object.values(tuneIds));
  counts.sets = addedCount;
  counts.setlists = importSetlists(received, tuneIds, setIds);
  counts.songs = importSongs(received);
  counts.ceilidhs = importCeilidhPrograms(received, tuneIds);
  saveData();
  refreshNavigation();
  showReport(received, counts);
  received.onImported?.();
}

/** Range les morceaux, nouveaux ou non, dans les répertoires choisis. */
function fileTunes(contexts, ids) {
  if (!contexts.length) return;
  for (const tune of ids.map((id) => findTune(id)).filter(Boolean)) {
    tune.ctx = [...new Set([...(tune.ctx || []), ...contexts])];
  }
}
