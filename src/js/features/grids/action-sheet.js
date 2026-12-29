/** Menu en bas de l'écran. */
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { render } from "./templates.js";

let closeCurrent = null;

/** `actions` : `[{ label, detail, isDanger, action }]` ; `link` au lieu de `action` : une adresse. */
export function openActionSheet(title, actions) {
  closeCurrent?.();
  const { dialog, ...refs } = render("action-sheet").refs;
  refs.title.textContent = title;
  refs.actions.append(...actions.map((action) => createAction(action, () => close())));
  refs.cancel.addEventListener("click", () => close());

  // En premier : Échap ne doit pas fermer aussi la fenêtre du dessous.
  const readKey = (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    close();
  };
  document.addEventListener("keydown", readKey, true);
  const close = openDialog(dialog, () => {
    document.removeEventListener("keydown", readKey, true);
    closeCurrent = null;
  });
  closeCurrent = close;
}

function createAction({ label, detail, isDanger, action, link }, close) {
  const { button, ...refs } = render(link ? "link-action" : "action").refs;
  if (link) button.href = link;
  button.classList.toggle("is-dangerous", Boolean(isDanger));
  refs.label.textContent = label;
  setTextOrRemove(refs.detail, detail);
  button.addEventListener("click", () => {
    close();
    action?.();
  });
  return button;
}
