/** « Pour moi seul » sur un set : mon capo et mes notes, que les autres membres ne voient pas. */
import { changeMySet, getMySet, LAST_FRET } from "../../../services/my-sets.js";
import { addOptions } from "../../../shared/dom.js";
import { saveData } from "../../../bridges/common.js";

export function mountPersonal(refs, page) {
  const { id } = page.set;
  const { capo, nt: notes } = getMySet(id);
  const frets = Array.from({ length: LAST_FRET }, (_, index) => String(index + 1));
  addOptions(
    refs.capo,
    frets.map((fret) => ({ value: fret, label: `Capo ${fret}` })),
  );
  refs.capo.value = capo || "";
  refs.capo.addEventListener("change", () => {
    changeMySet(id, "capo", Number(refs.capo.value));
    page.redraw();
  });
  refs.ownNotes.value = notes || "";
  refs.ownNotes.addEventListener("input", () => {
    changeMySet(id, "nt", refs.ownNotes.value.trim() ? refs.ownNotes.value : "");
    saveData();
  });
}
