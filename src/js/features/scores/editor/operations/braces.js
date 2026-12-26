/** Accolades A, A′, B… : en poser une sur des mesures choisies, la renommer, la retirer. */
import { countBars, readBraces, writeBraces } from "../../../../shared/abc/parts.js";
import { findMeasureAt, isPickup, readBarLength } from "../../../../shared/abc/measures.js";
import { showPartName } from "../../../../shared/score-view/part-braces.js";
import { findBar, listSelectedNotes, selectRange, warn } from "../abc/score.js";

const SEVERAL_VOICES = /^V:/m;
const LYRICS = /^w:/m;

/** Choisit les mesures entières, de celle de la note `first` à celle de la note `last`. */
export function selectBars(score, first, last) {
  const [from, to] = [Math.min(first, last), Math.max(first, last)];
  return selectRange(score.notes, findBar(score, from).first, findBar(score, to).last);
}
/** Élargit la sélection à ses mesures entières. */
export function selectWholeBars(score) {
  const selected = listSelectedNotes(score);
  const first = score.notes.indexOf(selected[0]);
  return selectBars(score, first, first + selected.length - 1);
}

/** Nombre de mesures choisies ; une levée et sa mesure courte comptent pour une. */
export function countChosenBars(score) {
  const { measures, first, last } = findChosenBars(score);
  return countBars(measures.slice(first, last + 1), readBarLength(score.abc));
}

/** `{ measures, first, last }` ; la levée d'avant vient avec sa mesure. */
function findChosenBars({ abc, selection }) {
  const { measures } = readBraces(abc);
  const start = findMeasureAt(measures, selection.start);
  const last = findMeasureAt(measures, selection.end - 1);
  const hasPickup = start > 0 && isPickup(measures, start - 1, readBarLength(abc));
  return { measures, first: hasPickup ? start - 1 : start, last };
}

/** Phrase à montrer si une accolade ne peut pas être écrite ici, ou `null`. */
export function findBraceProblem(score) {
  const { abc } = score;
  if (SEVERAL_VOICES.test(abc)) return "Pas d’accolade possible avec plusieurs voix.";
  if (!LYRICS.test(abc) || !score.selection) return null;
  const { measures, first, last } = findChosenBars(score);
  const isAtLineStart = ({ start }) => /(^|\n)[ \t]*$/.test(abc.slice(0, start));
  const edges = [measures[first], measures[last + 1]].filter(Boolean);
  if (edges.every(isAtLineStart)) return null;
  return "Avec des paroles sous les notes, choisis des lignes entières.";
}

/** Pose une accolade sur les mesures choisies ; celles d'avant leur laissent la place. */
export function addBrace(score, name) {
  const { first, last } = findChosenBars(score);
  const { braces } = readBraces(score.abc);
  const others = braces.map((brace) => leaveRoom(brace, first, last)).filter(Boolean);
  return changeBraces(score, [...others, { first, last, name }], {
    message: `Accolade ${showPartName(name)} posée.`,
  });
}

/** Ce qui reste d'une accolade en dehors des mesures choisies, ou `null`. */
function leaveRoom(brace, first, last) {
  if (brace.last < first || brace.first > last) return brace;
  if (brace.first < first) return { ...brace, last: first - 1 };
  return brace.last > last ? { ...brace, first: last + 1 } : null;
}

export function renameBrace(score, first, name) {
  const { braces } = readBraces(score.abc);
  const changed = braces.map((brace) => (brace.first === first ? { ...brace, name } : brace));
  return changeBraces(score, changed, { message: `Accolade renommée : ${showPartName(name)}.` });
}

export function removeBrace(score, first) {
  const { braces } = readBraces(score.abc);
  const kept = braces.filter((brace) => brace.first !== first);
  return changeBraces(score, kept, { message: "Accolade retirée." });
}
export const removeAllBraces = (score) =>
  changeBraces(score, [], { message: "Toutes les accolades sont retirées." });

const changeBraces = ({ abc }, braces, { message }) => ({
  abc: writeBraces(abc, braces),
  selection: null,
  message,
});

/** `null` si tout va bien, sinon l'avertissement à appliquer. */
export function checkBrace(score) {
  const problem = findBraceProblem(score);
  return problem && warn(problem);
}
