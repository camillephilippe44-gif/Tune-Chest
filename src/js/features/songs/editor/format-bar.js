/** Barre de mise en forme : police, taille, interligne, couleur, gras, alignement, annuler. */
import { addOptions, updateCssVariables } from "../../../shared/dom.js";
import { createColorPicker, getOwnColor, isOwnColor } from "../../../shared/own-color/own-color.js";
import { translate } from "../../../bridges/common.js";
import { COLORS, FONTS, LINE_HEIGHTS, SIZES } from "../formats.js";
import { render } from "../templates.js";

const TOGGLES = ["b", "i", "u"];

export function bindFormatBar(refs, doc, area) {
  const selects = { f: refs.font, z: refs.size, lh: refs.lineHeight };
  fill(refs.font, FONTS);
  fill(refs.size, SIZES);
  fill(refs.lineHeight, LINE_HEIGHTS, (label) => `≡ ${translate(label)}`);
  const own = createColorButton([getOwnColor(), "Ma dernière couleur"]);
  const ownButton = own.querySelector("button");
  refs.colors.append(
    ...Object.entries(COLORS).map(createColorButton),
    own,
    createColorPicker((color) => {
      showOwn(color);
      area.setFormat("c", color);
    }),
  );
  const buttons = [...refs.formatBar.querySelectorAll("[data-format-name]")];

  for (const [name, select] of Object.entries(selects)) {
    select.addEventListener("change", () => area.setFormat(name, select.value));
  }
  for (const button of buttons) {
    const { formatName: name, formatValue: value } = button.dataset;
    button.addEventListener("click", () => {
      if (TOGGLES.includes(name)) area.toggleFormat(name);
      else area.setFormat(name, value);
    });
  }
  // Toucher un bouton ne doit pas faire perdre la sélection du texte.
  for (const type of ["pointerdown", "mousedown"]) {
    refs.formatBar.addEventListener(type, (event) => {
      if (event.target.closest("button")) event.preventDefault();
    });
  }
  refs.undo.addEventListener("click", () => area.undo());
  refs.redo.addEventListener("click", () => area.redo());
  refs.clearFormat.addEventListener("click", () => {
    doc.clearFormat();
    area.redraw();
  });
  refs.wholeText.addEventListener("click", selectWholeText);
  return { draw };

  function selectWholeText() {
    const isFocused = area.isFocused;
    doc.select(doc.selection.end);
    if (isFocused) area.showSelection();
    else getSelection().removeAllRanges();
    draw();
  }

  function showOwn(color) {
    ownButton.hidden = !color;
    ownButton.dataset.formatValue = color;
    updateCssVariables(ownButton, { "--own-color": color });
  }

  function draw() {
    const color = doc.getFormat("c");
    showOwn(isOwnColor(color) ? color : getOwnColor());
    refs.wholeText.classList.toggle("on", !doc.hasSelection);
    refs.selection.classList.toggle("on", doc.hasSelection);
    refs.selection.disabled = !doc.hasSelection;
    for (const [name, select] of Object.entries(selects)) select.value = doc.getFormat(name);
    for (const button of buttons) {
      const { formatName, formatValue } = button.dataset;
      const isOn = String(doc.getFormat(formatName)) === formatValue;
      button.classList.toggle("on", isOn);
      button.ariaPressed = String(isOn);
    }
    refs.undo.disabled = !doc.canUndo;
    refs.redo.disabled = !doc.canRedo;
  }
}

const fill = (select, labels, write = (label) => label) =>
  addOptions(
    select,
    Object.entries(labels).map(([value, label]) => ({ value, label: write(label) })),
  );

function createColorButton([value, label]) {
  const { content, refs } = render("color");
  refs.color.dataset.formatValue = value;
  refs.color.title = label;
  refs.color.ariaLabel = label;
  refs.dot.classList.add(`ly-c-${isOwnColor(value) || !value ? "own" : value}`);
  return content;
}
