/**
 * Lignes d'une liste à cocher. Une sous-liste est ouverte tant que sa ligne n'est pas cochée, et se
 * replie dès qu'elle l'est : à la fin, tout est coché et replié. ▾ l'ouvre ou la replie à la main.
 */
import { confirmAction, translate } from "../../../bridges/common.js";
import { watchDragOrder } from "../../../shared/drag-order.js";
import { getFirstName } from "../first-names.js";
import { render } from "../templates.js";
import {
  checkItem,
  createItems,
  describeProgress,
  hasDetails,
  isDone,
  moveItem,
} from "./checklists.js";

/**
 * `change(edit)` : modifie la liste et redessine ; `edit` reçoit la liste relue.
 * Rend `createRows(list)`, qui retient les lignes déroulées.
 */
export function createRowMaker({ change, getAuthor }) {
  const unfolded = new Set();
  /** Lignes cochées ou non au dernier dessin : la sous-liste ne bouge que si cela change. */
  const wasDone = new Map();
  return (list) => list.it.map((item) => createLine(item, list.it));

  /** `edit` reçoit la ligne, relue elle aussi : la synchro remplace les objets. */
  function changeItem(id, edit) {
    change((list) => {
      const item = list.it.find((one) => one.id === id);
      if (item) edit(item);
    });
  }

  /** `shown` : les lignes affichées ; `move(id, nextId)` change la liste relue. */
  function enableMove({ line, handle }, item, shown, move) {
    line.dataset.item = item.id;
    handle.hidden = shown.length < 2;
    watchDragOrder(line, {
      handle,
      selector: ".checklist-line",
      onMove(from, to) {
        const dialog = line.closest(".overlay");
        const others = shown.filter(({ id }) => id !== item.id);
        move(item.id, others[to]?.id);
        // La ligne vient d'être redessinée : au clavier, on continue avec la même.
        dialog
          .querySelector(`[data-item="${item.id}"] > .checklist-item > .checklist-handle`)
          ?.focus();
      },
    });
  }

  function foldIfDone(item) {
    const isItemDone = isDone(item);
    if (wasDone.get(item.id) === isItemDone) return;
    wasDone.set(item.id, isItemDone);
    if (hasDetails(item) && !isItemDone) unfolded.add(item.id);
    else unfolded.delete(item.id);
  }

  function createLine(item, shown) {
    foldIfDone(item);
    const isUnfolded = unfolded.has(item.id);
    const { content, refs } = createRow(item, (edit) => changeItem(item.id, edit));
    enableMove(refs, item, shown, (id, nextId) => change((list) => moveItem(list.it, id, nextId)));
    refs.count.textContent = hasDetails(item) ? describeProgress(item) : "";
    refs.unfold.ariaExpanded = String(isUnfolded);
    refs.unfold.addEventListener("click", () => {
      if (!unfolded.delete(item.id)) unfolded.add(item.id);
      change(() => {});
    });
    refs.remove.addEventListener("click", () => removeLine(item));
    if (isUnfolded) refs.line.append(createDetails(item));
    return content;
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
    enableMove(refs, detail, parent.it, (id, nextId) =>
      changeItem(parent.id, ({ it: details }) => moveItem(details, id, nextId)),
    );
    refs.remove.addEventListener("click", () =>
      changeItem(parent.id, (item) => {
        item.it = item.it.filter(({ id }) => id !== detail.id);
      }),
    );
    return content;
  }
}
