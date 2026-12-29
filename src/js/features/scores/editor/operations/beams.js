/** Onglet « Barres des croches » : relier, séparer, ou refaire les groupes, sans changer les notes. */
import {
  applyEdits,
  areInSameBar,
  findBar,
  getSelectedIndex,
  listSelectedNotes,
  warn,
} from "../abc/score.js";
import { getSpaceAfter, hasBeam, listGroupEdits } from "./grouping.js";

const EIGHTH = 1 / 8;
const NO_NOTE = "Touche d’abord une note, ou choisis-en plusieurs.";
const NOT_SHORT = "Seules les croches et les notes plus courtes peuvent être reliées.";

/** Première et dernière notes choisies ; une seule note : elle-même. */
function getChosen(score) {
  const chosen = listSelectedNotes(score);
  const first = score.notes.indexOf(chosen[0]);
  return { first, last: first + chosen.length - 1 };
}

/** Vrai si une barre peut aller de la note `index` à la suivante. */
export function canJoin({ abc, notes }, index) {
  const [note, next] = [notes[index], notes[index + 1]];
  if (!note || !next || !areInSameBar(abc, note, next)) return false;
  return hasBeam(abc, note) && hasBeam(abc, next) && getSpaceAfter(abc, notes, index) != null;
}
export const isJoined = (score, index) =>
  canJoin(score, index) && getSpaceAfter(score.abc, score.notes, index) === "";

/** `text` : rien pour relier, une espace pour séparer. */
const createEdit = ({ notes }, index, text) => ({
  start: notes[index].textEnd,
  end: notes[index + 1].textStart,
  text,
});

/** Écrit les changements ; les mêmes notes restent choisies. */
function applyBeams(score, edits, message) {
  const { abc, notes, selection } = score;
  const changed = edits.filter(({ start, end, text }) => abc.slice(start, end) !== text);
  if (!changed.length) return { message: "Les barres sont déjà comme ça." };
  const chosen = selection && getChosen(score);
  return {
    abc: applyEdits(abc, changed),
    selection: null,
    ...(chosen && notes.length && { selectNotes: [chosen.first, chosen.last] }),
    message,
  };
}

/** Une seule barre pour les notes choisies, séparée des notes d'avant et d'après. */
export function joinChosen(score) {
  if (!score.selection) return warn(NO_NOTE);
  const { first, last } = getChosen(score);
  if (first === last) return warn("Choisis plusieurs notes : Maj + clic, ou « Plusieurs ».");
  const edits = [];
  for (let index = first; index < last; index++) {
    if (canJoin(score, index)) edits.push(createEdit(score, index, ""));
  }
  if (!edits.length) return warn(NOT_SHORT);
  for (const index of [first - 1, last]) {
    if (canJoin(score, index)) edits.push(createEdit(score, index, " "));
  }
  return applyBeams(score, edits, "Notes reliées par une barre.");
}

/** Plus aucune barre entre les notes choisies ; une seule note : elle est séparée des deux côtés. */
export function splitChosen(score) {
  if (!score.selection) return warn(NO_NOTE);
  const { first, last } = getChosen(score);
  const [from, to] = first === last ? [first - 1, last + 1] : [first, last];
  const edits = [];
  for (let index = from; index < to; index++) {
    if (canJoin(score, index)) edits.push(createEdit(score, index, " "));
  }
  return applyBeams(score, edits, "Notes séparées.");
}

/** Relie la note choisie à celle d'avant (-1) ou d'après (1), ou les sépare. */
export function toggleBeam(score, side = 1) {
  if (!score.selection) return warn(NO_NOTE);
  const chosen = getSelectedIndex(score);
  const index = side < 0 ? chosen - 1 : chosen;
  const { abc, notes } = score;
  if (!notes[index] || !notes[index + 1]) {
    return warn(side < 0 ? "Il n’y a pas de note avant." : "Il n’y a pas de note après.");
  }
  if (!areInSameBar(abc, notes[index], notes[index + 1])) {
    return warn(
      side < 0
        ? "La note d’avant est dans une autre mesure."
        : "La note suivante est dans une autre mesure.",
    );
  }
  if (!canJoin(score, index)) return warn(NOT_SHORT);
  const isOn = isJoined(score, index);
  const edit = createEdit(score, index, isOn ? " " : "");
  return applyBeams(score, [edit], isOn ? "Notes séparées." : "Notes reliées par une barre.");
}

/**
 * Refait les groupes : entre les notes choisies, dans la mesure de la seule note choisie, ou partout.
 * `count` : croches par groupe ; `auto` : selon le chiffrage.
 */
export function groupBeams(score, count) {
  const { notes, selection } = score;
  if (!notes.length) return warn("Il n’y a pas encore de note.");
  let range = { first: 0, last: notes.length - 1 };
  if (selection?.isRange) range = getChosen(score);
  else if (selection) range = findBar(score, getSelectedIndex(score));

  const edits = [];
  for (let index = range.first; index <= range.last; index++) {
    const bar = findBar(score, index);
    const chosen = { first: index, last: Math.min(bar.last, range.last) };
    edits.push(...listBarEdits(score, bar, chosen, count));
    index = bar.last;
  }
  return applyBeams(score, edits, "Barres des croches refaites.");
}

/** « Auto » suit les temps de la mesure ; un nombre se compte depuis la première note choisie. */
function listBarEdits(score, bar, chosen, count) {
  if (count !== "auto") {
    const isWhole = chosen.first === bar.first && chosen.last === bar.last;
    return listGroupEdits(score, chosen, { length: Number(count) * EIGHTH, isPartial: !isWhole });
  }
  const from = score.notes[chosen.first].textEnd;
  const to = score.notes[chosen.last].textStart;
  return listGroupEdits(score, bar).filter(({ start, end }) => from <= start && end <= to);
}
