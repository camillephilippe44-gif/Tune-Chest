/** Combien de mesures écrire ? Le même choix pour un nouveau morceau et dans l'éditeur. */
import { addOptions, loadTemplates, selectValue } from "../dom.js";
import html from "./bar-count.html";

const render = loadTemplates(html);
const COUNTS = [4, 8, 12, 16, 24, 32, 40, 48, 64];
/** Deux parties de huit. */
const USUAL_COUNT = 16;

/** Rend `{ element, read }` ; `read()` rend `{ count, hasPickup }`. */
export function createBarCount() {
  const { refs } = render("bar-count");
  addOptions(
    refs.count,
    COUNTS.map((count) => ({ value: count, label: count })),
  );
  selectValue(refs.count, String(USUAL_COUNT));
  return {
    element: refs.choice,
    read: () => ({ count: Number(refs.count.value), hasPickup: refs.pickup.checked }),
  };
}
