/** Relie d'un coup plusieurs frais à un concert, à une répétition ou à un thème. */
import { openDialog } from "../../../shared/dom.js";
import { saveData } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { listDestinations } from "./expense-groups.js";
import { mountPurpose } from "./purpose-field.js";
import { changeRecord } from "./records.js";

export function openLinkDialog(band, expenses, refresh) {
  const { refs } = render("expense-link");
  const close = openDialog(refs.dialog);
  const [{ d: day }] = expenses;
  refs.close.addEventListener("click", close);
  refs.count.textContent = `${expenses.length} frais`;
  const purpose = mountPurpose(refs, band, {
    getSuggestion: () => ({ d: day, lieu: listDestinations(expenses)[0] }),
    onChange() {},
  });
  purpose.suggestForDay(day);
  refs.save.addEventListener("click", () => {
    for (const expense of expenses) changeRecord(expense, purpose.getValues());
    saveData();
    close();
    refresh();
  });
}
