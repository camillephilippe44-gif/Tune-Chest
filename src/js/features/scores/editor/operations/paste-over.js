/**
 * Coller à la place des notes : la copie remplace la même durée, à partir de la note choisie. Les
 * barres de mesure restent au même moment ; une note qui en traverse une est coupée en deux et liée.
 */
import { getUnit, isSameLength, writeLength } from "../../../../shared/abc/lengths.js";
import { hasBarLine, isRest, readNote, writeNote } from "../abc/notes.js";
import { getSelectedIndex, listSelectedNotes, replaceText } from "../abc/score.js";

/** Du plus long au plus court : une note vaut un nombre entier de l'une de ces divisions. */
const DIVISIONS = [1, 2, 4, 8, 16];

const isBefore = (time, limit) => time < limit && !isSameLength(time, limit);
const addLengths = (notes) => notes.reduce((total, { length }) => total + length, 0);

/** `copied.notes` : `[{ text, space, length }]`. Plusieurs notes choisies : exactement celles-là. */
export function pasteOver(score, copied) {
  const { abc, selection } = score;
  const copiedLength = addLengths(copied.notes);
  const replaced = selection.isRange
    ? listSelectedNotes(score)
    : findNotesToReplace(score, copiedLength);
  const replacedLength = addLengths(replaced);
  if (selection.isRange && !isSameLength(replacedLength, copiedLength)) {
    return writeResult(abc, selection, { text: copied.s }, "à la place de la sélection.");
  }
  const unit = getUnit(abc);
  const last = replaced[replaced.length - 1];
  const place = { start: replaced[0].textStart, end: last.textEnd };
  const text = writeInBars(copied.notes, listBreaks(abc, replaced), replacedLength, unit);
  const isLonger = isBefore(copiedLength, replacedLength);
  const rest = isLonger
    ? cutStart(abc.slice(last.textStart, last.textEnd), replacedLength - copiedLength, unit)
    : null;
  return writeResult(abc, place, { text, rest }, describePlace(replaced.length, rest));
}

function describePlace(count, rest) {
  const place = count > 1 ? `à la place de ${count} notes.` : "à la place de la note.";
  return rest ? place + " La dernière est raccourcie." : place;
}

function writeResult(abc, { start, end }, { text, rest }, message) {
  return {
    abc: replaceText(abc, start, end, rest ? `${text} ${rest}` : text),
    selection: { start, end: start + text.length, isRange: true },
    message: `📥 Collé ${message}`,
  };
}

/** Notes à partir de celle qui est choisie, jusqu'à la durée voulue ou la fin de la partition. */
function findNotesToReplace(score, wantedLength) {
  const replaced = [];
  let length = 0;
  for (const note of score.notes.slice(getSelectedIndex(score))) {
    if (!isBefore(length, wantedLength)) break;
    replaced.push(note);
    length += note.length;
  }
  return replaced;
}

/** Barres et retours à la ligne entre les notes : `[{ time, text, isBar }]`. */
function listBreaks(abc, notes) {
  let time = 0;
  return notes.slice(1).flatMap((note, index) => {
    const previous = notes[index];
    time += previous.length;
    const text = abc.slice(previous.textEnd, note.textStart);
    const isBar = hasBarLine(text);
    return isBar || text.includes("\n") ? [{ time, text, isBar }] : [];
  });
}

/** Écrit les notes copiées avec les barres de la partition. Après `endTime` : celles de la copie. */
function writeInBars(copiedNotes, breaks, endTime, unit) {
  const waiting = [...breaks];
  let time = 0;
  return copiedNotes
    .map((copiedNote, index) => {
      let note = copiedNote;
      let text = "";
      while (waiting[0]?.isBar && isBefore(waiting[0].time, time + note.length)) {
        const parts = splitNote(note, waiting[0].time - time, unit);
        if (!parts) break;
        const [before, after] = parts;
        text += before + waiting[0].text;
        time = waiting.shift().time;
        note = after;
      }
      text += note.text;
      time += note.length;
      const passed = waiting.filter((place) => !isBefore(time, place.time));
      waiting.splice(0, passed.length);
      if (passed.length) return text + passed.map((place) => place.text).join("");
      if (index === copiedNotes.length - 1) return text;
      const isInside = isBefore(time, endTime);
      return text + (isInside && hasBarLine(copiedNote.space) ? " " : copiedNote.space);
    })
    .join("");
}

/** Coupe une note par une barre : `[début lié, { text, length }]`, ou `null` si c'est impossible. */
function splitNote({ text, length }, startLength, unit) {
  const note = readNote(text);
  const start = writeWholeNotes(startLength, unit);
  const rest = cutStart(text, length - startLength, unit);
  if (!note || start == null || !rest) return null;
  const tie = isRest(note) ? "" : "-";
  return [
    writeNote({ ...note, length: start, suffix: tie }),
    { text: rest, length: length - startLength },
  ];
}

/** Fin d'une note, sans les ornements et accords écrits devant elle. */
function cutStart(text, length, unit) {
  const note = readNote(text);
  const written = writeWholeNotes(length, unit);
  return note && written != null ? writeNote({ ...note, prefix: "", length: written }) : null;
}

/** Fraction de ronde → durée écrite ; `null` si elle ne s'écrit pas (morceau de triolet). */
function writeWholeNotes(length, [numerator, denominator]) {
  const count = (length * denominator) / numerator;
  const division = DIVISIONS.find((parts) =>
    isSameLength(count * parts, Math.round(count * parts)),
  );
  return division ? writeLength([Math.round(count * division), division]) : null;
}
