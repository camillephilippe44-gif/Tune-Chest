/** Ce que « S'entraîner » emprunte aux autres écrans : dessin, accords, versions. */
import { app } from "./registry.js";
import { hasGrid } from "./tune.js";
import { removeWrittenChords } from "../shared/music/written-chords.js";
import { readParts } from "../shared/abc/parts.js";

export { createMelodyButton } from "../shared/playback/buttons.js";
export { addButtonNumbers, getTablatureOptions } from "./scores.js";
export {
  getCountInButton,
  getPlayableAbc,
  hasAccompaniment,
  hasGrid,
  renderPlayableScore,
  setPlaybackSpeed,
  togglePlayback,
} from "./tune.js";
export { followPlayback, listChordEvents, stopFollowing } from "./sets.js";
export { updateWakeLock } from "./scores.js";

/** Partition telle qu'elle est montrée, accords de la grille compris. */
export const getDisplayedAbc = (tune) => app.grids.getDisplayedAbc(tune);
export const removeChords = (abc) => removeWrittenChords(abc);
export const listMeasuredParts = (abc) => readParts(abc);

/**
 * Accords à jouer pour chaque partition, `null` pour ceux qu'elle contient ; rend `null` si ceux
 * écrits dans les partitions suffisent.
 * `plays` : `[{ tune, abc }]`.
 */
export function listAccompaniment(plays) {
  if (!plays.some(({ tune }) => hasGrid(tune) && !tune.accOff)) return null;
  // Un morceau joué plusieurs fois n'est lu qu'une fois.
  const known = new Map();
  return plays.map(({ tune, abc }) => {
    if (!known.has(abc)) known.set(abc, readAccompaniment(tune, abc));
    return known.get(abc);
  });
}

function readAccompaniment(tune, abc) {
  if (tune.accOff) return [];
  try {
    return app.listTuneChords(tune, abc);
  } catch (error) {
    console.warn("Accompagnement impossible", error);
    return [];
  }
}
