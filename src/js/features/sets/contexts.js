/** Boutons des répertoires d'une suite (Session, Bal…). */
import { createContextButtons } from "../../shared/legacy-sets.js";
import { listContexts } from "../../shared/legacy-tune.js";

/** L'ancien code, qui crée un répertoire, reconnaît les boutons à cet attribut. */
const ATTRIBUTE = "data-cxd";

/** `onChange` reçoit les répertoires choisis, et si l'un d'eux vient d'être ajouté. */
export function fillContexts(container, selected, onChange) {
  container.replaceChildren(createContextButtons(selected, ATTRIBUTE));
  container.onclick = (event) => {
    const button = event.target.closest(`[${ATTRIBUTE}]`);
    if (!button) return;
    const context = listContexts()[Number(button.dataset.cxd)];
    const isAdded = !selected.includes(context);
    onChange(
      isAdded ? [...selected, context] : selected.filter((name) => name !== context),
      isAdded,
    );
  };
}
