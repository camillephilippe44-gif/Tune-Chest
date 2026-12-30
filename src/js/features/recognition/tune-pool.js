/** Tous les morceaux comparables à un son ou à une mélodie : les bases et le catalogue. */
import { getTunes, normalizeTitle } from "../../bridges/common.js";
import { isTuneOfRecord } from "../../shared/catalog-tunes.js";
import { loadTuneDatabases } from "../../bridges/search.js";

/**
 * Rend `{ k: clé, title, rhythm, key, abc, mine, rec, db, books, otherVersions }`.
 * `mine` : identifiant du morceau du catalogue ; `rec` : fiche de la base, s'il n'y est pas ;
 * `db` : fiche de la base ; `books` : nombre de carnets de The Session où il figure.
 */
export async function loadTunePool() {
  const records = await loadTuneDatabases();
  const tunes = getTunes().filter((tune) => tune.abc);
  const linkedTunes = tunes.filter((tune) => tune.tsid);
  const tunesById = new Map(linkedTunes.map((tune) => [String(tune.tsid), tune]));
  const tunesByTitle = new Map();
  for (const tune of tunes) {
    const title = normalizeTitle(tune.title);
    tunesByTitle.set(title, [...(tunesByTitle.get(title) || []), tune]);
  }
  const findByTitle = (record) =>
    tunesByTitle.get(record.n)?.find((tune) => isTuneOfRecord(tune, record));
  const knownRecords = records.filter(({ tid }) => tid != null);
  const recordsById = new Map(knownRecords.map((record) => [String(record.tid), record]));
  const findRecord = ({ tsid }) => recordsById.get(String(tsid));

  const seen = new Set();
  const pool = records.map((record) => {
    const tune = tunesById.get(String(record.tid)) || findByTitle(record);
    if (!tune) return { ...createEntry(record.k, record, record), rec: record, db: record };
    seen.add(tune.id);
    return { ...createOwnEntry(record.k, tune, findRecord(tune)), db: record };
  });
  const others = tunes.filter((tune) => !seen.has(tune.id));
  return [...pool, ...others.map((tune) => createOwnEntry(`m|${tune.id}`, tune, findRecord(tune)))];
}

const createEntry = (k, { title, rhythm, key, abc }, record) => ({
  k,
  title,
  rhythm,
  key,
  abc,
  mine: null,
  rec: null,
  books: record?.tb || 0,
  otherVersions: record?.alts || [],
});
/** Morceau du catalogue : la version de la base s'ajoute aux autres. */
function createOwnEntry(k, tune, record) {
  const entry = createEntry(k, tune, record);
  const { abc, key } = record || {};
  const otherVersions = record ? [{ abc, key }, ...entry.otherVersions] : [];
  return { ...entry, mine: tune.id, otherVersions };
}

/** Change quand un morceau est ajouté ou corrigé. */
export function getPoolSignature(pool) {
  const length = getTunes().reduce((sum, { abc }) => sum + (abc || "").length, 0);
  return `${pool.length}|${pool.filter(({ db }) => db).length}|${length}`;
}
