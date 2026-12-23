/** Onglet « Accords » : les accords de la tonalité, et ceux que la personne met souvent. */
import { listKeyChords } from "../../../../shared/music/key-chords.js";
import { render } from "../../templates.js";
import { createChordButtons, createSpecialChords, createTypeButtons } from "./palette.js";

export function createChordsPanel(editor) {
  const { tune, usualChords } = editor;
  const { content, refs } = render("chords-panel");
  refs.usualChords.append(...createChordButtons(usualChords, editor));
  if (!usualChords.length) refs.usual.remove();
  const keyChords = createChordButtons(listKeyChords(tune.key), editor);
  refs.keyChords.append(...keyChords, createSpecialChords(editor));
  refs.types.replaceWith(createTypeButtons(editor));
  return content;
}
