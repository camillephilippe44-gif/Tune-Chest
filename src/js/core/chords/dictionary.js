/** Dictionnaire d'accords de guitare standard (data/dgdb.js, d'après chords-db, licence MIT). */
import { CHORD_DICTIONARY } from "../../../data/dgdb.js";
import { readFrets, writeFrets } from "./frets.js";
import { STANDARD_GUITAR } from "./instruments.js";
import { wrapNote } from "./notes.js";

const GUITAR_STRINGS = 6;

/** Positions `x32010:032010/…` : cases, puis doigts. */
const readEntries = (text) =>
  text.split("/").map((entry) => {
    const [frets, fingers] = entry.split(":");
    return { frets: readFrets(frets, GUITAR_STRINGS), fingers };
  });

/** Positions connues d'un accord ; vide pour les autres instruments. */
export function listDictionaryPositions({ instrument, type, root, bass }) {
  if (instrument !== STANDARD_GUITAR) return [];
  const slash = bass === root ? "" : `/${wrapNote(bass - root)}`;
  const entries = CHORD_DICTIONARY[type + slash]?.[root];
  if (!entries) return [];
  return readEntries(entries)
    .map(({ frets }) => frets)
    .filter(Boolean);
}

let fingerings = null;

/** Une même position peut porter plusieurs noms : le doigté du plus simple, lu en dernier, l'emporte. */
const SIMPLEST_TYPES = ["", "m"];

/** Doigtés du dictionnaire : `{ "x32010": "032010" }`. */
export function getKnownFingerings() {
  if (fingerings) return fingerings;
  fingerings = {};
  const simplest = SIMPLEST_TYPES.map((type) => CHORD_DICTIONARY[type]);
  const chords = [...Object.values(CHORD_DICTIONARY), ...simplest].flat();
  const entries = chords.filter(Boolean).flatMap(readEntries);
  for (const { frets, fingers } of entries) {
    if (frets && fingers) fingerings[writeFrets(frets)] = fingers;
  }
  return fingerings;
}
