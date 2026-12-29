/** Détail de la mesure choisie : la croche où tombe chaque accord, son placement et son type. */
import { addOptions } from "../../../shared/dom.js";
import { readChordTiming, SAME_CHORD, writeChordTiming } from "../../../shared/chord-timing.js";
import { createChordLabel } from "../drawing/chord-label.js";
import { createEighthRuler } from "../drawing/eighth-ruler.js";
import { changeType, getType } from "../model/chord-name.js";
import { previewChord } from "../playback/preview.js";
import { render } from "../templates.js";
import { CHORD_TYPES } from "./chord-types.js";
import { preferences } from "./preferences.js";

const MAX_BEATS = 3;
const MAX_EIGHTHS = 7;

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

export function drawChordDetails(container, editor) {
  const bar = editor.getBar();
  const hasChords = bar.some((chord) => chord !== SAME_CHORD);
  if (!preferences.areDetailsOpen || !hasChords) {
    container.replaceChildren();
    return;
  }
  const list = document.createElement("div");
  list.className = "chord-details";
  list.append(
    createEighthRuler(bar, editor.grid.ts, editor.showChord),
    ...bar.map((chord, index) =>
      chord === SAME_CHORD ? createHeldRow(index, editor) : createRow(chord, index, editor),
    ),
  );
  container.replaceChildren(list);
}

const removeChord = (editor, index) =>
  editor.setBar(editor.getBar().filter((chord, other) => other !== index));
const replaceChord = (editor, index, chord) =>
  editor.setBar(editor.getBar().map((other, position) => (position === index ? chord : other)));

function createHeldRow(index, editor) {
  const { content, refs } = render("held-chord-details");
  refs.label.textContent = `${index + 1}. % (accord tenu)`;
  refs.remove.addEventListener("click", () => removeChord(editor, index));
  return content;
}

function createRow(chord, index, editor) {
  const { content, refs } = render("chord-details");
  const { name, eighths, beats, color } = readChordTiming(chord);
  refs.number.textContent = `${index + 1}.`;
  refs.name.append(createChordLabel(editor.showChord(chord)));
  refs.remove.addEventListener("click", () => removeChord(editor, index));

  const mountShift = (button, isOn, getShift) => {
    button.classList.toggle("p", isOn);
    button.addEventListener("click", () => {
      const { newEighths = eighths, newBeats = beats } = getShift();
      const moved = writeChordTiming(
        name,
        clamp(newEighths, MAX_EIGHTHS),
        clamp(newBeats, MAX_BEATS),
        color,
      );
      replaceChord(editor, index, moved);
    });
  };
  mountShift(refs.beatEarlier, beats < 0, () => ({ newBeats: beats - 1 }));
  mountShift(refs.beatLater, beats > 0, () => ({ newBeats: beats + 1 }));
  mountShift(refs.eighthEarlier, eighths < 0, () => ({ newEighths: eighths - 1 }));
  mountShift(refs.eighthLater, eighths > 0, () => ({ newEighths: eighths + 1 }));
  mountType(refs.type, chord, (changed) => {
    replaceChord(editor, index, changed);
    previewChord(changed);
  });
  return content;
}

function mountType(select, chord, onChange) {
  const type = getType(chord);
  if (type === undefined) {
    select.remove();
    return;
  }
  const isKnown = CHORD_TYPES.some(({ value }) => value === type);
  addOptions(select, isKnown ? CHORD_TYPES : [...CHORD_TYPES, { value: type, label: type }]);
  select.value = type;
  select.addEventListener("change", () => onChange(changeType(chord, select.value)));
}
