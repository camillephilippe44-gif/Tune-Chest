/** Onglet « Accords » : les accords de la tonalité, et ceux que la personne met souvent. */
import { listKeyChords } from "../../../../shared/music/key-chords.js";
import { render } from "../../templates.js";
import { COLOR, createChoiceButtons, createChordChoice, toggleForm } from "./chord-choice.js";
import { createChordButtons, createSpecialChords, createTypeButtons } from "./palette.js";

export function createChordsPanel(editor) {
  const { tune, usualChords } = editor;
  const { content, refs } = render("chords-panel");
  const choice = createChordChoice(editor);
  if (choice) refs.palette.replaceChildren(choice);
  refs.usualChords.append(...createChordButtons(usualChords, editor));
  if (!usualChords.length) refs.usual.remove();
  const keyChords = createChordButtons(listKeyChords(tune.key), editor);
  refs.keyChords.append(...keyChords, createChoiceButtons(editor), createSpecialChords(editor));
  refs.types.replaceWith(createTypeButtons(editor, { onColor: () => toggleForm(editor, COLOR) }));
  return content;
}
