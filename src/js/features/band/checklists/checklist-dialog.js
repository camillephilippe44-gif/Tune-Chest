/** Fenêtre d'une liste à cocher. */
import { getFirstName } from "../first-names.js";
import { openDialog } from "../../../shared/dom.js";
import { confirmAction, toastWarning, saveData } from "../../../bridges/common.js";
import { createId, getMyPseudo } from "../../../bridges/sharing.js";
import { fillEventChoice } from "../accounts/parts.js";
import { removeRecord } from "../accounts/records.js";
import { render } from "../templates.js";
import { copyForEvent, uncheckAll } from "./checklists.js";

export function openChecklist(band, list, refresh) {
  const { refs } = render("checklist-dialog");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  refs.name.textContent = list.n;
  refs.add.addEventListener("click", add);
  refs.text.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  refs.uncheck.addEventListener("click", () => {
    uncheckAll(list);
    change();
  });
  fillEventChoice(refs.event, band);
  if (list.ev || !band.ev.length) refs.copyPart.remove();
  refs.copy.addEventListener("click", copy);
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer cette liste ? Chaque membre pourra la remettre."))) return;
    removeRecord(list);
    saveData();
    close();
  });
  draw();

  function change() {
    saveData();
    draw();
  }

  function add() {
    const text = refs.text.value.trim();
    if (text) list.it.push({ id: createId(), tx: text });
    refs.text.value = "";
    refs.text.focus();
    if (text) change();
  }

  function copy() {
    if (!refs.event.value) {
      toastWarning("Choisis la date.");
      return;
    }
    const copied = copyForEvent(list, refs.event.value);
    band.chk.push(copied);
    saveData();
    close();
    openChecklist(band, copied, refresh);
  }

  function draw() {
    refs.items.replaceChildren(...list.it.map(createItem));
  }

  function createItem(item) {
    const { content, refs: row } = render("checklist-item");
    row.row.classList.toggle("is-done", Boolean(item.ok));
    row.text.textContent = item.tx;
    row.isDone.checked = Boolean(item.ok);
    row.by.textContent = getFirstName(item.okb);
    row.isDone.addEventListener("change", () => {
      delete item.okb;
      if (row.isDone.checked) {
        item.ok = 1;
        if (getMyPseudo()) item.okb = getMyPseudo();
      } else delete item.ok;
      change();
    });
    row.remove.addEventListener("click", () => {
      list.it = list.it.filter(({ id }) => id !== item.id);
      change();
    });
    return content;
  }
}
