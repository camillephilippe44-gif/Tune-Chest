/** Entre deux titres : enchaîner d'un toucher, et choisir qui présente. */
import {
  createChainLabel,
  createPresenters,
  hasTransition,
} from "../../../shared/transition/transition.js";
import { saveData } from "../../../bridges/common.js";
import { NOTE } from "../items.js";
import { render } from "../templates.js";
import { openTransitionDialog } from "./dialog.js";

/** `line` : l'élément décrit, celui qui suit ; ses réglages le suivent quand on le déplace. */
export function createTransitionBar({ setlist, item, index, line, getColor, refresh }) {
  const { content, refs } = render("transition-bar");
  const canChain = (index > 0 && item.k !== NOTE) || line.isChained;
  if (canChain) mountChain(refs.chain, item, refresh);
  else refs.chain.remove();

  const presenters = createPresenters(line, getColor);
  if (!line.isChained || !presenters.length) refs.plus.remove();
  refs.presenter.classList.toggle("is-empty", !presenters.length);
  refs.presenter.append(...(presenters.length ? presenters : ["＋ Qui présente"]));
  if (hasTransition(line)) refs.presenter.title = "Changer la présentation";
  refs.presenter.addEventListener("click", () =>
    openTransitionDialog({ setlist, item, line, canChain, onClose: refresh }),
  );
  return content;
}

function mountChain(button, item, refresh) {
  const isChained = Boolean(item.en);
  button.append(createChainLabel(isChained ? "Enchaîner" : ""));
  button.ariaPressed = String(isChained);
  button.addEventListener("click", () => {
    if (isChained) delete item.en;
    else item.en = 1;
    saveData();
    refresh();
  });
}
