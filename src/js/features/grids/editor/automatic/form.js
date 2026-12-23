/** Formulaire « ✨ Grille automatique » : le style, puis « Proposer ». */
import { getOrigin, isFilled, AUTOMATIC, RETOUCHED } from "../../model/tune-grids.js";
import { render } from "../../templates.js";
import { BASES, listColors, readStyle, RICH, saveStyle } from "./styles.js";

export function createAutomaticForm(editor) {
  const { tune, grid } = editor;
  const style = readStyle();
  const { content, refs } = render("automatic-form");
  refs.intro.textContent =
    `D’après la mélodie et le mode du morceau (${tune.key || "?"}). ` +
    "Une base à écouter et à retoucher.";
  const change = (changes) => {
    Object.assign(style, changes);
    saveStyle(style);
    showChoices();
  };
  const showChoices = () => {
    refs.bases.replaceChildren(
      ...BASES.map((base) => createBase(base, base.id === style.b, () => change({ b: base.id }))),
    );
    refs.colors.hidden = style.b !== RICH;
    refs.colorList.replaceChildren(
      ...listColors().map((color) =>
        createColor(color, style.c.includes(color.id), (isChosen) => {
          const others = style.c.filter((id) => id !== color.id);
          change({ c: isChosen ? [...others, color.id] : others });
        }),
      ),
    );
  };
  showChoices();
  refs.isAnticipated.checked = style.d;
  refs.isAnticipated.addEventListener("change", () => change({ d: refs.isAnticipated.checked }));
  refs.propose.addEventListener("click", () => editor.propose(style));
  refs.cancel.addEventListener("click", () => {
    editor.form = null;
    editor.redraw();
  });
  if (!isFilled(grid) || isWaiting(grid)) refs.newVersion.remove();
  return content;
}

/** Proposition pas encore gardée : une autre peut la remplacer. */
export const isWaiting = (grid) => [AUTOMATIC, RETOUCHED].includes(getOrigin(grid)) && !grid.ok;

function createBase({ icon, name, detail }, isChosen, onChoose) {
  const { button, ...refs } = render("automatic-base").refs;
  button.classList.toggle("on", isChosen);
  refs.icon.textContent = icon;
  refs.name.textContent = name;
  refs.detail.textContent = detail;
  button.addEventListener("click", onChoose);
  return button;
}

function createColor({ name, detail }, isChosen, onChange) {
  const { label, checkbox, ...refs } = render("automatic-color").refs;
  label.classList.toggle("on", isChosen);
  checkbox.checked = isChosen;
  refs.name.textContent = name;
  refs.detail.textContent = detail;
  checkbox.addEventListener("change", () => onChange(checkbox.checked));
  return label;
}
