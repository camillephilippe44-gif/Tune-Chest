/** Éditeur d'accord, à la manière de Guitar Pro : le nom suit le diagramme, et inversement. */
import { notify, toast } from "../../shared/legacy.js";
import { openDialog } from "../../shared/dom.js";
import { countUse } from "../../shared/legacy-usage.js";
import { getInstrumentName, parseChord, writeFrets } from "../../shared/legacy-chords.js";
import { createNaming } from "./editor-naming.js";
import { ChordEditor } from "./editor-state.js";
import { isFavorite, toggleFavorite } from "./favorites.js";
import { fillNeck } from "./neck.js";
import { createPositions } from "./position-list.js";
import { pickPosition, setGridPosition } from "./positions.js";
import { settings } from "./settings.js";
import { render } from "./templates.js";

const ARROWS = { ArrowUp: -1, ArrowDown: 1 };
const noAction = () => {};

/**
 * `name` et `frets` : accord de départ. `isLocked` : on choisit une position pour cet accord.
 * `onConfirm(name, position)` reçoit la position écrite, comme « x32010 ».
 */
export function openChordEditor({
  confirmLabel = "＋ Ajouter à la grille",
  onConfirm = noAction,
  onFavoriteChange = noAction,
  ...chord
}) {
  countUse("a:diag");
  document.getElementById("dgmod")?.remove();
  const editor = new ChordEditor(chord);
  const { refs } = render("editor");
  const close = openDialog(refs.dialog);
  const view = { editor, box: refs.box, confirmLabel, close, onConfirm, onFavoriteChange };
  view.redraw = () => drawEditor(view);

  refs.dialog.addEventListener("keydown", (event) => {
    const shift = ARROWS[event.key];
    if (!shift || event.target.closest("input, select, textarea")) return;
    event.preventDefault();
    editor.move(shift);
    view.redraw();
  });
  view.redraw();
  refs.dialog.focus({ preventScroll: true });
}

/** Choisit la position d'un accord dans une grille. */
export function choosePosition(grid, name, onChange) {
  openChordEditor({
    name,
    frets: pickPosition(grid, name),
    isLocked: true,
    confirmLabel: "✔ Utiliser cette position",
    onFavoriteChange: onChange,
    onConfirm: (_, position) => {
      setGridPosition(grid, name, position);
      onChange();
    },
  });
}

/** Redessine tout l'éditeur, sans perdre l'endroit où la personne en était. */
function drawEditor(view) {
  const { editor, box } = view;
  const { scrollTop } = box;
  const { content, refs } = render("editor-content");
  const subject = editor.isLocked ? editor.name : "Accord";
  refs.title.textContent = `▦ ${subject} · ${getInstrumentName(settings.instrument)}`;
  refs.close.addEventListener("click", view.close);
  refs.naming.replaceWith(editor.isLocked ? createWarning(editor) : createNaming(view));
  fillNeck(refs, view);
  refs.positions.replaceWith(createPositions(view));
  fillFooter(refs, view);
  box.replaceChildren(content);
  box.scrollTop = scrollTop;
}

/** Prévient quand le diagramme donne un autre accord que celui demandé. */
function createWarning({ name, actualName }) {
  if (!actualName || actualName === name || !parseChord(actualName)) return "";
  const { content, refs } = render("other-name");
  refs.actual.textContent = actualName;
  refs.expected.textContent = `, pas ${name}.`;
  return content;
}

function fillFooter(refs, view) {
  const { editor } = view;
  const isKept = isFavorite(editor.name, writeFrets(editor.frets));
  refs.cancel.addEventListener("click", view.close);
  refs.favorite.textContent = isKept ? "★ Favori" : "☆ Favori";
  refs.favorite.addEventListener("click", () => changeFavorite(view));
  refs.confirm.textContent = view.confirmLabel;
  refs.confirm.disabled = !editor.isLocked && !editor.chord;
  refs.confirm.addEventListener("click", () => confirmChord(view));
}

function changeFavorite({ editor, redraw, onFavoriteChange }) {
  if (!editor.chord) {
    notify("Donne d’abord un nom d’accord reconnu.");
    return;
  }
  const isAdded = toggleFavorite(editor.name, writeFrets(editor.frets));
  toast(
    isAdded ? "★ Ajouté aux favoris" : "☆ Retiré des favoris",
    `${editor.name} · ${getInstrumentName(settings.instrument)}`,
  );
  redraw();
  onFavoriteChange();
}

function confirmChord({ editor, close, onConfirm }) {
  if (!editor.chord) {
    notify("Nom d’accord non reconnu (ex. D, Em7, G/B).");
    return;
  }
  close();
  onConfirm(editor.name, writeFrets(editor.frets));
}
