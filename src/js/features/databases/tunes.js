/**
 * Morceaux des bases de recherche : The Session, et les fichiers ABC importés.
 *
 * Fiche : `k` clé, `src` base, `tid` numéro sur The Session, `title`, `n` titre simplifié,
 * `rhythm`, `key`, `abc`, `alts` autres versions, `al` et `an` autres noms, `tb` nombre de carnets.
 */
import { TUNES, readAll, replaceRecords } from "../../shared/database.js";
import { normalizeTitle } from "../../bridges/common.js";

export const THE_SESSION = "thesession.org";

/** Toutes les fiches, gardées en mémoire ; `null` tant qu'elles n'ont pas été lues. */
let records = null;
/** Fiches de The Session par numéro, et par titre simplifié. */
let index = null;

export async function loadTunes() {
  if (records) return records;
  let stored = [];
  try {
    stored = await readAll(TUNES);
  } catch (error) {
    console.warn("Bases de morceaux illisibles", error);
  }
  records ??= stored;
  index ??= createIndex(records);
  return records;
}

/** Remplace les morceaux de ces bases. */
export async function replaceTunes(newRecords, sources) {
  await replaceRecords(TUNES, newRecords, ({ src }) => sources.includes(src));
  records = null;
  index = null;
}

function createIndex(all) {
  const byId = new Map();
  const byTitle = new Map();
  for (const record of all) {
    if (record.src !== THE_SESSION) continue;
    byId.set(String(record.tid), record);
    byTitle.set(record.n, [...(byTitle.get(record.n) || []), record]);
  }
  return { byId, byTitle };
}

/** Fiches de The Session, par numéro de morceau. */
export async function loadSessionTunes() {
  await loadTunes();
  return index.byId;
}

/** Fiches de The Session d'un titre simplifié, si la base est déjà lue. */
export const listSessionRecordsByTitle = (title) => index?.byTitle.get(title) || [];

/** Numéro d'un morceau sur The Session, si la base est déjà lue. */
export function findSessionId(tune) {
  if (tune.tsid) return tune.tsid;
  const sameTitle = index?.byTitle.get(normalizeTitle(tune.title)) || [];
  const found = sameTitle.find(({ key }) => key === tune.key) || sameTitle[0];
  return found ? found.tid : null;
}
export async function loadSessionId(tune) {
  await loadTunes();
  return findSessionId(tune);
}

/**
 * Toutes les versions d'un morceau : celles de sa fiche si son numéro est connu, sinon celles de
 * toutes les fiches du même titre. `isLoaded` : la base est sur l'appareil.
 */
export async function loadSessionVersions(tune) {
  await loadTunes();
  const linked = index.byId.get(String(tune.tsid));
  const records = linked ? [linked] : index.byTitle.get(normalizeTitle(tune.title)) || [];
  const versions = records.flatMap(({ alts = [], abc, key, rhythm }) =>
    [{ abc, key }, ...alts].map((version) => ({ rhythm, ...version })),
  );
  return { versions, isLoaded: index.byId.size > 0 };
}
