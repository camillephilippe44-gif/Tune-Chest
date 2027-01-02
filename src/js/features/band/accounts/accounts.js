/** Onglet « Frais » du groupe ; ventes, compta et réserves sont masquées (shown-parts.js). */
import { createExpenses } from "./expenses-screen.js";
import { createLedger } from "./ledger-screen.js";
import { ACCOUNT_LISTS, mountRemovedButton } from "./removed-dialog.js";
import { createReserves } from "./reserves-screen.js";
import { createSales } from "./sales-screen.js";
import { HAS_TREASURY } from "./shown-parts.js";
import { mountChoice } from "../../../shared/choice.js";
import { updateView, view } from "../store.js";
import { render } from "../templates.js";

const PARTS = { f: createExpenses, v: createSales, c: createLedger, r: createReserves };

export function createAccounts(band, refresh) {
  const { content, refs } = render("accounts");
  const part = HAS_TREASURY && PARTS[view.m] ? view.m : "f";
  if (!HAS_TREASURY) refs.parts.hidden = true;
  mountChoice(refs.parts, part, (chosen) => {
    updateView({ m: chosen });
    refresh();
  });
  refs.screen.replaceWith(PARTS[part](band, refresh));

  refs.removed.replaceWith(...mountRemovedButton(band, ACCOUNT_LISTS, refresh));
  return content;
}
