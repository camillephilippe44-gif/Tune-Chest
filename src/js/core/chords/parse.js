/** Lit un nom d'accord, y compris les écritures libres : « C », « Am7/G », « G7(no3) », « Dm7add13 ». */
import { readNote } from "./notes.js";
import { normalizeChordType } from "./spelling.js";
import { findChordType } from "./types.js";

const NAME = /^([A-G])([#b♯♭]?)([^/]*)(?:\/([A-G])([#b♯♭]?))?$/;
const WITH_PARENTHESES = /^([^()]*)\((.*)\)$/;
/** Mineur, extension, suspension, puis notes ajoutées ou retirées. */
const FREE_TYPE = /^(m(?!aj))?(maj7|maj9|maj13|maj|7|9|11|13|6)?(sus2|sus4|sus)?(.*)$/;
const FREE_NOTE = /(add|no)?([b#]?)(\d+)/g;

const FIFTH = 7;
/** Intervalle, en demi-tons, des notes ajoutées. */
const ADDED_NOTES = {
  b9: 1,
  9: 2,
  add9: 2,
  add2: 2,
  2: 2,
  "#9": 3,
  11: 5,
  add11: 5,
  add4: 5,
  4: 5,
  "#11": 6,
  b5: 6,
  "#5": 8,
  b13: 8,
  13: 9,
  add13: 9,
  6: 9,
  add6: 9,
  7: 10,
  b7: 10,
  maj7: 11,
};
const replacesFifth = (name) => name === "b5" || name === "#5";
const sortNumbers = (numbers) => [...numbers].sort((a, b) => a - b);

/** `{ root, type, bass, intervals, optional }`, ou `null` si le nom n'est pas reconnu. */
export function parseChord(name) {
  const match = NAME.exec(String(name || "").trim());
  if (!match) return null;
  const [, letter, accidental, writtenType, bassLetter, bassAccidental] = match;
  const root = readNote(letter, accidental);
  const bass = bassLetter ? readNote(bassLetter, bassAccidental) : root;
  const type = normalizeChordType(writtenType);
  const known = findChordType(type);
  const { intervals, optional } = known || readFreeType(type);
  return { root, type, bass, intervals: [...intervals], optional: [...optional] };
}

/** Type connu suivi de changements entre parenthèses, ou suite de notes. */
function readFreeType(type) {
  const parts = WITH_PARENTHESES.exec(type);
  const base = parts ? normalizeChordType(parts[1]) : type;
  const changes = parts ? parts[2].split(/[,\s]+/).filter(Boolean) : [];
  const found = findChordType(base) || { intervals: guessIntervals(base), optional: [FIFTH] };
  const intervals = new Set(found.intervals);
  const optional = new Set(found.optional);
  for (const change of changes) applyChange(change.replace(/^add/, ""), intervals, optional);
  return {
    intervals: sortNumbers(intervals),
    optional: [...optional].filter((interval) => intervals.has(interval)),
  };
}

function applyChange(change, intervals, optional) {
  const removed = /^no(\d+)$/.exec(change);
  if (removed) {
    const interval = { 3: intervals.has(3) ? 3 : 4, 5: FIFTH }[removed[1]];
    intervals.delete(interval);
    optional.delete(interval);
    return;
  }
  const added = ADDED_NOTES[change];
  if (added === undefined) return;
  if (replacesFifth(change)) intervals.delete(FIFTH);
  intervals.add(added);
}

/** Devine les notes d'un type inconnu, d'après son début (m…, 7…, sus…) puis ses ajouts. */
function guessIntervals(type) {
  const [, minor, extension = "", suspension = "", notes = ""] = FREE_TYPE.exec(type) || [];
  const third = minor ? 3 : 4;
  const intervals = new Set([0, FIFTH]);
  if (suspension) intervals.add(suspension === "sus2" ? 2 : 5);
  else intervals.add(third);
  addExtension(extension, intervals);
  for (const [, action, accidental, number] of notes.matchAll(FREE_NOTE)) {
    const name = accidental + number;
    if (action === "no") {
      intervals.delete({ 3: third, 5: FIFTH }[number]);
      continue;
    }
    const interval = ADDED_NOTES[name] ?? ADDED_NOTES[number];
    if (interval === undefined) continue;
    if (replacesFifth(name)) intervals.delete(FIFTH);
    intervals.add(interval);
  }
  return sortNumbers(intervals);
}

function addExtension(extension, intervals) {
  if (extension === "6") intervals.add(9);
  else if (extension.startsWith("maj")) intervals.add(11);
  else if (extension) intervals.add(10);
  if (/9|11|13/.test(extension)) intervals.add(2);
  if (/11/.test(extension)) intervals.add(5);
  if (/13/.test(extension)) intervals.add(9);
}
