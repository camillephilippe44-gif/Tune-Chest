/** Comptes → Frais : totaux de chacun, répartition, derniers frais et anciennes répartitions. */
import { getFirstName } from "../first-names.js";
import { createExpenseList } from "./expense-list.js";
import { createLine } from "./parts.js";
import { openExpenseEditor } from "./expense-editor.js";
import { computeShares, listMusicians, listOpenExpenses, sumDue } from "./expenses.js";
import { formatAmount } from "./money.js";
import { listActive, sortByDay } from "./records.js";
import { openSplitDialog, openSplitHistory } from "./split-dialog.js";
import { openStartDialog } from "./start-dialog.js";
import { formatShortDay } from "../../../bridges/common.js";
import { openBandSettings } from "../settings/settings-dialog.js";
import { listPseudos } from "../members.js";
import { createMessage, render } from "../templates.js";

const NO_EXPENSE =
  "Aucun frais. Note un trajet, un repas ou un achat : l’appli calcule ce que chacun doit recevoir.";

export function createExpenses(band, refresh) {
  const { content, refs } = render("expenses");
  const names = listMusicians(band, listPseudos(band));
  const expenses = listOpenExpenses(band);
  const shares = computeShares(band, names);

  refs.add.addEventListener("click", () => openExpenseEditor(band, null, {}, refresh));
  refs.settings.addEventListener("click", () => openBandSettings(band, refresh));
  refs.shares.append(...shares.map(createShare));
  refs.total.textContent = formatAmount(sumDue(shares));
  refs.split.addEventListener("click", () => openSplitDialog(band, shares, refresh));
  if (!expenses.length) refs.split.remove();
  if (expenses.length || band.frd.length) refs.start.remove();
  refs.start.addEventListener("click", () => openStartDialog(band, names, refresh));

  const columns = shares.map(({ n: name }) => name);
  const hasExpenses = listActive(band.fr).length > 0;
  refs.expenses.append(
    hasExpenses ? createExpenseList(band, columns, refresh) : createMessage(NO_EXPENSE),
  );

  const splits = sortByDay(listActive(band.frd));
  if (!splits.length) refs.historyTitle.remove();
  refs.history.append(
    ...splits.map((split) =>
      createLine({
        title: `Répartition du ${formatShortDay(split.d)}`,
        details: [getFirstName(split.by)],
        amount: sumDue(split.t),
        onOpen: () => openSplitHistory(band, split, refresh),
      }),
    ),
  );
  return content;
}

function createShare({ n: name, c: total, due }) {
  const { content, refs } = render("expense-share");
  refs.name.textContent = getFirstName(name);
  refs.total.textContent = formatAmount(total);
  refs.due.textContent = formatAmount(due);
  return content;
}
