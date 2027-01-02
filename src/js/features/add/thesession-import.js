/** Importe le carnet et les suites d'un membre de thesession.org. */
import {
  displayTitle,
  findTune,
  getSets,
  getTunes,
  guessSetCategory,
  normalizeTitle,
  refreshNavigation,
  saveData,
} from "../../bridges/common.js";
import { loadTuneDatabases, parseAbc, putUsualFirst } from "../../bridges/search.js";
import { fetchSets, fetchTune, fetchTunebook } from "./thesession-api.js";
import { listSetTuneIds, listWantedTunes, THE_SESSION, toAbc } from "./thesession-tunes.js";

const PROGRESS_STEP = 5;
const MIN_SET_TUNES = 2;

/**
 * `options` : `{ withTunebook, withSets, isToLearn }` ; `say` affiche l'avancement.
 * Rend le compte des morceaux et des suites : `{ added, known, missing, sets }`.
 */
export async function importMember(memberId, options, say) {
  const { tunebook, sets } = await fetchCollection(memberId, options, say);
  const wanted = listWantedTunes(tunebook, sets);
  const { localIds, ...counts } = await importTunes(wanted, options.isToLearn, say);
  const setCount = importSets(sets, localIds);
  saveData();
  refreshNavigation();
  return { ...counts, sets: setCount };
}

async function fetchCollection(memberId, { withTunebook, withSets }, say) {
  let tunebook = [];
  let sets = [];
  if (withTunebook) {
    say("Carnet…");
    tunebook = await fetchTunebook(memberId, (count) => say(`Carnet… ${count} morceaux`));
  }
  if (withSets) {
    say("Suites…");
    try {
      sets = await fetchSets(memberId, (count) => say(`Suites… ${count}`));
    } catch (error) {
      console.warn("Suites The Session illisibles", error);
    }
  }
  return { tunebook, sets };
}

/** `localIds` : numéro The Session → identifiant dans le catalogue. */
async function importTunes(wanted, isToLearn, say) {
  const records = await loadTheSessionRecords();
  const localIds = new Map();
  const counts = { added: 0, known: 0, missing: 0 };
  let position = 0;
  for (const [tuneId, name] of wanted) {
    position += 1;
    if (position % PROGRESS_STEP === 0) say(`Morceaux… ${position} / ${wanted.size}`);
    const known = findKnownTune(tuneId, name);
    const tune = known ?? (await createTune(tuneId, records.get(tuneId), isToLearn));
    if (!tune) {
      counts.missing += 1;
      continue;
    }
    if (known) known.tsid ||= tuneId;
    else getTunes().push(tune);
    counts[known ? "known" : "added"] += 1;
    localIds.set(tuneId, String(tune.id));
  }
  return { ...counts, localIds };
}

async function loadTheSessionRecords() {
  const records = (await loadTuneDatabases()).filter((record) => record.src === THE_SESSION);
  return new Map(records.map((record) => [String(record.tid), record]));
}

const findKnownTune = (tuneId, name) =>
  getTunes().find((tune) => String(tune.tsid) === tuneId) ||
  getTunes().find((tune) => name && normalizeTitle(tune.title) === normalizeTitle(name));

/** Prend la partition dans la base de l'appli, sinon sur le site. */
async function createTune(tuneId, record, isToLearn) {
  const abc = (record && putUsualFirst(record).abc) || (await fetchAbc(tuneId));
  const [tune] = abc ? parseAbc(abc) : [];
  if (!tune) return null;
  Object.assign(tune, {
    title: displayTitle(record?.title || tune.title),
    src: THE_SESSION,
    tsid: tuneId,
    added: Date.now(),
  });
  if (isToLearn) tune.learn = true;
  return tune;
}

async function fetchAbc(tuneId) {
  try {
    return toAbc(await fetchTune(tuneId));
  } catch {
    return "";
  }
}

/** Ajoute les suites d'au moins deux morceaux qui n'existent pas déjà. Rend leur nombre. */
function importSets(sets, localIds) {
  let count = 0;
  for (const set of sets) {
    const ids = listSetTuneIds(set, localIds);
    const name = String(set.name || "").trim() || joinTitles(ids);
    if (ids.length < MIN_SET_TUNES || isKnownSet(name, ids)) continue;
    getSets().push({ name, ids, cat: guessSetCategory(ids), t: Date.now() });
    count += 1;
  }
  return count;
}

const joinTitles = (ids) => ids.map((id) => findTune(id)?.title || "").join(" / ");
const isKnownSet = (name, ids) =>
  getSets().some((set) => set.name === name && set.ids.join() === ids.join());
