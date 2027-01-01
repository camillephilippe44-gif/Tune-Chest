/** Options « ⚙ » : tonalité, capo, grille automatique, affichage, visibilité. */
import { saveData, toast } from "../../../bridges/common.js";
import { openGridsOfOthers, setDiagramKey } from "../../../bridges/grids.js";
import { openTuneExport } from "../../../bridges/sharing.js";
import { createWritingMode } from "../../../shared/ink/writing-bar.js";
import { parseKey } from "../../../shared/music/keys.js";
import { fillCapos, setCapo } from "../capo.js";
import { createDiagramChoice } from "../diagram-choice.js";
import { AUTOMATIC, getOrigin, listGrids } from "../model/tune-grids.js";
import { describeDiagonals, setDiagonal, settings } from "../settings.js";
import { render } from "../templates.js";
import { mountKeyForm } from "./key-form.js";
import { preferences } from "./preferences.js";
import { mountScoreTools } from "./score-tools.js";

const LAST_CAPO = 10;

/** Rend la fonction qui montre les options choisies. */
export function mountOptions(container, editor, { editorWindow, onKeyChange }) {
  const { tune, grid } = editor;
  const { content, refs } = render("editor-options");
  mountKeyForm(refs, tune, onKeyChange);
  mountCapo(refs, editor);
  refs.automatic.addEventListener("click", editor.propose);
  refs.others.addEventListener("click", () =>
    openGridsOfOthers(tune.id, () => editorWindow.showVersion(listGrids(tune).length - 1)),
  );
  const { icon, title } = describeDiagonals();
  refs.diagonalsIcon.textContent = icon;
  refs.diagonals.title = title;
  refs.diagonals.addEventListener("click", () => {
    setDiagonal(!settings.isDiagonal);
    editor.redraw();
  });
  refs.handwriting.addEventListener("click", () => toggleHandwriting(editor));
  const diagrams = createDiagramChoice(editor.redraw);
  refs.diagrams.replaceWith(diagrams.element);
  const drawScoreTools = mountScoreTools(refs.scoreTools, editor);
  refs.share.addEventListener("click", () => openTuneExport(tune, { grid }));

  refs.public.checked = !grid.priv;
  refs.public.addEventListener("change", () => {
    if (refs.public.checked) delete grid.priv;
    else grid.priv = 1;
    editor.record();
    toast(grid.priv ? "🔒 Grille privée" : "🌍 Visible", describeVisibility(grid));
  });
  container.replaceChildren(content);
  return () => {
    diagrams.update();
    drawScoreTools();
    refs.diagonals.classList.toggle("p", settings.isDiagonal);
    refs.handwriting.classList.toggle("p", preferences.isHandwriting);
  };
}

/** Cases où écrire au stylet, ou grille ordinaire. */
export function toggleHandwriting(editor) {
  preferences.isHandwriting = !preferences.isHandwriting;
  preferences.writing = createWritingMode();
  editor.redraw();
}

function describeVisibility(grid) {
  if (grid.priv) return "Les autres musiciens ne la verront plus";
  return getOrigin(grid) === AUTOMATIC
    ? "Elle sera visible une fois gardée (✔ Garder)"
    : "Visible par les autres musiciens";
}

function mountCapo({ capo: select, capoHelp }, editor) {
  const { tune, grid } = editor;
  const show = () => {
    capoHelp.textContent = grid.capo ? "formes à jouer · accords réels enregistrés" : "";
    setDiagramKey(getPlayedKey(tune.key, grid.capo || 0));
  };
  fillCapos(select, LAST_CAPO, (capo) => (capo ? `case ${capo}` : "non"));
  select.value = grid.capo || 0;
  show();
  select.addEventListener("change", () => {
    setCapo(grid, select.value);
    show();
    editor.commit();
  });
}

/** Tonalité des positions jouées avec le capo. */
function getPlayedKey(key, capo) {
  const parsed = parseKey(key);
  return parsed && { ...parsed, note: (parsed.note - capo + 12) % 12 };
}
