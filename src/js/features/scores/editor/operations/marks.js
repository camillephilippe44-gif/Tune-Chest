/** Ornements et signes posés sur la note choisie : rolls, trille, staccato, liaison tenue. */
import { hasRoll, isSounding, isRest, readNote, removeRoll, writeNote } from "../abc/notes.js";
import {
  applyEdits,
  areInSameBar,
  getNoteText,
  getSelectedIndex,
  getWrittenLength,
  readSelectedNote,
  warn,
} from "../abc/score.js";
import { isSameLength } from "../../../../shared/abc/lengths.js";
import { editNote } from "./pitch.js";

const ROLL_SIGNS = /"\^[∿⎍]"/g;
const STACCATO = /"[^"]*"|!staccato!|\./g;
const isStaccato = (sign) => sign === "." || sign === "!staccato!";
const TIE = "-";

const createRollSign = (sign, name) => {
  const text = `"^${sign}"`;
  return {
    isIn: (prefix) => prefix.includes(text),
    addTo: (prefix) => text + removeRollSigns(prefix),
    removeFrom: removeRollSigns,
    added: `${name} ajouté (affiché, pas joué).`,
    removed: `${name} retiré.`,
  };
};
export function removeRollSigns(prefix) {
  return prefix.replace(ROLL_SIGNS, "");
}

const MARKS = {
  shortRoll: createRollSign("∿", "Short roll"),
  downRoll: createRollSign("⎍", "Down roll"),
  trill: {
    isIn: (prefix) => prefix.includes("!trill!"),
    addTo: (prefix) => `!trill!${prefix}`,
    removeFrom: (prefix) => prefix.replace("!trill!", ""),
    added: "Trille ajouté.",
    removed: "Trille retiré.",
  },
  staccato: {
    isIn: (prefix) => (prefix.match(STACCATO) || []).some(isStaccato),
    addTo: (prefix) => `.${prefix}`,
    removeFrom: (prefix) => prefix.replace(STACCATO, (sign) => (isStaccato(sign) ? "" : sign)),
    added: "Staccato ajouté (point au-dessus de la note).",
    removed: "Staccato retiré.",
  },
};

/** Signe écrit devant une note : `"^∿"`, `!trill!`… */
export const writeMarkSign = (name) => MARKS[name].addTo("");

/** `name` : `shortRoll`, `downRoll`, `trill` ou `staccato`. */
export function toggleMark(score, name) {
  const note = readSelectedNote(score);
  if (!isSounding(note)) return null;
  const { isIn, addTo, removeFrom, added, removed } = MARKS[name];
  const isMarked = isIn(note.prefix);
  const prefix = isMarked ? removeFrom(note.prefix) : addTo(note.prefix);
  return {
    ...editNote(score, () => ({ ...note, prefix })),
    message: isMarked ? removed : added,
  };
}

const TIE_HELP =
  "Liaison de tenue : deux notes de même hauteur, jouées comme une seule plus longue. " +
  "Touche d’abord la première des deux.";

/** Liaison tenue : la note continue sur la suivante. */
export function toggleTie(score) {
  const note = readSelectedNote(score);
  if (!isSounding(note)) return warn(TIE_HELP);
  const isTied = note.suffix.startsWith(TIE);
  const suffix = isTied ? note.suffix.slice(TIE.length) : TIE + note.suffix;
  return {
    ...editNote(score, () => ({ ...note, suffix })),
    message: isTied
      ? "Liaison retirée."
      : "Liaison de tenue : la note continue sur la suivante, de même hauteur.",
  };
}

// Roll : sur une croche suivie de deux autres, celles-ci sont mises entre parenthèses.
const OPENING = '"<("';
const CLOSING = '">)"';
const EIGHTH = 1 / 8;

export function toggleRoll(score) {
  const note = readSelectedNote(score);
  if (!isSounding(note)) return null;
  return hasRoll(note.prefix) ? removeRollFrom(score, note) : addRollTo(score, note);
}

function listNextNotes({ abc, notes, ...score }) {
  const index = getSelectedIndex({ notes, ...score });
  return notes
    .slice(index + 1, index + 3)
    .map((note) => ({ ...note, text: getNoteText(abc, note) }));
}

function removeRollFrom(score, note) {
  const [second, third] = listNextNotes(score);
  const edits = [];
  if (second) edits.push(createRemoval(second, OPENING));
  if (third) edits.push(createRemoval(third, CLOSING));
  return changeRoll(score, { ...note, prefix: removeRoll(note.prefix) }, edits, "Roll retiré.");
}
const createRemoval = ({ start, end, text }, sign) => ({
  start,
  end,
  text: text.replace(sign, ""),
});

function addRollTo(score, note) {
  const [second, third] = listNextNotes(score);
  const isOnEighths =
    isSameLength(getWrittenLength(score.abc, note), EIGHTH) &&
    third &&
    isInSelectedBar(score, third) &&
    ![second, third].some(({ text }) => isWrittenRest(text)) &&
    !second.text.includes(OPENING);
  const edits = isOnEighths
    ? [
        { start: second.start, end: second.start, text: OPENING },
        { start: third.start, end: third.start, text: CLOSING },
      ]
    : [];
  const message = isOnEighths
    ? "Roll ajouté : les 2 croches suivantes sont entre parenthèses (à jouer si on ne fait " +
      "pas le roll). Rien ne change à l’écoute."
    : "Roll ajouté (affiché, pas joué).";
  return changeRoll(score, { ...note, prefix: `${note.prefix}~` }, edits, message);
}
const isInSelectedBar = ({ abc, selection }, note) => areInSameBar(abc, selection, note);
function isWrittenRest(text) {
  const note = readNote(text.trimStart());
  return Boolean(note) && isRest(note);
}

function changeRoll({ abc, selection }, note, edits, message) {
  const text = writeNote(note);
  const { start, end } = selection;
  return {
    abc: applyEdits(abc, [...edits, { start, end, text }]),
    selection: { start, end: start + text.length },
    message,
  };
}
