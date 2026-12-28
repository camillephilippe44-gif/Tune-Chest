/** Durée totale de la setlist, et durée moyenne d'une présentation. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { describeLongDuration } from "../../../shared/duration/duration.js";
import { saveData } from "../../../bridges/common.js";
import { describeItems } from "../../../bridges/setlists.js";
import { NOTE } from "../items.js";
import { render } from "../templates.js";
import { getPresentation, measureSetlist } from "./total.js";

/** Rend une liste vide s'il n'y a pas de titre. `isReadOnly` : une setlist validée. */
export function createDurationSummary(setlist, { isReadOnly = false } = {}) {
  const lines = describeItems(setlist);
  if (lines.every(({ k: kind }) => kind === NOTE)) return [];
  const { content, refs } = render("setlist-duration");
  const showTotal = () => {
    const { total, spoken } = measureSetlist(setlist, lines);
    refs.total.textContent = describeLongDuration(total);
    refs.spoken.textContent = describeLongDuration(spoken);
  };
  showTotal();
  const { missing } = measureSetlist(setlist, lines);
  setTextOrRemove(refs.missing, missing && describeMissing(missing));
  if (isReadOnly) refs.average.remove();
  refs.presentation.value = getPresentation(setlist);
  refs.presentation.addEventListener("input", () => {
    writeSeconds(setlist, "pr", refs.presentation.value);
    saveData();
    showTotal();
  });
  return [content];
}

const describeMissing = (count) =>
  count === 1 ? "1 titre n’a pas encore de durée" : `${count} titres n’ont pas encore de durée`;

/** Un champ vidé reprend la durée habituelle ; 0 veut dire « sans présentation ». */
export function writeSeconds(target, name, text) {
  if (text.trim() === "") delete target[name];
  else target[name] = Math.max(0, Math.round(Number(text)) || 0);
}
