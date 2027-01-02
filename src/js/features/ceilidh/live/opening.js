/** Un morceau dans le plein écran : son titre, ses tours et ses premières mesures. */
import { displayTitle } from "../../../bridges/common.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { getItemTune } from "../model/items.js";
import { mountOpening } from "../score-opening.js";
import { render } from "../templates.js";
import { describeTune } from "./titles.js";

/** `watch` : `createWatch` (score-opening.js). */
export function createOpening(described, watch) {
  const { item, tune } = described;
  const { refs } = render("full-screen-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(described);
  setTextOrRemove(refs.remark, item.n);
  const owned = getItemTune(item);
  if (owned) refs.missing.remove();
  if (owned?.abc) mountOpening({ ...refs, holder: refs.tune }, owned, watch);
  else refs.toggle.remove();
  return refs.tune;
}
