/** Morceaux préparés pour la comparaison : une note (0 à 11) par croche, pour chaque version. */
import { readMelody } from "../../../shared/music/abc-melody.js";
import { parseKey, toNote } from "../../../shared/music/keys.js";

const MAX_EIGHTHS = 1200;
const FEWEST_EIGHTHS = 24;

/** Une note longue compte plusieurs fois. */
export function listEighthNotes(abc) {
  const { pitches, durations } = readMelody(abc);
  const notes = [];
  let time = 0;
  for (const [index, pitch] of pitches.entries()) {
    time += durations[index];
    while (notes.length + 0.5 < time) {
      notes.push(toNote(pitch));
      if (notes.length >= MAX_EIGHTHS) return Uint8Array.from(notes);
    }
  }
  return Uint8Array.from(notes);
}

/** Version prête à être comparée, ou `null` si elle est trop courte ou illisible. */
export function prepareVersion({ abc, key }, { id, rank, popularity }) {
  const notes = listEighthNotes(abc);
  if (notes.length < FEWEST_EIGHTHS) return null;
  return { id, notes, rank, popularity, tonic: parseKey(key)?.note ?? -1 };
}

/**
 * Toutes les versions bout à bout. `codes` : chaque groupe de quatre croches, en un seul nombre ;
 * `starts` : début de chaque version, puis fin de la dernière.
 */
export function indexVersions(versions) {
  const length = versions.reduce((sum, { notes }) => sum + notes.length, 0);
  const codes = new Uint16Array(length);
  const starts = new Int32Array(versions.length + 1);
  let offset = 0;
  versions.forEach(({ notes }, index) => {
    starts[index] = offset;
    const count = notes.length;
    // La fin d'un morceau s'enchaîne avec son début : on le joue plusieurs fois.
    for (let i = 0; i < count; i++) {
      const first = notes[i] * 12 + notes[(i + 1) % count];
      codes[offset + i] = (first * 12 + notes[(i + 2) % count]) * 12 + notes[(i + 3) % count];
    }
    offset += count;
  });
  starts[versions.length] = offset;
  return { versions, codes, starts };
}
