/** Onglet « Couleurs » : accord écrit en couleur, accords moins attendus, note de basse. */
import { createColorDots } from "../../../../shared/chord-colors/chord-colors.js";
import { stripChordTiming } from "../../../../shared/chord-timing.js";
import { addOptions } from "../../../../shared/dom.js";
import { listColorChords, listKeyChords } from "../../../../shared/music/key-chords.js";
import { changeBass, splitName } from "../../model/chord-name.js";
import { notify } from "../../../../bridges/common.js";
import { previewChord } from "../../playback/preview.js";
import { render } from "../../templates.js";
import { CHORD_TYPES, NOTES } from "../chord-types.js";
import { changeLastChord, createChordButtons, createTypeButtons } from "./palette.js";

/** Choix gardés d'un accord à l'autre. */
const choices = { root: "", type: "", bass: "" };

export function createColorsPanel(editor) {
  const { tune, showChord, hearChord } = editor;
  const { content, refs } = render("colors-panel");
  refs.dots.append(
    ...createColorDots(editor.getLastChord(), (change) => {
      if (!editor.changeLastChord(change)) notify("Touche d’abord un accord dans la mesure.");
    }),
  );
  const colors = listColorChords(tune.key);
  refs.colorChords.append(...createChordButtons(colors, editor, { hasTitle: true }));
  refs.types.replaceWith(createTypeButtons(editor));
  if (!colors.length) refs.colors.remove();

  const notes = NOTES.map((value) => ({ value, label: value }));
  addOptions(refs.root, notes);
  addOptions(refs.type, CHORD_TYPES);
  addOptions(refs.bass, notes);
  const [firstChord] = listKeyChords(tune.key);
  const tonic = splitName(showChord(firstChord))?.root;
  refs.root.value = choices.root || (NOTES.includes(tonic) ? tonic : NOTES[0]);
  refs.type.value = choices.type;
  refs.bass.value = choices.bass || NOTES[0];
  for (const name of Object.keys(choices)) {
    refs[name].addEventListener("change", () => {
      choices[name] = refs[name].value;
    });
  }
  refs.add.addEventListener("click", () => {
    const chord = hearChord(refs.root.value + refs.type.value);
    previewChord(chord);
    editor.addChord(chord);
  });
  refs.setBass.addEventListener("click", () => {
    const bass = hearChord(refs.bass.value);
    changeLastChord(editor, "Ajoute d’abord un accord dans cette mesure.", (chord) =>
      splitName(stripChordTiming(chord)) ? changeBass(chord, bass) : chord,
    );
  });
  return content;
}
