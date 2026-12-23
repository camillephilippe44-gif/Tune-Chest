/** Onglet « Grille » : proposition automatique, accords de la partition, suppression. */
import { confirmAction } from "../../../../bridges/common.js";
import { hasWrittenChords, removeWrittenChords } from "../../../../shared/music/written-chords.js";
import { selectBar } from "../../model/selection.js";
import { render } from "../../templates.js";
import { createAutomaticForm } from "../automatic/form.js";
import { createRegenerationForm } from "../automatic/regeneration-form.js";
import { removeVersion } from "../versions.js";
import { createWritingForm } from "./write-chords.js";
import { readGridFromScore } from "../../score/read-chords.js";

export function createGridPanel(editor, editorWindow) {
  const { tune, grid } = editor;
  const { content, refs } = render("grid-panel");
  if (editor.form === "automatic") refs.automatic.append(createAutomaticForm(editor));
  if (editor.form === "regenerate") refs.automatic.append(createRegenerationForm(editor));

  if (editor.message) refs.message.textContent = editor.message;
  refs.write.addEventListener("click", () => {
    editor.form = editor.form === "score" ? null : "score";
    editor.redraw();
  });
  if (editor.form === "score") refs.writeForm.append(createWritingForm(editor));

  if (!hasWrittenChords(tune.abc)) refs.erase.remove();
  refs.erase.addEventListener("click", async () => {
    const question = `Retirer les accords de la partition de « ${tune.title} » ? La grille est conservée.`;
    if (!(await confirmAction(question))) return;
    tune.abc = removeWrittenChords(tune.abc);
    editor.message = "✓ Accords retirés de la partition.";
    editor.commit();
  });

  if (!readGridFromScore(tune.abc)) refs.read.remove();
  refs.read.addEventListener("click", async () => {
    const question = "Remplacer la grille actuelle par les accords écrits dans la partition ?";
    if (!(await confirmAction(question))) return;
    for (const name of Object.keys(grid)) delete grid[name];
    Object.assign(grid, readGridFromScore(tune.abc));
    selectBar(editor.selection, 0);
    editor.commit();
  });
  refs.remove.addEventListener("click", () => removeVersion(editor, editorWindow));
  return content;
}
