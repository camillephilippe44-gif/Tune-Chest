/**
 * Ajoute au catalogue ce qui a été reçu, sans rien perdre de ce qu'on a déjà.
 *
 * `received` : `{ tunes, sets, sl | setlists, songs, kelly, from, onImported }`.
 * `placedIn` : répertoires, quand ils sont déjà choisis ; la fenêtre ne demande plus que la version à
 * garder, s'il y a un doute.
 * `from` : pseudo de l'expéditeur. `onImported` : appelé à la fin, à la place du message habituel.
 */
import { findTune, refreshNavigation, saveData } from "../../bridges/common.js";
import { normalizeAbc } from "../../shared/music/abc-text.js";
import { askImport } from "./import-dialog.js";
import { importSets } from "./sets.js";
import { importCeilidhPrograms, importSetlists, importSongs } from "./setlists.js";
import { showReport } from "./report.js";
import { ADD_VERSION, findConflicts, findNewTunes, importTunes } from "./tunes.js";

/** Rend `false` si la personne a annulé. */
export async function importCatalogue(received) {
  const conflicts = findConflicts(received);
  // Ce qui vient de moi (fichier, autre profil) garde ses propres répertoires.
  const mustAsk = conflicts.length || received.from;
  let answer = { choices: {} };
  if (received.placedIn) answer = await askVersions(received, conflicts);
  else if (mustAsk) {
    answer = await askImport(received, conflicts, findNewTunes(received, conflicts));
  }
  if (!answer) return false;
  const { choices, learning, isDraft = false, isToLearn = false, contexts = [] } = answer;
  const options = { isDraft, isToLearn, contexts, learning };
  runImport({ ...received, ...options }, conflicts, choices);
  return true;
}

/** Rien à demander si la version reçue complète la mienne, ou si je l'ai déjà. */
async function askVersions(received, conflicts) {
  const undecided = conflicts.filter(mustChoose);
  const choices = Object.fromEntries(conflicts.map(({ index }) => [index, ADD_VERSION]));
  const answer = undecided.length ? await askImport(received, undecided, []) : { choices: {} };
  return answer && { contexts: received.placedIn, choices: { ...choices, ...answer.choices } };
}

function mustChoose({ kind, mine, received }) {
  if (kind === "grid" || !mine.abc) return false;
  const notes = normalizeAbc(received.abc);
  return [mine, ...(mine.alts || [])].every(({ abc }) => normalizeAbc(abc) !== notes);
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
