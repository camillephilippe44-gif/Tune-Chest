/** Outils des mesures choisies : copier, coller, effacer, enlever, proposer d'autres accords. */
import { confirmAction, notify } from "../../../bridges/common.js";
import {
  clearBars,
  copyBars,
  duplicateBars,
  insertBar,
  pasteBars,
  removeBars,
} from "../model/bar-edits.js";
import { selectBar, selectBlock, selectFrom, selectRange } from "../model/selection.js";
import { last } from "../../../shared/lists.js";
import { render } from "../templates.js";
import { clipboard } from "./clipboard.js";
import { preferences } from "./preferences.js";

const writePlural = (count) => (count > 1 ? "s" : "");

/** Rend `{ draw, use }` ; `use("copy")` utilise un outil, comme son bouton. */
export function mountBarTools(container, editor) {
  const { grid, selection } = editor;
  const tools = {
    single: () => selectBar(selection, selection.current),
    extend: () => {
      selection.isExtending = !selection.isExtending;
    },
    block: () => selectBlock(selection, grid.m.length),
    all: () => selectRange(selection, 0, grid.m.length - 1),
    copy: () => copy("copiée"),
    cut,
    paste,
    duplicate,
    copyPrevious,
    insert,
    clear,
    remove,
    propose: editor.regenerate,
  };
  return { draw, use };

  function draw() {
    const isOpen = preferences.areBarToolsOpen || selection.range || selection.isExtending;
    container.replaceChildren(...(isOpen ? [createTools()] : []));
  }
  async function use(name) {
    await tools[name]();
    editor.redraw();
  }

  function createTools() {
    const { content, refs } = render("bar-tools");
    refs.tools.classList.toggle("has-range", Boolean(selection.range));
    const { range, current, isExtending, isSelecting } = selection;
    const count = editor.listSelected().length;
    refs.label.textContent = describeSelection(range, current, isExtending, count);
    refs.extend.classList.toggle("p", isExtending);
    refs.copy.title = range ? "Copier les mesures sélectionnées" : "Copier cette mesure";
    refs.remove.title = range
      ? "Enlever ces mesures de la grille"
      : "Enlever cette mesure de la grille";
    const copied = clipboard.bars.length;
    refs.paste.textContent = `📥 Coller${copied ? ` (${copied})` : ""}`;
    refs.paste.disabled = !copied;
    refs.paste.classList.toggle("p", copied > 0);
    refs.propose.textContent = `✨ ${count}`;
    if (isSelecting) refs.extend.remove();
    if (!range) for (const button of [refs.single, refs.propose]) button.remove();
    else for (const button of [refs.copyPrevious, refs.insert]) button.remove();
    for (const name of Object.keys(tools)) {
      refs[name].addEventListener("click", () => use(name));
    }
    return content;
  }

  /** `done` : « copiée » ou « coupée ». */
  function copy(done) {
    clipboard.bars = copyBars(grid, editor.listSelected());
    selectBar(selection, selection.current);
    preferences.areBarToolsOpen = true;
    const count = clipboard.bars.length;
    const plural = writePlural(count);
    const copied = `${count} mesure${plural} ${done}${plural}`;
    notify(`${copied}. Touche la mesure de destination puis « Coller ».`);
  }

  /** Les mesures restent, vides. */
  function cut() {
    const selected = editor.listSelected();
    copy("coupée");
    clearBars(grid, selected);
    editor.record();
  }

  /** La copie devient la sélection : on peut dupliquer encore. */
  function duplicate() {
    const selected = editor.listSelected();
    const start = duplicateBars(grid, selected[0], last(selected));
    selectFrom(selection, start, start + selected.length - 1);
    editor.record();
  }

  function paste() {
    const { bars } = clipboard;
    if (!bars.length) {
      notify("Rien à coller : copie d’abord une mesure.");
      return;
    }
    const [start] = editor.listSelected();
    pasteBars(grid, bars, start);
    selectBar(selection, start);
    editor.record();
    const plural = writePlural(bars.length);
    notify(`${bars.length} mesure${plural} collée${plural}.`);
  }

  function copyPrevious() {
    const { current } = selection;
    if (current > 0) editor.setBar([...grid.m[current - 1]]);
    else notify("Pas de mesure avant celle-ci.");
  }

  function insert() {
    selectBar(selection, insertBar(grid, selection.current));
    editor.commit();
  }

  function clear() {
    const selected = editor.listSelected();
    clearBars(grid, selected);
    editor.record();
    notify(
      selected.length > 1
        ? `${selected.length} mesures effacées (↶ pour annuler).`
        : "Mesure effacée (↶ pour annuler).",
    );
  }

  async function remove() {
    const selected = editor.listSelected();
    const question = `Enlever ${selected.length} mesures de la grille ?`;
    if (selected.length > 1 && !(await confirmAction(question))) return;
    removeBars(grid, selected);
    selectBar(selection, selection.current);
    editor.commit();
  }
}

function describeSelection(range, current, isExtending, count) {
  if (isExtending) return "Touche la dernière mesure…";
  if (count > 1) return `Mes. ${range.first + 1}–${range.last + 1} (${count})`;
  return `Mes. ${current + 1}`;
}
