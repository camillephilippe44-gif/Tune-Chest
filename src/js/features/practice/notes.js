/** Notes du groupe, à lire ; mes notes et mes capos, à changer sur place. */
import { changeMyCapo, changeMySet, getMySet } from "../../services/my-sets.js";
import { createCapoChoices } from "../../shared/capo/capo-choice.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { saveData } from "../../bridges/common.js";
import { render } from "./templates.js";

export function createNotes({ set, setId, song }, { key, redraw }) {
  const { content, refs } = render("practice-notes");
  setTextOrRemove(refs.shared, song ? song.notes : set.note);
  if (set?.canUseCapo) refs.capos.append(...createCapos(setId, set.parts, redraw));
  refs.own.value = getMySet(key).nt || "";
  refs.own.addEventListener("input", () => {
    changeMySet(key, "nt", refs.own.value.trim() ? refs.own.value : "");
    saveData();
  });
  return content;
}

function createCapos(setId, parts, redraw) {
  const ids = parts.map(({ id }) => id);
  return createCapoChoices(parts, (id, fret) => {
    changeMyCapo(setId, ids, id, fret);
    saveData();
    redraw();
  });
}
