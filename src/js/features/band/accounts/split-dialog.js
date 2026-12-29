/** Répartir les frais, et revoir ou annuler une ancienne répartition. */
import { getFirstName } from "../first-names.js";
import { openDialog } from "../../../shared/dom.js";
import { confirmAction, formatLongDay, saveData, toast } from "../../../bridges/common.js";
import { getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { createExpenseLine } from "./expense-line.js";
import { applySplit, cancelSplit, listExpensesOf, sumDue } from "./expenses.js";
import { formatAmount } from "./money.js";
import { fillReserveChoice } from "./parts.js";
import { createRecord, listActive, removeRecord } from "./records.js";
import { HAS_TREASURY } from "./shown-parts.js";

export function openSplitDialog(band, shares, refresh) {
  const { refs } = render("split-dialog");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  showShares(refs, shares);
  fillReserveChoice(refs.reserve, band);
  if (!HAS_TREASURY || !listActive(band.res).length) refs.payment.remove();
  refs.confirm.addEventListener("click", () => {
    const split = createRecord({ d: getCurrentDay(), t: shares });
    if (refs.reserve.value) split.res = refs.reserve.value;
    applySplit(band, split);
    saveData();
    close();
    refresh();
    toast("Frais répartis : les compteurs repartent de zéro.", "");
  });
}

export function openSplitHistory(band, split, refresh) {
  const { refs } = render("split-history");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.date.textContent = formatLongDay(split.d);
  showShares(refs, split.t);
  refs.expenses.append(
    ...listExpensesOf(band, split.id).map((expense) => {
      const line = createExpenseLine(expense, () => {});
      line.firstElementChild.disabled = true;
      return line;
    }),
  );
  refs.cancel.addEventListener("click", async () => {
    const question = "Annuler cette répartition ? Ses frais reviendront dans les compteurs.";
    if (!(await confirmAction(question))) return;
    cancelSplit(band, split);
    removeRecord(split);
    saveData();
    close();
    refresh();
  });
}

function showShares(refs, shares) {
  for (const { n: name, c: total, due } of shares) {
    const { content, refs: row } = render("expense-share");
    row.name.textContent = getFirstName(name);
    row.total.textContent = formatAmount(total);
    row.due.textContent = formatAmount(due);
    refs.shares.append(content);
  }
  refs.total.textContent = formatAmount(sumDue(shares));
}
