/** Notes jouées sur le clavier, le manche ou les lettres de l'ordinateur. */
import { fromMidi, toMidi } from "../../../shared/abc/pitches.js";
import { insertNote } from "./operations/add.js";
import { replacePitch } from "./operations/pitch.js";
import { nameKeyAndOctave } from "./tools/instruments.js";

const HIT_DELAY = 160;
const VOLUME = 0.22;

/** `settings` : `{ length, inputMode }`, avec `inputMode` égal à `add` ou `replace`. */
export function createNoteInput(session, speaker, settings) {
  function insertMidi(midi, isReplacing = settings.inputMode === "replace") {
    const { score } = session;
    speaker.play([midi], VOLUME);
    const { accidental, pitch } = fromMidi(midi, score.signature);
    if (isReplacing) {
      session.apply(replacePitch(score, { accidental, pitch }), { isSilent: true });
      return;
    }
    const name = nameKeyAndOctave(midi);
    session.apply(insertNote(score, { accidental, pitch, fraction: settings.length, name }));
  }

  return {
    /** `isReplacing` : touche majuscule ; sinon, le mode choisi à l'écran. */
    insertPitch: (pitch, isReplacing) =>
      insertMidi(toMidi(pitch, "", session.score.signature), isReplacing || undefined),
    touch(event) {
      const key = event.target.closest("[data-midi]");
      if (!key) return;
      key.classList.add("hit");
      setTimeout(() => key.classList.remove("hit"), HIT_DELAY);
      insertMidi(Number(key.dataset.midi));
    },
  };
}
