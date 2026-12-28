/** Durée totale de la setlist. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { describeLongDuration } from "../../../shared/duration/duration.js";
import { describeItems } from "../../../bridges/setlists.js";
import { NOTE } from "../items.js";
import { render } from "../templates.js";
import { measureSetlist } from "./total.js";

/** Rend une liste vide s'il n'y a pas de titre. */
export function createDurationSummary(setlist) {
  const lines = describeItems(setlist);
  if (lines.every(({ k: kind }) => kind === NOTE)) return [];
  const { content, refs } = render("setlist-duration");
  const { total, spoken, missing } = measureSetlist(setlist, lines);
  refs.total.textContent = describeLongDuration(total);
  refs.spoken.textContent = describeLongDuration(spoken);
  setTextOrRemove(refs.missing, missing && describeMissing(missing));
  return [content];
}

const describeMissing = (count) =>
  count === 1 ? "1 titre n’a pas encore de durée" : `${count} titres n’ont pas encore de durée`;
