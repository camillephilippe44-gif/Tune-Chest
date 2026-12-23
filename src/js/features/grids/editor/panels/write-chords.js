/** Écrire les accords de la grille au-dessus des notes : tout le morceau, une partie, ou la sélection. */
import { confirmAction } from "../../../../shared/legacy.js";
import { writeChordsInScore } from "../../../../shared/legacy-grids.js";
import { listIndexes } from "../../model/blocks.js";
import { listParts } from "../../model/parts.js";
import { render } from "../../templates.js";

export function createWritingForm(editor) {
  const { selection, grid } = editor;
  const { content, refs } = render("write-chords");
  refs.all.addEventListener("click", () => writeChords(editor, null, "de tout le morceau"));
  if (selection.range) {
    refs.selectionHelp.remove();
    const bars = new Set(editor.listSelected());
    const button = createChoice(`Mesures sélectionnées (${bars.size})`, () =>
      writeChords(editor, bars, `des ${bars.size} mesures sélectionnées`),
    );
    button.className = "p";
    refs.choices.append(button);
  }
  refs.choices.append(
    ...[...listPartBars(grid)].map(([letter, bars]) =>
      createChoice(`Partie ${letter}`, () => writeChords(editor, bars, `de la partie ${letter}`)),
    ),
    createChoice("Annuler", () => {
      editor.form = null;
      editor.redraw();
    }),
  );
  return content;
}

/** Mesures de chaque partie ; A et A′ vont ensemble. */
function listPartBars(grid) {
  const parts = new Map();
  for (const { label, start, end } of listParts({ ...grid, pn: null }) || []) {
    const letter = label.replace(/'+$/, "");
    parts.set(letter, new Set([...(parts.get(letter) || []), ...listIndexes(start, end)]));
  }
  return new Map([...parts].sort(([a], [b]) => a.localeCompare(b)));
}

function createChoice(label, onClick) {
  const button = document.createElement("button");
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

/** `bars` : `null` pour tout le morceau. `label` complète « les accords … ». */
async function writeChords(editor, bars, label) {
  const { tune, grid } = editor;
  const question = `Écrire les accords ${label} dans la partition de « ${tune.title} » ?`;
  if (!(await confirmAction(question))) return;
  const abc = writeChordsInScore(tune.abc, grid, bars);
  if (!abc) {
    editor.message = "Impossible d’écrire ces accords dans cette partition (mesures vides ?).";
    editor.redraw();
    return;
  }
  tune.abc = abc;
  editor.form = null;
  editor.message = `✓ Accords ${label} écrits dans la partition.`;
  editor.commit();
}
