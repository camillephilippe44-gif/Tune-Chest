/** Entre deux titres : une pastille « ＋ Présentation », qui montre ensuite ce qu'on a choisi. */
import { getMusicianFirstName } from "../../../bridges/band-names.js";
import { createTransition, hasTransition } from "../../../shared/transition/transition.js";
import { NOTE } from "../items.js";
import { render } from "../templates.js";
import { openTransitionDialog } from "./dialog.js";

/** `line` : l'élément décrit, celui qui suit ; ses réglages le suivent quand on le déplace. */
export function createTransitionBar({ setlist, item, index, line, getColor, refresh }) {
  const { content, refs } = render("transition-bar");
  const canChain = (index > 0 && item.k !== NOTE) || line.isChained;
  if (hasTransition(line)) {
    refs.open.replaceChildren(createTransition(line, getColor, getMusicianFirstName));
    refs.open.classList.add("is-chosen");
    refs.open.title = "Changer la présentation";
  }
  refs.open.addEventListener("click", () =>
    openTransitionDialog({ setlist, item, line, canChain, onClose: refresh }),
  );
  return content;
}
