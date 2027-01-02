/** Liste « Groupe » : ceux de l'espace Groupe, ceux du céilí, ou un nouveau nom. */
import { addOptions, selectValue } from "../../shared/dom.js";
import { askText } from "../../bridges/common.js";
import { listGroups } from "./model/groups.js";

const NEW_GROUP = "__new";

/**
 * `none` : ce que dit la liste sans groupe choisi. `onChange(nom)` ; un nouveau nom ne s'affiche que
 * dans Céilí.
 */
export function fillGroupChoice(select, { value, none, onChange }) {
  const groups = listGroups();
  if (value && !groups.some(({ name }) => name === value)) {
    groups.push({ name: value, isBand: false });
  }
  addOptions(select, [
    { value: "", label: none },
    ...groups.map(({ name, isBand }) => ({
      value: name,
      label: isBand ? name : `${name} (céilí seulement)`,
    })),
    { value: NEW_GROUP, label: "＋ Autre groupe, seulement pour le céilí…" },
  ]);
  selectValue(select, value);
  select.addEventListener("change", async () => {
    if (select.value !== NEW_GROUP) {
      onChange(select.value);
      return;
    }
    selectValue(select, value);
    const name = (
      await askText("Nom du groupe ou des musiciens (visible seulement dans Céilí)")
    )?.trim();
    if (name) onChange(name);
  });
}
