/** Liste « Accords simplifiés, normaux, complets ». */
import { setChordLevel, settings } from "../settings.js";
import { render } from "../templates.js";

export function createLevelSelect(onChange) {
  const { select } = render("chord-levels").refs;
  select.value = settings.chordLevel;
  select.addEventListener("change", () => {
    setChordLevel(select.value);
    onChange();
  });
  return select;
}
