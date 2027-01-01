/** Partition encore vide : combien de mesures préparer, avant d'écrire au stylet. */
import { createBarCount } from "../../../../shared/bar-count/bar-count.js";
import { loadTemplates, openDialog } from "../../../../shared/dom.js";
import html from "./bar-count-dialog.html";

const render = loadTemplates(html);

/** `onChoose({ count, hasPickup })`. */
export function askBarCount(onChoose) {
  const { refs } = render("bar-count-dialog");
  const choice = createBarCount();
  refs.confirm.before(choice.element);
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.confirm.addEventListener("click", () => {
    close();
    onChoose(choice.read());
  });
}
