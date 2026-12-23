/**
 * Transforme les données de The Session en fiches (voir ../tunes.js). Calcul pur.
 * Les noms des champs ont changé plusieurs fois sur le site : tous sont acceptés.
 */
import { displayTitle, normalizeTitle } from "../../../shared/legacy.js";
import { normalizeKey } from "../../../shared/legacy-tune.js";
import { THE_SESSION } from "../tunes.js";

const MAX_OTHER_VERSIONS = 8;
const MAX_ALIASES = 12;

/** Le fichier contient une liste, ou un objet qui la contient sous ce nom. */
export const toRows = (data, name) => (Array.isArray(data) ? data : data?.[name] || []);
const readId = (row) => row.tune_id ?? row.tune ?? row.id;

export function createTuneRecords(rows) {
  const settings = new Map();
  for (const row of rows) {
    const id = readId(row);
    if (id == null || !row.abc) continue;
    const list = settings.get(id) || [];
    list.push({ number: Number(row.setting_id ?? row.setting ?? 0), row });
    settings.set(id, list);
  }
  return [...settings].map(([id, list]) => createTuneRecord(id, list)).filter(Boolean);
}

/** La version la plus ancienne est la principale. */
function createTuneRecord(id, settings) {
  const [{ row }, ...others] = settings.sort((a, b) => a.number - b.number);
  const name = String(row.name || row.title || "").trim();
  if (!name) return null;
  const record = {
    k: `${THE_SESSION}|${id}`,
    tid: id,
    src: THE_SESSION,
    title: displayTitle(name),
    n: normalizeTitle(name),
    rhythm: String(row.type || "").toLowerCase() || "?",
    key: normalizeKey(String(row.mode || "")),
    abc: writeAbc(name, row),
  };
  if (others.length) {
    record.alts = others.slice(0, MAX_OTHER_VERSIONS).map(({ number, row: other }) => ({
      sid: number,
      key: normalizeKey(String(other.mode || "")),
      abc: writeAbc(name, other),
    }));
  }
  return record;
}

const writeAbc = (name, { type, meter, mode, abc }) =>
  [
    "X:1",
    `T:${name}`,
    `R:${String(type || "").toLowerCase()}`,
    `M:${meter || "4/4"}`,
    "L:1/8",
    `K:${mode || ""}`,
    String(abc).replace(/\r/g, ""),
  ].join("\n");

const indexById = (records) => new Map(records.map((record) => [String(record.tid), record]));

/** Autres noms : `al` tels quels, `an` simplifiés pour la recherche. */
export function addAliases(records, rows) {
  const byId = indexById(records);
  for (const row of rows) {
    const record = byId.get(String(readId(row) ?? ""));
    const name = String(row.alias ?? row.alternative ?? row.title ?? "").trim();
    if (!record || !name || normalizeTitle(name) === record.n) continue;
    record.al ??= [];
    if (record.al.length < MAX_ALIASES && !record.al.includes(name)) record.al.push(name);
  }
  for (const record of records) {
    if (record.al) record.an = record.al.map(normalizeTitle);
  }
}

/** Nombre de carnets de membres où est chaque morceau. */
export function addPopularity(records, rows) {
  const byId = indexById(records);
  for (const row of rows) {
    const record = byId.get(String(readId(row) ?? ""));
    const count = Number(row.tunebooks ?? row.count ?? row.popularity ?? 0);
    if (record && count > 0) record.tb = count;
  }
}

/**
 * Disques où est chaque morceau : `[{ k: numéro, l: [[artiste, disque, piste, titre, place]] }]`.
 * Une piste sans numéro de morceau (chanson…) a pour clé « n: » et un rang.
 */
export function createDiscRecords(rows) {
  const discs = new Map();
  let unlinkedCount = 0;
  for (const row of rows) {
    const name = typeof row.tune === "string" ? row.tune.trim() : "";
    let id = row.tune_id ?? (typeof row.tune === "number" ? row.tune : null);
    if (id == null || id === "") {
      if (!name) continue;
      unlinkedCount += 1;
      id = `n:${unlinkedCount}`;
    }
    const artist = String(row.artist || row.artist_name || "").trim();
    const title = row.recording || row.album || row.recording_name || row.name || "";
    const disc = [artist, String(title).trim(), ...readTrack(row, name)];
    if (!disc[0] && !disc[1]) continue;
    addDisc(discs, String(id), disc);
  }
  return [...discs].map(([k, l]) => ({ k, l }));
}

/** `[piste, titre, place dans la piste]` ; la place vaut 0 si elle est inconnue. */
function readTrack({ track, number }, name) {
  const position = track != null && number != null ? Number(number) || 0 : 0;
  return [String(track ?? number ?? ""), name, position];
}

function addDisc(discs, id, disc) {
  const list = discs.get(id) || [];
  if (list.some((known) => known.every((value, index) => value === disc[index]))) return;
  list.push(disc);
  discs.set(id, list);
}
