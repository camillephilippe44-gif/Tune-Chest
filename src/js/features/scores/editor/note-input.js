/** Notes jouées sur le clavier, le manche ou les lettres de l'ordinateur. */
import { fromMidi, toMidi } from "../../../shared/abc/pitches.js";
import { getStringToWrite } from "../../../shared/abc/strings.js";
import { insertNote, writeNewNote } from "./operations/add.js";
import { fillRest } from "./operations/fill-rests.js";
import { keepPitches } from "./operations/keep-pitches.js";
import { replacePitch } from "./operations/pitch.js";
import { nameKeyAndOctave } from "./tools/instruments.js";

const HIT_DELAY = 160;
const VOLUME = 0.22;

/**
 * `settings` : `{ length, inputMode, fillsRests }`, avec `inputMode` égal à `add` ou `replace`.
 * `strings` : cordes à vide de l'instrument, s'il a un manche.
 */
export function createNoteInput(session, speaker, settings, strings) {
  /** `string` : numéro de la corde touchée. `isExact` : la note est celle entendue, même altérée. */
  function insertMidi(midi, { isReplacing, string, isExact }) {
    const { score } = session;
    speaker.play([midi], VOLUME);
    const written = fromMidi(midi, score.signature);
    if (string != null) written.openString = getStringToWrite(strings, midi, string);
    const name = nameKeyAndOctave(midi);
    const result = isReplacing
      ? replacePitch(score, written)
      : addNote(score, { ...written, fraction: settings.length, name });
    if (isExact && result?.abc != null) {
      const followUps = result.followUps || [];
      result.followUps = [...followUps, keepPitches(score, midi, { isReplacing })];
    }
    session.apply(result, { isSilent: isReplacing });
  }
  /** Dans une partition libre, la note prend la place d'un silence. */
  function addNote(score, note) {
    const [numerator, denominator] = note.fraction;
    const text = writeNewNote(score, note);
    const filled =
      settings.fillsRests &&
      fillRest(score, { text, length: numerator / denominator, name: note.name });
    return filled || insertNote(score, note);
  }
  const isReplacingMode = () => settings.inputMode === "replace";

  return {
    /** `isShifted` : touche majuscule, pour remplacer ; sinon, le mode choisi à l'écran. */
    insertPitch: (pitch, isShifted) =>
      insertMidi(toMidi(pitch, "", session.score.signature), {
        isReplacing: isShifted || isReplacingMode(),
      }),
    /** Chiffre tapé sur une corde de la tablature. */
    insertFret: (string, fret, { isReplacing }) =>
      insertMidi(strings[string] + fret, { isReplacing, string, isExact: true }),
    touch(event) {
      const key = event.target.closest("[data-midi]");
      if (!key) return;
      key.classList.add("hit");
      setTimeout(() => key.classList.remove("hit"), HIT_DELAY);
      const { midi, string } = key.dataset;
      insertMidi(Number(midi), {
        isReplacing: isReplacingMode(),
        string: string && Number(string),
        isExact: true,
      });
    },
  };
}
