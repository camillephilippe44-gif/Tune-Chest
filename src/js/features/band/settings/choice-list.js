/** Liste modifiable des réglages : tarifs au kilomètre (`tar`) types de frais (`tfr`) ou thèmes (`tan`). */
import { saveData, toastWarning, translate } from "../../../bridges/common.js";
import { createId } from "../../../bridges/sharing.js";
import { getCurrencySymbol, toField } from "../accounts/money.js";
import { render } from "../templates.js";
import { editChoices, listChoices, parseRate } from "./settings.js";

const RATES = "tar";

export function mountChoiceList(band, name, list, addButton) {
  addButton.addEventListener("click", () => {
    editChoices(band, name).push({ id: createId(), n: "" });
    draw();
    list.lastElementChild.querySelector("input").focus();
  });
  draw();
  return { draw };

  function draw() {
    list.replaceChildren(...listChoices(band, name).map(createRow));
  }

  function change(id, values) {
    Object.assign(
      editChoices(band, name).find((choice) => choice.id === id),
      values,
    );
    saveData();
  }

  function createRow({ id, n: label, r: rate }) {
    const { content, refs: row } = render("choice-row");
    row.name.value = translate(label);
    row.name.addEventListener("change", () => change(id, { n: row.name.value.trim() }));
    if (name === RATES) mountRate(row, id, rate);
    else row.price.remove();
    row.remove.addEventListener("click", () => {
      band[name] = editChoices(band, name).filter((choice) => choice.id !== id);
      saveData();
      draw();
    });
    return content;
  }

  function mountRate(row, id, savedRate) {
    let rate = savedRate;
    row.unit.textContent = `${getCurrencySymbol()}/km`;
    row.rate.value = toField(rate);
    row.rate.addEventListener("change", () => {
      const typed = parseRate(row.rate.value);
      if (typed) {
        rate = typed;
        change(id, { r: rate });
      } else toastWarning("Écris un tarif, par exemple 0,25.");
      row.rate.value = toField(rate);
    });
  }
}
