/** Onglet « Comptes » du groupe : frais des musiciens, ventes et stocks, compta, réserves. */
import { createExpenses } from "./expenses-screen.js";
import { createLedger } from "./ledger-screen.js";
import { ACCOUNT_LISTS, mountRemovedButton } from "./removed-dialog.js";
import { createReserves } from "./reserves-screen.js";
import { createSales } from "./sales-screen.js";
import { mountChoice } from "../choice.js";
import { updateView, view } from "../store.js";
import { render } from "../templates.js";

const PARTS = { f: createExpenses, v: createSales, c: createLedger, r: createReserves };

export function createAccounts(band, refresh) {
  const { content, refs } = render("accounts");
  const part = PARTS[view.m] ? view.m : "f";
  mountChoice(refs.parts, part, (chosen) => {
    updateView({ m: chosen });
    refresh();
  });
  refs.screen.replaceWith(PARTS[part](band, refresh));

  refs.removed.replaceWith(...mountRemovedButton(band, ACCOUNT_LISTS, refresh));
  return content;
}
