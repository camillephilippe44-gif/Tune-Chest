/** Ajouter et supprimer des notes. */
import { fromFraction, getUnit, isSameLength } from "../../../../shared/abc/lengths.js";
import { getEndSpace, isChord, isRest, removeTexts, writeHead } from "../abc/notes.js";
import { writePitch } from "../../../../shared/abc/pitches.js";
import { setStringMark } from "../../../../shared/abc/strings.js";
import {
  getSelectedIndex,
  getWrittenLength,
  listSelectedNotes,
  readSelectedNote,
  replaceText,
  selectNote,
} from "../abc/score.js";
import { deleteHead } from "./double-note.js";
import { deleteBar } from "./delete-bar.js";
import { getGroupLength, isBarFull, measureGroup, regroup } from "./grouping.js";

const EIGHTH = 1 / 8;
const BAR_LINE = /^\s*(?:::|:*\[?\|+\]?:*\d*)[ \t]*/;
/** Barres sur une ligne du texte ABC avant d'aller à la ligne suivante. */
const BARS_PER_LINE = 4;

/** Ajoute après la note choisie la même note, ou un silence de même durée. */
export function addAfterSelection(score, { isRestAdded = false } = {}) {
  const note = readSelectedNote(score);
  if (!note) return null;
  const { abc, selection } = score;
  const text = (isRestAdded ? "z" : writeSameNote(note)) + note.length;
  const start = selection.end + 1;
  return {
    abc: replaceText(abc, selection.end, selection.end, ` ${text}`),
    selection: { start, end: start + text.length },
    followUps: [regroup],
    isHeard: true,
  };
}
function writeSameNote(note) {
  if (isChord(note)) return `[${note.chord}]`;
  return isRest(note) ? "c" : writeHead(note);
}

export function writeNewNote({ abc }, { accidental, pitch, fraction, openString }) {
  const length = fromFraction(fraction, getUnit(abc));
  return setStringMark("", openString) + accidental + writePitch(pitch) + length;
}

/**
 * Note jouée au clavier : ajoutée après la note choisie, ou à la fin. Une barre est ajoutée quand la
 * mesure est complète. `fraction` : durée, en fraction de ronde ; `name` : nom à afficher ;
 * `openString` : corde à écrire pour la tablature (shared/abc/strings.js).
 */
export function insertNote(score, { fraction, name, ...written }) {
  const text = writeNewNote(score, { ...written, fraction });
  const place = findInsertion(score, fraction);
  const start = place.position + place.space.length;
  return {
    abc:
      place.abc.slice(0, place.position) +
      place.space +
      text +
      place.endSpace +
      place.abc.slice(place.position),
    selection: { start, end: start + text.length },
    followUps: [regroup, completeBar],
    message: `Note ajoutée : ${name}.`,
  };
}

function findInsertion(score, fraction) {
  const selection = score.selection || selectLastNote(score);
  if (!selection) {
    const abc = score.abc.trimEnd();
    return { abc, position: abc.length, space: "\n", endSpace: "" };
  }
  const { abc } = score;
  let position = selection.end - getEndSpace(abc.slice(selection.start, selection.end)).length;
  const current = { ...score, selection };
  let space = isJoined(current, fraction) ? "" : " ";
  const barLine = new RegExp(`${BAR_LINE.source}\\n?`).exec(abc.slice(position));
  if (isBarFull(current) && barLine?.[0].includes("|")) {
    position += barLine[0].length;
    space = getEndSpace(barLine[0]) ? "" : " ";
  }
  const nextCharacter = abc.slice(position, position + 1);
  const endSpace = nextCharacter && !/[\s|:\][]/.test(nextCharacter) ? " " : "";
  return { abc, position, space, endSpace };
}
const selectLastNote = ({ notes }) => (notes.length ? selectNote(notes[notes.length - 1]) : null);

/** Vrai si la note ajoutée doit être reliée à la précédente. */
function isJoined(score, [numerator, denominator]) {
  const length = numerator / denominator;
  const previous = readSelectedNote(score);
  const previousLength = previous ? getWrittenLength(score.abc, previous) : 1;
  const total = measureGroup(score, getSelectedIndex(score)) + length;
  const limit = getGroupLength(score.meter);
  return isAtMost(length, EIGHTH) && isAtMost(previousLength, EIGHTH) && isAtMost(total, limit);
}
const isAtMost = (length, limit) => length < limit || isSameLength(length, limit);

/** Ferme la mesure quand elle est complète. */
function completeBar(score) {
  const { abc, selection } = score;
  if (!selection || !isBarFull(score) || /^\s*[|:\]]/.test(abc.slice(selection.end))) return null;
  const position = selection.end - getEndSpace(abc.slice(selection.start, selection.end)).length;
  const lineStart = abc.lastIndexOf("\n", position) + 1;
  const barCount = removeTexts(abc.slice(lineStart, position)).split("|").length;
  const space = barCount >= BARS_PER_LINE ? "\n" : " ";
  const rest = abc.slice(position).replace(/^[ \t]+/, "");
  return {
    abc: `${abc.slice(0, position)} |${space}${rest}`,
    selection,
    message: "Mesure complète : barre ajoutée.",
  };
}

export function deleteSelection(score) {
  if (!score.selection) return null;
  if (score.selection.isBar) return deleteBar(score);
  if (score.selection.isRange) return deleteRange(score);
  return deleteHead(score) || deleteNote(score);
}

function deleteRange(score) {
  const { abc, selection } = score;
  const count = listSelectedNotes(score).length;
  return {
    abc: replaceText(abc, selection.start, selection.end, ""),
    selection: null,
    message: `${count} notes supprimées.`,
  };
}

function deleteNote({ abc, selection }) {
  const { start, end } = selection;
  return {
    abc: replaceText(abc, start, end, ""),
    selection: null,
    followUps: [(score) => regroupBefore(score, start)],
    message: "Note supprimée : regarde le contrôle des mesures.",
  };
}
function regroupBefore(score, position) {
  const before = score.notes.filter(({ end }) => end <= position + 1);
  const note = before[before.length - 1] || score.notes[0];
  return note ? regroup(score, note.textStart) : null;
}
