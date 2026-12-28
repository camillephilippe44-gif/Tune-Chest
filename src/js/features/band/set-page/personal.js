/** « Pour moi seul » sur un set : mes capos et mes notes, que les autres membres ne voient pas. */
import { changeMyCapo, changeMySet, getMySet } from "../../../services/my-sets.js";
import { createCapoChoices } from "../../../shared/capo/capo-choice.js";
import { saveData } from "../../../bridges/common.js";
import { listSetParts } from "../repertoire/sets.js";

export function mountPersonal(refs, page) {
  const { id } = page.set;
  const { nt: notes } = getMySet(id);
  const tunes = listSetParts(page.band, page.set);
  const tuneIds = tunes.map((tune) => tune.id);
  const chooseCapo = (tuneId, fret) => {
    changeMyCapo(id, tuneIds, tuneId, fret);
    page.redraw();
  };
  refs.capos.append(...createCapoChoices(tunes, chooseCapo));
  refs.ownNotes.value = notes || "";
  refs.ownNotes.addEventListener("input", () => {
    changeMySet(id, "nt", refs.ownNotes.value.trim() ? refs.ownNotes.value : "");
    saveData();
  });
}
