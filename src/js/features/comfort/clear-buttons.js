/** Bouton ✕ qui vide un champ de recherche : tous les champs marqués `data-clearable`. */
import { loadTemplates } from "../../shared/dom.js";
import { getScreenRoot } from "../../bridges/common.js";
import html from "./clear-button.html";

const render = loadTemplates(html);
const NEW_FIELDS = "input[data-clearable]:not(.is-clearable)";

export function addClearButtons() {
  const root = getScreenRoot();
  const addAll = () => root.querySelectorAll(NEW_FIELDS).forEach(addClearButton);
  new MutationObserver(addAll).observe(root, { childList: true, subtree: true });
  addAll();
}

function addClearButton(field) {
  const { clear } = render("clear").refs;
  const showButton = () => {
    clear.hidden = !field.value;
  };
  field.classList.add("is-clearable");
  field.parentElement.classList.add("has-clear-button");
  field.addEventListener("input", showButton);
  clear.addEventListener("click", () => {
    field.value = "";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
  });
  showButton();
  field.after(clear);
}
