/** Un morceau dans le plein écran : son titre, ses tours et ses premières mesures. */
import { displayTitle, saveData } from "../../../bridges/common.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { describeGridCheck } from "../model/grid-check.js";
import { getItemTune, toggleReview } from "../model/items.js";
import { mountOpening } from "../../../shared/score-view/tune-opening.js";
import { render } from "../templates.js";
import { describeTune } from "./titles.js";

/** `watch` : `createWatch` (score-opening.js). */
export function createOpening(described, watch) {
  const { item, tune } = described;
  const { refs } = render("full-screen-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(described);
  setTextOrRemove(refs.remark, [item.n, describeGridCheck(item)].filter(Boolean).join(" · "));
  const showReview = () => refs.review.setAttribute("aria-pressed", Boolean(item.rv));
  refs.review.addEventListener("click", () => {
    toggleReview(item);
    saveData();
    showReview();
  });
  showReview();
  const owned = getItemTune(item);
  if (owned) refs.missing.remove();
  if (owned?.abc) mountOpening({ ...refs, holder: refs.tune }, owned, watch);
  else refs.toggle.remove();
  return refs.tune;
}
