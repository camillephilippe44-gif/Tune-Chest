/** Premiers frais : une ligne « Départ » par musicien, avec son total d'avant ReelMate. */
import { getFirstName } from "../first-names.js";
import { openDialog } from "../../../shared/dom.js";
import { notify, saveData, translate } from "../../../bridges/common.js";
import { getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { OTHER } from "./expenses.js";
import { parseAmount } from "./money.js";
import { createRecord } from "./records.js";

export function openStartDialog(band, names, refresh) {
  const { refs } = render("start-dialog");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  const fields = names.map((name) => {
    const { content, refs: row } = render("start-amount");
    row.name.textContent = getFirstName(name);
    refs.amounts.append(content);
    return { name, input: row.amount };
  });
  refs.save.addEventListener("click", () => {
    const amounts = fields
      .filter(({ input }) => input.value.trim())
      .map(({ name, input }) => ({ name, amount: parseAmount(input.value) }));
    if (!amounts.length || amounts.some(({ amount }) => amount === null)) {
      notify("Écris le montant.");
      return;
    }
    for (const { name, amount } of amounts) {
      const values = { k: OTHER, w: name, d: getCurrentDay(), n: translate("Départ"), c: amount };
      if (amount) band.fr.push(createRecord(values));
    }
    saveData();
    close();
    refresh();
  });
}
