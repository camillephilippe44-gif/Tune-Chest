/** Fenêtre qui liste les raccourcis du clavier ; `?` l'ouvre et la ferme. */
import { openDialog } from "../../../../shared/dom.js";
import { render } from "../templates.js";

let closeHelp = null;
export const isHelpOpen = () => Boolean(closeHelp);

export function showShortcuts() {
  if (closeHelp) {
    closeHelp();
    return;
  }
  const { refs } = render("shortcuts-help");
  closeHelp = openDialog(refs.window, () => (closeHelp = null));
  refs.close.addEventListener("click", () => closeHelp?.());
}
