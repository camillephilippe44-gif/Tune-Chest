/** Paroles trouvées sur internet (base libre LRCLIB). Aucun accès à l'écran. */
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { normalizeText } from "../song-text.js";

const SERVICE = "https://lrclib.net/api/search?q=";
const TIMEOUT_MS = 12000;
const TOO_MANY_REQUESTS = 429;
/** En dessous, ce n'est pas une chanson entière : un refrain, ou une note. */
const SHORTEST_TEXT = 120;
/** Deux textes qui commencent pareil sont la même version. */
const COMPARED_LENGTH = 150;
const MAX_VERSIONS = 12;

const PROBLEMS = {
  busy: "Trop de recherches d’affilée. Réessaie dans une minute.",
  offline: "Pas de connexion. Ta chanson est gardée : tu pourras chercher ses paroles plus tard.",
  failed: "La recherche n’a pas répondu. Réessaie dans un instant.",
};

/** Rend `{ versions }`, ou `{ problem }` : ce qu'il faut dire à la personne. */
export async function searchLyrics(title) {
  if (navigator.onLine === false) return { problem: PROBLEMS.offline };
  try {
    const response = await fetch(SERVICE + encodeURIComponent(title.trim()), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === TOO_MANY_REQUESTS) return { problem: PROBLEMS.busy };
    if (!response.ok) return { problem: PROBLEMS.failed };
    return { versions: groupVersions(await response.json(), title) };
  } catch (error) {
    console.warn("LRCLIB", error);
    return { problem: PROBLEMS.failed };
  }
}

const getTextKey = (text) => normalizeTitle(text).replace(/\s/g, "").slice(0, COMPARED_LENGTH);

/**
 * Une version par texte différent : `{ title, artists, text }`. D'abord celles qui ont exactement le
 * titre cherché, puis les plus souvent chantées.
 */
export function groupVersions(records, wantedTitle) {
  const wanted = normalizeTitle(wantedTitle);
  const versions = new Map();
  for (const { trackName, artistName, plainLyrics } of records) {
    const text = normalizeText(plainLyrics).trim();
    if (text.length < SHORTEST_TEXT) continue;
    const key = getTextKey(text);
    const known = versions.get(key) || { title: trackName, artists: [], text, count: 0 };
    known.count += 1;
    known.isExact ||= normalizeTitle(trackName) === wanted;
    if (artistName && !known.artists.includes(artistName)) known.artists.push(artistName);
    versions.set(key, known);
  }
  return [...versions.values()]
    .sort((a, b) => Number(b.isExact) - Number(a.isExact) || b.count - a.count)
    .slice(0, MAX_VERSIONS)
    .map(({ title, artists, text }) => ({ title, artists, text }));
}

/** Recherche ordinaire, dans le navigateur. */
export const getWebSearchAddress = (title) =>
  `https://www.google.com/search?q=${encodeURIComponent(`"${title.trim()}" lyrics`)}`;
