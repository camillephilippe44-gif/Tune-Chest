/** Options ⚙, ligne « Partition » : écrire les accords de la grille, les retirer, les relire. */
import { confirmAction } from "../../../bridges/common.js";
import { hasWrittenChords, removeWrittenChords } from "../../../shared/music/written-chords.js";
import { selectBar } from "../model/selection.js";
import { readGridFromScore } from "../score/read-chords.js";
import { render } from "../templates.js";
import { createWritingForm } from "./write-chords.js";

const WRITING = "score";

/** Rend la fonction qui redessine la ligne. */
export function mountScoreTools(container, editor) {
  return () => {
    // Un fragment neuf à chaque dessin : ses écouteurs disparaissent avec lui.
    container.replaceChildren(...(editor.tune.abc ? [createScoreTools(editor)] : []));
  };
}

function createScoreTools(editor) {
  const { tune, grid } = editor;
  const { content, refs } = render("score-tools");
  const isWriting = editor.form === WRITING;
  refs.message.textContent = editor.message || "";

  refs.write.classList.toggle("p", isWriting);
  refs.write.addEventListener("click", () => {
    editor.form = isWriting ? null : WRITING;
    editor.message = "";
    editor.redraw();
  });
  if (isWriting) refs.writeForm.append(createWritingForm(editor));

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
    editor.message = "";
    editor.commit();
  });
  return content;
}
