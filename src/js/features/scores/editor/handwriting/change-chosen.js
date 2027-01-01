/** Change la note choisie avec les boutons du stylet : durée, signe, ornement. Sans écran. */
import { toggleGrace } from "../operations/grace.js";
import { setLength, toggleDot, toggleRest } from "../operations/lengths.js";
import { toggleMark, toggleRoll } from "../operations/marks.js";
import { setAccidental } from "../operations/pitch.js";
import { toggleTriplet } from "../operations/triplets.js";
import { getSelectedIndex, readSelectedNote } from "../abc/score.js";
import { listHeads } from "../abc/notes.js";
import { findMeasure, readMeasure, settleMeasure } from "./measures.js";

const OPERATIONS = {
  setLength: (score, value) => setLength(score, value.split("/").map(Number)),
  toggleDot,
  toggleRest,
  toggleTriplet,
  toggleRoll,
  toggleMark,
  toggleGrace,
  /** Le même signe une deuxième fois l'enlève. */
  setAccidental(score, accidental) {
    const note = readSelectedNote(score);
    const isOn = note?.letter && listHeads(note)[0].accidental === accidental;
    return setAccidental(score, isOn ? "" : accidental);
  },
};
const LENGTH_ACTIONS = ["setLength", "toggleDot"];

/** `picks` : `[{ action, value }]`, dans l'ordre. */
export function changeChosen(score, picks, { isAuto }) {
  const index = getSelectedIndex(score);
  if (index < 0 || !picks.length) return null;
  const number = findMeasure(score, index);
  const { total, blanks } = readMeasure(score, number);
  const [first, ...others] = picks.map(
    ({ action, value }) =>
      (changed) =>
        OPERATIONS[action](changed, value),
  );
  const result = first(score);
  if (!result) return null;
  const isLengthChosen = picks.some(({ action }) => LENGTH_ACTIONS.includes(action));
  const settle = (changed) =>
    settleMeasure(changed, number, {
      capacity: total,
      hadBlanks: blanks.length > 0,
      isAuto,
      near: index,
      chosen: isLengthChosen ? [index] : [],
    });
  return { ...result, followUps: [...(result.followUps || []), ...others, settle] };
}
