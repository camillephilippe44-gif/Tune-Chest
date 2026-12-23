/** Options « ⚙ » : tonalité, capo, grille automatique, affichage, visibilité. */
import { saveData, toast } from "../../../shared/legacy.js";
import { openGridsOfOthers, setDiagramKey } from "../../../shared/legacy-grids.js";
import { parseKey } from "../../../shared/music/keys.js";
import { fillCapos, setCapo } from "../capo.js";
import { AUTOMATIC, getOrigin, listGrids } from "../model/tune-grids.js";
import { setDiagonal, settings } from "../settings.js";
import { render } from "../templates.js";
import { mountKeyForm } from "./key-form.js";
import { preferences } from "./preferences.js";

const LAST_CAPO = 10;

export function mountOptions(container, editor, { editorWindow, onKeyChange }) {
  const { tune, grid } = editor;
  const { content, refs } = render("editor-options");
  mountKeyForm(refs, tune, onKeyChange);
  mountCapo(refs, editor);
  refs.automatic.addEventListener("click", editor.openAutomatic);
  refs.others.addEventListener("click", () =>
    openGridsOfOthers(tune.id, () => editorWindow.showVersion(listGrids(tune).length - 1)),
  );
  mountToggle(
    refs.diagonals,
    () => settings.isDiagonal,
    () => {
      setDiagonal(!settings.isDiagonal);
      editor.redraw();
    },
  );
  mountToggle(
    refs.handwriting,
    () => preferences.isHandwriting,
    () => {
      preferences.isHandwriting = !preferences.isHandwriting;
      editor.redraw();
      if (!preferences.isHandwriting) return;
      toast(
        "✍️ Écriture à la main",
        "Écris dans les cases avec le stylet : les accords sont reconnus tout seuls.",
      );
    },
  );

  refs.public.checked = !grid.priv;
  refs.public.addEventListener("change", () => {
    if (refs.public.checked) delete grid.priv;
    else grid.priv = 1;
    editor.record();
    toast(grid.priv ? "🔒 Grille privée" : "🌍 Visible", describeVisibility(grid));
  });
  container.replaceChildren(content);
}

function describeVisibility(grid) {
  if (grid.priv) return "Les autres musiciens ne la verront plus";
  return getOrigin(grid) === AUTOMATIC
    ? "Elle sera visible une fois gardée (✔ Garder)"
    : "Visible par les autres musiciens";
}

function mountToggle(button, isOn, toggle) {
  const update = () => button.classList.toggle("p", isOn());
  update();
  button.addEventListener("click", () => {
    toggle();
    update();
  });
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
