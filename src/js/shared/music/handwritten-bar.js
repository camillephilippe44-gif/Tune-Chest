/** Range des accords écrits à la main dans une mesure. Aucun accès à l'écran. */
import { readChordTiming, setChordColor } from "../chord-timing.js";
import { CONTINUES, fillBar, getBeatIndex, listParts, setChord } from "./bar-places.js";

/**
 * Une mesure entière se découpe selon le nombre d'accords ; découpée, elle garde ses places, et l'on
 * écrit à partir de `part`. La couleur ne s'écrit pas à la main : chaque place garde la sienne.
 */
export function writeIntoBar(bar, part, chords) {
  const colored = chords.map((chord, index) => {
    const before = listParts(bar)[part + index]?.chord;
    if (!before || chord === CONTINUES) return chord;
    return setChordColor(chord, readChordTiming(before).color);
  });
  if (listParts(bar).length < 2) return fillBar(bar, "", colored);
  return colored
    .slice(0, listParts(bar).length - part)
    .reduce((current, chord, index) => setChord(current, part + index, chord), bar);
}

/** Temps du dernier accord écrit. */
export function getLastBeat(bar, part, count) {
  return getBeatIndex(bar, Math.min(part + count, listParts(bar).length) - 1);
}
