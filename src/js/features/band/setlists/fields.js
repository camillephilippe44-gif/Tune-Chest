/** Nom, détails et titres d'une setlist ou d'une proposition. */
import { createSetlistItems } from "../../../bridges/band.js";
import { render } from "../templates.js";
import { openRepertoirePicker } from "./repertoire-picker.js";
import { bindField, mountDetails } from "./settings.js";

/** Tout ce qui se modifie ; `edited` : la setlist, ou la proposition. */
export function createFields(band, edited, refresh) {
  const { content, refs } = render("setlist-fields");
  bindField(refs.name, edited, "name");
  mountDetails(refs, { band, edited, refresh });
  refs.add.addEventListener("click", () => openRepertoirePicker(band, edited, refresh));
  refs.items.append(...createSetlistItems(edited, refresh));
  if (edited.items.length) refs.empty.remove();
  return content;
}
