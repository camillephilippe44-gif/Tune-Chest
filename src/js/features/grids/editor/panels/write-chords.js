/** Écrire les accords de la grille au-dessus des notes : tout le morceau, une partie, ou la sélection. */
import { confirmAction, saveData } from "../../../../bridges/common.js";
import { listIndexes } from "../../model/blocks.js";
import { listParts } from "../../model/parts.js";
import { render } from "../../templates.js";
import { unrollDifferentRepeats } from "../../score/different-repeats.js";
import { writeChordsInScore } from "../../score/write-chords.js";
import { offerUndo } from "../../../../bridges/grids.js";
import { ALL_PASSES, askAboutRepeats, FIRST_PASS } from "./repeats-dialog.js";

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
  const unrolled = unrollDifferentRepeats(tune.abc, grid, bars);
  const choice = await (unrolled
    ? askAboutRepeats(Boolean(unrolled.abc))
    : askToWrite(tune, label));
  if (!choice) return;
  const before = tune.abc;
  const isUnrolled = choice === ALL_PASSES;
  const abc = writeChordsInScore(isUnrolled ? unrolled.abc : before, grid, bars);
  if (!abc) {
    editor.message = "Impossible d’écrire ces accords dans cette partition (mesures vides ?).";
    editor.redraw();
    return;
  }
  tune.abc = abc;
  editor.form = null;
  editor.message = isUnrolled
    ? `✓ Partition déroulée, accords ${label} écrits.`
    : `✓ Accords ${label} écrits dans la partition.`;
  editor.commit();
  if (isUnrolled) offerUndo("Partition déroulée", () => restoreScore(editor, before));
}

async function askToWrite(tune, label) {
  const question = `Écrire les accords ${label} dans la partition de « ${tune.title} » ?`;
  return (await confirmAction(question)) && FIRST_PASS;
}

function restoreScore(editor, abc) {
  editor.tune.abc = abc;
  editor.message = "↩︎ La partition est revenue comme avant.";
  saveData();
  editor.redraw();
}
