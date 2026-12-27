/** Tonalité en cours : écrite sous le titre, et montrée sur le clavier et le manche. */
import { getLanguage, translate } from "../../../../bridges/common.js";
import { findKeyAt, listKeys } from "../abc/keys.js";
import { findNoteIndex, getNoteText } from "../abc/score.js";
import { findString, readStringMark } from "../../../../shared/abc/strings.js";

const OCTAVE = 12;

function nameKey({ letter, noteName, accidental, modeName }) {
  const isEnglish = getLanguage() === "en";
  const note = (isEnglish ? letter : noteName) + accidental;
  return `${note} ${isEnglish ? translate(modeName) : modeName}`;
}

export function showScale(score, refs, strings) {
  const { abc, selection, notes } = score;
  const keys = listKeys(abc);
  const current = findKeyAt(keys, selection?.start ?? 0);
  refs.keys.replaceChildren(...describeKeys(keys, current));
  refs.scaleHelp.textContent = current
    ? `● notes de la gamme de ${nameKey(current)} · ◉ tonique`
    : "";
  const selected =
    selection && !selection.isRange ? notes[findNoteIndex(notes, selection.start)] : null;
  const openString = selected && readStringMark(getNoteText(abc, selected));
  for (const button of refs.editor.querySelectorAll("[data-midi]")) {
    const midi = Number(button.dataset.midi);
    const isInScale = Boolean(current?.scale.has(midi % OCTAVE));
    button.classList.toggle("in-scale", isInScale);
    button.classList.toggle("is-tonic", isInScale && midi % OCTAVE === current.tonic);
    if (!button.dataset.string) continue;
    const isWritten = Number(button.dataset.string) === findString(strings, midi, openString);
    button.classList.toggle("current", isWritten && Boolean(selected?.pitches.includes(midi)));
  }
}

function describeKeys(keys, current) {
  if (!keys.length) return [];
  if (keys.length === 1) return [`Tonalité : ${nameKey(current)} (${current.text})`];
  return keys.flatMap((key, index) => {
    const part = document.createElement(key === current ? "b" : "span");
    part.textContent = `Partie ${index + 1} : ${nameKey(key)}`;
    return index ? [" · ", part] : [part];
  });
}
