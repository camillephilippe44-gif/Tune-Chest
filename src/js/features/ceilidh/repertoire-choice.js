/** En haut du répertoire Céilí : le mien, celui d'un groupe, ou un nouveau. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { askText, saveData } from "../../bridges/common.js";
import { createRepertoire, findRepertoire, listRepertoires } from "./model/group-repertoires.js";
import { getShownRepertoire, showRepertoire } from "./state.js";

const NEW_ONE = "__new";

/** Répertoire de groupe montré ; rien pour le mien, ou si ce groupe n'existe plus. */
export const findShownRepertoire = () => findRepertoire(getShownRepertoire());

export function fillRepertoireChoice(select, redraw) {
  const shownKey = findShownRepertoire()?.key || "";
  addOptions(select, [
    { value: "", label: "Mon répertoire" },
    ...listRepertoires().map(({ key, name }) => ({ value: key, label: `👥 ${name}` })),
    { value: NEW_ONE, label: "＋ Autre groupe, seulement pour le céilí…" },
  ]);
  selectValue(select, shownKey);
  select.addEventListener("change", async () => {
    if (select.value !== NEW_ONE) {
      showRepertoire(select.value);
      redraw();
      return;
    }
    selectValue(select, shownKey);
    const question = "Nom du groupe ou des musiciens (visible seulement dans Céilí)";
    const name = (await askText(question))?.trim();
    if (!name) return;
    showRepertoire(createRepertoire(name));
    saveData();
    redraw();
  });
}
