/** Bilan d'une date de l'agenda : cachet, ventes, dépenses, frais, et ce qu'il reste. */
import { openDialog } from "../../../shared/dom.js";
import { translate } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { openEntryEditor } from "./entry-editor.js";
import { openExpenseEditor } from "./expense-editor.js";
import { createExpenseLine } from "./expense-line.js";
import { createEntryLine } from "./ledger-screen.js";
import { formatAmount } from "./money.js";
import { describeEvent } from "./parts.js";
import { listActive } from "./records.js";
import { openSaleEditor } from "./sale-editor.js";
import { createSaleLine } from "./sales-screen.js";
import { HAS_TREASURY } from "./shown-parts.js";
import { INCOME, summarizeEvent } from "./treasury.js";

export function openEventAccounts(band, event, refresh) {
  const { refs } = render("event-accounts");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  if (!HAS_TREASURY) hideTreasury(refs);
  refs.event.textContent = describeEvent(event);
  const context = { eventId: event.id };
  const fee = { k: INCOME, n: translate("Cachet"), d: event.d, ev: event.id };
  refs.addFee.addEventListener("click", () => openEntryEditor(band, null, fee, draw));
  refs.addSale.addEventListener("click", () => openSaleEditor(band, null, context, draw));
  refs.addExpense.addEventListener("click", () => openExpenseEditor(band, null, context, draw));
  draw();

  function draw() {
    const summary = summarizeEvent(band, event.id);
    for (const name of ["income", "sales", "spent", "expenses", "rest"]) {
      refs[name].textContent = formatAmount(summary[name]);
    }
    const ofEvent = (records) => listActive(records).filter(({ ev }) => ev === event.id);
    const ofTreasury = (records) => (HAS_TREASURY ? ofEvent(records) : []);
    refs.lines.replaceChildren(
      ...ofTreasury(band.cpt).map((entry) =>
        createEntryLine(entry, () => openEntryEditor(band, entry, {}, draw)),
      ),
      ...ofTreasury(band.vnt).map((sale) =>
        createSaleLine(band, sale, () => openSaleEditor(band, sale, {}, draw)),
      ),
      ...ofEvent(band.fr).map((expense) =>
        createExpenseLine(expense, () => openExpenseEditor(band, expense, {}, draw)),
      ),
    );
  }
}

/** Seulement les frais de la date. */
function hideTreasury({ dialog, title }) {
  title.textContent = "💶 Frais";
  for (const element of dialog.querySelectorAll("[data-treasury]")) element.hidden = true;
}
