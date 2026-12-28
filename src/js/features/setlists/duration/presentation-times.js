/** Réglage des durées moyennes : présentation avant un morceau, avant une chanson. */
import { createDurationField } from "../../../shared/duration/duration-field.js";
import { saveData } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { USUAL_PRESENTATIONS } from "./total.js";

export function createPresentationTimes(setlist) {
  const { content, refs } = render("presentation-times");
  for (const [name, usual] of Object.entries(USUAL_PRESENTATIONS)) {
    const chosen = setlist[name];
    const field = createDurationField(chosen, {
      usual,
      isZeroShown: true,
      onInput(seconds, isEmpty) {
        if (isEmpty) delete setlist[name];
        else setlist[name] = seconds;
        saveData();
      },
    });
    refs[name].replaceWith(field);
  }
  return content;
}
