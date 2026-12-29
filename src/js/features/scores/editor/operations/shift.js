/** Monter ou descendre plusieurs notes à la fois : celles qui sont choisies, ou toute la partition. */
import { DEGREE_COUNT, readPitch, writePitch } from "../../../../shared/abc/pitches.js";
import { applyEdits, listSelectedNotes, warn } from "../abc/score.js";
import { restorePitches } from "./keep-pitches.js";
import { moveNote } from "./pitch.js";

const OCTAVE = 12;
/** Du do le plus grave d'un violoncelle au do le plus aigu d'un piano. */
const LOWEST = 36;
const HIGHEST = 108;
/** Textes, ornements et champs à laisser ; corde de la tablature, qui n'irait plus ; notes. */
const NOTES =
  /"[^"]*"|(!string=[^!]*!)|![^!\s|]*!|\+[^+]*\+|\[[A-Za-z]:[^\]]*\]|([\^_=]{0,2})([A-Ga-g])([',]*)/g;
const MESSAGES = {
  7: "Une octave plus haut.",
  1: "Une note plus haut.",
  "-1": "Une note plus bas.",
  "-7": "Une octave plus bas.",
};

/** Notes à décaler : celles qui sont choisies, même une seule ; sans choix, toutes. */
export const listNotesToShift = (score) =>
  score.selection ? listSelectedNotes(score) : score.notes;

/** `steps` : nombre de degrés, 7 pour une octave. */
export function shiftNotes(score, steps) {
  const { abc, notes, selection } = score;
  // Une seule des deux notes d’une double note.
  if (selection && score.head != null) return moveNote(score, steps);
  const moved = listNotesToShift(score);
  if (!moved.some(({ isRest }) => !isRest)) return warn("Il n’y a pas de note à déplacer.");
  const isOctave = steps % DEGREE_COUNT === 0;
  const semitones = (OCTAVE * steps) / DEGREE_COUNT;
  const isTooFar = (midi) => (steps > 0 ? midi + semitones > HIGHEST : midi + semitones < LOWEST);
  if (moved.some(({ pitches = [] }) => pitches.some(isTooFar))) {
    return warn(steps > 0 ? "Impossible d’aller plus haut." : "Impossible d’aller plus bas.");
  }

  const edits = moved.map(({ textStart, end }) => ({
    start: textStart,
    end,
    text: shiftText(abc.slice(textStart, end), steps, isOctave),
  }));
  // Une altération vaut jusqu'à la barre : les notes voisines gardent leur hauteur.
  const expected = notes.map((note) => {
    if (!moved.includes(note)) return note.pitches;
    return isOctave ? note.pitches?.map((midi) => midi + semitones) : null;
  });
  const selected = selection ? listSelectedNotes(score).map((note) => notes.indexOf(note)) : [];
  return {
    abc: applyEdits(abc, edits),
    selection: null,
    followUps: [restorePitches(expected)],
    ...(selected.length && { selectNotes: [selected[0], selected[selected.length - 1]] }),
    isHeard: selected.length === 1,
    message: MESSAGES[steps],
  };
}

/** D'une octave, l'altération reste ; d'une note, elle s'en va, comme en glissant une note. */
const shiftText = (text, steps, isAccidentalKept) =>
  text.replace(NOTES, (found, stringMark, accidental, letter, octave) => {
    if (stringMark) return "";
    if (!letter) return found;
    return (isAccidentalKept ? accidental : "") + writePitch(readPitch(letter, octave) + steps);
  });
