/** Lignes d'une liste à cocher ; ▾ déroule la sous-liste d'une ligne. */
import { confirmAction, translate } from "../../../bridges/common.js";
import { getFirstName } from "../first-names.js";
import { render } from "../templates.js";
import { checkItem, createItems, describeProgress, hasDetails, isDone } from "./checklists.js";

/**
 * `change(edit)` : modifie la liste et redessine ; `edit` reçoit la liste relue.
 * Rend `createRows(list)`, qui retient les lignes déroulées.
 */
export function createRowMaker({ change, getAuthor }) {
  const unfolded = new Set();
  return (list) => list.it.flatMap(createLine);

  /** `edit` reçoit la ligne, relue elle aussi : la synchro remplace les objets. */
  function changeItem(id, edit) {
    change((list) => {
      const item = list.it.find((one) => one.id === id);
      if (item) edit(item);
    });
  }

  function createLine(item) {
    const isUnfolded = unfolded.has(item.id);
    const { content, refs } = createRow(item, (edit) => changeItem(item.id, edit));
    refs.count.textContent = hasDetails(item) ? describeProgress(item) : "";
    refs.unfold.ariaExpanded = String(isUnfolded);
    refs.unfold.addEventListener("click", () => {
      if (!unfolded.delete(item.id)) unfolded.add(item.id);
      change(() => {});
    });
    refs.remove.addEventListener("click", () => removeLine(item));
    return isUnfolded ? [content, createDetails(item)] : [content];
  }

  async function removeLine(item) {
    const question = "Retirer cette ligne et sa sous-liste ?";
    if (hasDetails(item) && !(await confirmAction(question))) return;
    change((list) => {
      list.it = list.it.filter(({ id }) => id !== item.id);
    });
  }

  function createRow(item, edit) {
    const template = render("checklist-item");
    const { refs } = template;
    refs.row.classList.toggle("is-done", isDone(item));
    refs.text.textContent = item.tx;
    refs.isDone.checked = isDone(item);
    refs.by.textContent = getFirstName(item.okb);
    refs.isDone.addEventListener("change", () =>
      edit((current) => checkItem(current, refs.isDone.checked, getAuthor())),
    );
    return template;
  }

  function createDetails(parent) {
    const { content, refs } = render("checklist-details");
    refs.details.dataset.parent = parent.id;
    refs.items.append(...(parent.it || []).map((item) => createDetail(parent, item)));
    refs.text.placeholder = `${translate("Ajouter")} : ${parent.tx}`;
    refs.text.ariaLabel = translate("Ajouter dans la sous-liste");
    refs.add.addEventListener("click", add);
    refs.text.addEventListener("keydown", (event) => {
      if (event.key === "Enter") add();
    });
    return content;

    function add() {
      const text = refs.text.value.trim();
      const dialog = refs.details.closest(".overlay");
      if (text) changeItem(parent.id, (item) => (item.it ??= []).push(...createItems([text])));
      dialog.querySelector(`[data-parent="${parent.id}"] input[data-ref="text"]`)?.focus();
    }
  }

  function createDetail(parent, detail) {
    const { content, refs } = createRow(detail, (edit) =>
      changeItem(parent.id, ({ it: details }) => {
        const current = details.find(({ id }) => id === detail.id);
        if (current) edit(current);
      }),
    );
    refs.unfold.remove();
    refs.remove.addEventListener("click", () =>
      changeItem(parent.id, (item) => {
        item.it = item.it.filter(({ id }) => id !== detail.id);
      }),
    );
    return content;
  }
}
