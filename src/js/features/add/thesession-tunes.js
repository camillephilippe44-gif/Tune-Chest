/** Morceaux et suites tels que thesession.org les décrit : calculs seulement. */
import { findUsualLength } from "../../core/tunes/usual-length.js";

export const THE_SESSION = "thesession.org";

const METERS = {
  reel: "4/4",
  jig: "6/8",
  "slip jig": "9/8",
  hornpipe: "4/4",
  polka: "2/4",
  slide: "12/8",
  waltz: "3/4",
  mazurka: "3/4",
  polska: "3/4",
  barndance: "4/4",
};
const DEFAULT_METER = "4/4";

/** Numéro de morceau dans une adresse comme https://thesession.org/tunes/27#setting27. */
export const getTuneId = (url) => /\/tunes\/(\d+)/.exec(String(url || ""))?.[1] ?? "";

/** Numéro du morceau joué à une place d'une suite. */
const getSettingTuneId = ({ url, tune }) => getTuneId(url) || String(tune?.id || "");

/** Morceaux du carnet et des suites, une fois chacun : `Map` du numéro vers le titre. */
export function listWantedTunes(tunebook, sets) {
  const wanted = new Map();
  for (const { id, url, name } of tunebook) {
    const tuneId = String(id || getTuneId(url));
    if (tuneId) wanted.set(tuneId, name || "");
  }
  for (const setting of sets.flatMap((set) => set.settings || [])) {
    const tuneId = getSettingTuneId(setting);
    if (tuneId && !wanted.has(tuneId)) wanted.set(tuneId, setting.name || "");
  }
  return wanted;
}

/**
 * Partition ABC d'un morceau ; vide s'il n'en a pas. C'est la première version qui a la durée la
 * plus fréquente.
 */
export function toAbc({ settings, ...tune }) {
  const scores = (settings || []).filter(({ abc }) => abc).map((one) => writeAbc(tune, one));
  return scores[findUsualLength(scores)?.index ?? 0] || "";
}

function writeAbc({ name, type, meter }, { key, abc }) {
  const rhythm = String(type || "").toLowerCase();
  return [
    "X:1",
    `T:${name}`,
    `R:${rhythm}`,
    `M:${meter || METERS[rhythm] || DEFAULT_METER}`,
    "L:1/8",
    `K:${key || ""}`,
    String(abc).replace(/\r/g, ""),
  ].join("\n");
}

/** Morceaux du catalogue qui forment la suite ; `localIds` : numéro The Session → morceau. */
export const listSetTuneIds = (set, localIds) =>
  (set.settings || []).map(({ url }) => localIds.get(getTuneId(url))).filter(Boolean);
