/** Fenêtre qui liste les raccourcis du clavier ; `?` l'ouvre et la ferme. */
import { openDialog } from "../../../../shared/dom.js";
import { COMMAND_KEY } from "../../../../shared/device.js";
import { render } from "../templates.js";

let closeHelp = null;
export const isHelpOpen = () => Boolean(closeHelp);

export function showShortcuts() {
  if (closeHelp) {
    closeHelp();
    return;
  }
  const { refs } = render("shortcuts-help");
  for (const key of refs.window.querySelectorAll("kbd")) {
    key.textContent = key.textContent.replace("Ctrl", COMMAND_KEY);
  }
  closeHelp = openDialog(refs.window, () => (closeHelp = null));
  refs.close.addEventListener("click", () => closeHelp?.());
}
