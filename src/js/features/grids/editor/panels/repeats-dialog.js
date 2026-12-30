/** La grille a d'autres accords à la reprise : que faire de la partition, où elle n'est pas écrite ? */
import { openDialog } from "../../../../shared/dom.js";
import { render } from "../../templates.js";

export const ALL_PASSES = "all";
export const FIRST_PASS = "first";

/** Rend `ALL_PASSES` (dérouler), `FIRST_PASS`, ou `null` si la personne renonce. */
export function askAboutRepeats(canUnroll) {
  const { dialog, unroll, keep, cancel, impossible } = render("different-repeats").refs;
  if (canUnroll) impossible.remove();
  else unroll.remove();
  return new Promise((resolve) => {
    const close = openDialog(dialog);
    const answerWith = (choice) => () => {
      close();
      resolve(choice);
    };
    unroll.addEventListener("click", answerWith(ALL_PASSES));
    keep.addEventListener("click", answerWith(FIRST_PASS));
    cancel.addEventListener("click", answerWith(null));
  });
}
