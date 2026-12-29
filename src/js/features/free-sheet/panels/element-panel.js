/** Panneau d'un élément : le déplacer, le régler, en ajouter un autre dessous. */
import { duplicateElement, removeElement, swapElement } from "../element-actions.js";
import {
  BARS,
  changeBarCount,
  countRows,
  DIAGRAMS,
  getLabel,
  getMaxOffset,
  INK,
  listLabels,
  setLabel,
  setOffset,
  TITLE,
} from "../elements.js";
import { canExtendMark, findMark, REPEATS, setMark, setMarkExtended } from "../right-marks.js";
import { createButton } from "../button.js";
import { render } from "../templates.js";
import { createAddButtons } from "./add-buttons.js";
import { createDiagramSettings } from "./diagram-settings.js";

const USUAL_LABELS = ["A", "A′", "B", "B′", "C", "C′", "Intro", "Break", "Fin"];
const TITLES = { [BARS]: "", [TITLE]: "Titre", [DIAGRAMS]: "Diagrammes", [INK]: "Écriture" };

export function createElementPanel(editor, actions) {
  const { refs } = render("element-panel");
  const element = editor.getSelectedElement();
  refs.title.textContent = TITLES[element.k] ?? "Texte";
  refs.up.addEventListener("click", () => swapElement(editor, -1));
  refs.down.addEventListener("click", () => swapElement(editor, 1));
  if (getMaxOffset(element)) {
    refs.left.addEventListener("click", () => shift(-1));
    refs.right.addEventListener("click", () => shift(1));
  } else {
    refs.left.remove();
    refs.right.remove();
  }
  refs.duplicate.addEventListener("click", () => duplicateElement(editor));
  refs.remove.addEventListener("click", () => removeElement(editor));
  refs.close.addEventListener("click", () => editor.select(null));

  if (element.k === BARS) refs.settings.append(createBarsSettings(editor, element, actions));
  else if (element.k === DIAGRAMS) refs.settings.append(createDiagramSettings(editor, element));
  refs.add.replaceWith(createAddButtons(editor, actions));
  return refs.panel;

  function shift(step) {
    setOffset(element, (element.of || 0) + step);
    editor.update();
  }
}

/** Ligne choisie d'une suite de mesures : chacune a son repère. */
const getSelectedRow = ({ state }, element) =>
  Math.min(state.selection.row || 0, countRows(element) - 1);

function createBarsSettings(editor, element, { showLabel }) {
  const { content, refs } = render("bars-settings");
  const row = getSelectedRow(editor, element);
  const label = getLabel(element, row);
  if (countRows(element) > 1) refs.rowNumber.textContent = `ligne ${row + 1}`;
  refs.label.value = label;
  refs.label.addEventListener("input", () => {
    setLabel(element, row, refs.label.value);
    showLabel(element, row);
  });
  refs.label.addEventListener("change", editor.record);
  refs.label.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    refs.label.blur();
    editor.redraw();
  });

  const labels = new Set([...USUAL_LABELS, ...listLabels(editor.getElements())]);
  refs.usualLabels.append(
    ...[...labels].map((name) =>
      createButton(
        name,
        () => {
          setLabel(element, row, name === label ? "" : name);
          editor.update();
        },
        { isOn: name === label },
      ),
    ),
  );

  refs.barCount.textContent = element.m.length;
  const connect = (button, change, step) =>
    button.addEventListener("click", () => {
      change(element, step);
      editor.update();
    });
  connect(refs.fewerBars, changeBarCount, -1);
  connect(refs.moreBars, changeBarCount, 1);
  mountMark(refs, editor, element, row);
  return content;
}

/** À droite de la ligne : « ×2 », « ×3 »… ou un petit texte, et l'accolade sur la ligne suivante. */
function mountMark(refs, editor, element, row) {
  const mark = findMark(element, row);
  const write = (text) => {
    setMark(element, row, text);
    editor.update();
  };
  refs.repeats.replaceWith(
    ...REPEATS.map((text) => {
      const isOn = mark?.text === text;
      return createButton(text, () => write(isOn ? "" : text), { isOn });
    }),
  );
  refs.markText.value = REPEATS.includes(mark?.text) ? "" : mark?.text || "";
  refs.markText.addEventListener("change", () => write(refs.markText.value));
  refs.markText.addEventListener("keydown", (event) => {
    if (event.key === "Enter") refs.markText.blur();
  });
  const isBraced = mark?.span > 1;
  refs.brace.classList.toggle("p", isBraced);
  refs.brace.ariaPressed = String(isBraced);
  refs.brace.hidden = countRows(element) < 2;
  refs.brace.disabled = !isBraced && !canExtendMark(element, row);
  refs.brace.addEventListener("click", () => {
    setMarkExtended(element, row, !isBraced);
    editor.update();
  });
}
