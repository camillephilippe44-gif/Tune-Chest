/** Accords possibles selon le mode. Calcul pur. */
import { FLAT_NAMES } from "../../../shared/music/chord-names.js";
import { getKeyNoteNames } from "../../../shared/music/key-chords.js";
import { MODE_SHIFTS, toNote } from "../../../shared/music/keys.js";

/** `chords` : écart avec la tonique, type, et préférence de 0 à 1. */
const MODES = {
  major: {
    scale: [0, 2, 4, 5, 7, 9, 11],
    dominant: 7,
    chords: [
      [0, "", 1],
      [5, "", 0.8],
      [7, "", 0.8],
      [9, "m", 0.45],
      [2, "m", 0.4],
    ],
  },
  mixolydian: {
    scale: [0, 2, 4, 5, 7, 9, 10],
    dominant: 10,
    chords: [
      [0, "", 1],
      [10, "", 0.85],
      [5, "", 0.6],
      [7, "m", 0.3],
      [2, "m", 0.3],
    ],
  },
  dorian: {
    scale: [0, 2, 3, 5, 7, 9, 10],
    dominant: 10,
    chords: [
      [0, "m", 1],
      [10, "", 0.85],
      [5, "", 0.55],
      [3, "", 0.5],
      [7, "m", 0.3],
    ],
  },
  minor: {
    scale: [0, 2, 3, 5, 7, 8, 10],
    dominant: 10,
    chords: [
      [0, "m", 1],
      [10, "", 0.8],
      [8, "", 0.6],
      [3, "", 0.6],
      [5, "m", 0.5],
      [7, "m", 0.3],
    ],
  },
};
const MODE_BY_SHIFT = {
  [MODE_SHIFTS.mix]: MODES.mixolydian,
  [MODE_SHIFTS.dor]: MODES.dorian,
  [MODE_SHIFTS.min]: MODES.minor,
  [MODE_SHIFTS.phr]: MODES.minor,
};
/** Sol bémol majeur et Mi bémol mineur s'écrivent avec des bémols. */
const G_FLAT = 6;

const getMode = ({ shift }) => MODE_BY_SHIFT[shift] || MODES.major;
/** Notes de la gamme. */
export const listScaleNotes = (key) => getMode(key).scale.map((step) => toNote(key.note + step));

/**
 * Accords possibles, toutes parties confondues : `{ root, type, name, triad, parts }`. `parts[i]` :
 * place de l'accord dans la partie `i`, `{ preference, isTonic, isDominant }`, ou rien.
 */
export function listCandidates(keys) {
  const [firstKey] = keys;
  const isGFlat = toNote(firstKey.note - firstKey.shift) === G_FLAT;
  const names = isGFlat ? FLAT_NAMES : getKeyNoteNames(firstKey);
  const candidates = new Map();
  keys.forEach((key, part) => {
    const { chords, dominant } = getMode(key);
    for (const [interval, type, preference] of chords) {
      const root = toNote(key.note + interval);
      const name = names[root] + type;
      if (!candidates.has(name)) candidates.set(name, createCandidate(root, type, name));
      candidates.get(name).parts[part] = {
        preference,
        isTonic: interval === 0,
        isDominant: interval === dominant,
      };
    }
  });
  return [...candidates.values()];
}
const createCandidate = (root, type, name) => ({
  root,
  type,
  name,
  triad: { root, third: toNote(root + (type === "m" ? 3 : 4)), fifth: toNote(root + 7) },
  parts: [],
});
