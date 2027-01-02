/** Recherche d'un titre directement sur thesession.org, sans avoir téléchargé la base. */
import { normalizeTitle } from "../../../bridges/common.js";
import { findMeter } from "../../../shared/music/rhythms.js";
import { createTuneRecords } from "../the-session/records.js";
import { THE_SESSION } from "../tunes.js";
import { putUsualFirst } from "../versions/usual-version.js";
import { searchRecords } from "./engine.js";

const SITE = "https://thesession.org";
const FOUND_COUNT = 50;
const MOST_SHOWN = 20;
const DEFAULT_METER = [4, 4];

/** Titres trouvés, sans partition : `[{ tid, title, rhythm, alias }]`, le plus ressemblant d'abord. */
export async function searchOnline(query, signal) {
  const words = encodeURIComponent(query);
  const answer = await fetchJson(`/tunes/search?q=${words}&perpage=${FOUND_COUNT}`, signal);
  return sortFound(answer.tunes || [], query);
}

/** Le site cherche large : on garde l'ordre de l'appli. Calcul pur. */
export function sortFound(tunes, query) {
  const found = tunes.map(({ id, name, alias, type }) => ({
    tid: id,
    src: THE_SESSION,
    title: name,
    n: normalizeTitle(name),
    rhythm: type || "",
    ...(alias && { al: [alias], an: [normalizeTitle(alias)] }),
  }));
  const sorted = searchRecords(found, query);
  return (sorted.length ? sorted : found).slice(0, MOST_SHOWN);
}

/** La fiche complète d'un titre, avec sa partition et ses autres versions. */
export async function fetchRecord(tuneId) {
  const tune = await fetchJson(`/tunes/${encodeURIComponent(tuneId)}`);
  const record = toRecord(tune);
  return record && putUsualFirst(record);
}

export function toRecord({ id, name, type, tunebooks, settings = [] }) {
  const [record] = createTuneRecords(
    settings.map((setting) => ({
      tune_id: id,
      setting_id: setting.id,
      name,
      type,
      meter: (findMeter(type) || DEFAULT_METER).join("/"),
      mode: setting.key,
      abc: setting.abc,
    })),
  );
  if (record && tunebooks) record.tb = Number(tunebooks);
  return record;
}

async function fetchJson(path, signal) {
  const separator = path.includes("?") ? "&" : "?";
  const response = await fetch(`${SITE}${path}${separator}format=json`, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
