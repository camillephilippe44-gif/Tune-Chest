/** Fenêtre d'une liste à cocher, du groupe ou à moi seul. */
import { getFirstName } from "../first-names.js";
import { openDialog } from "../../../shared/dom.js";
import { confirmAction, toastWarning, saveData } from "../../../bridges/common.js";
import { fillEventChoice } from "../accounts/parts.js";
import { render } from "../templates.js";
import {
  checkItem,
  copyForEvent,
  countDone,
  createItems,
  describeProgress,
  isComplete,
  uncheckAll,
} from "./checklists.js";

/** `source` : sources.js ; `id` : la liste, relue à chaque geste. */
export function openChecklist({ band, source, id, refresh }) {
  const { refs } = render("checklist-dialog");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  refs.name.textContent = source.find(id).n;
  refs.add.addEventListener("click", add);
  refs.text.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  refs.uncheck.addEventListener("click", () => change(uncheckAll));
  fillEventChoice(refs.event, band);
  if (!source.isShared || source.find(id).ev || !band.ev.length) refs.copyPart.remove();
  refs.copy.addEventListener("click", copy);
  refs.remove.addEventListener("click", remove);
  draw();

  /** `edit` reçoit la liste ; rien si un autre membre l'a retirée entre-temps. */
  function change(edit) {
    const list = source.find(id);
    if (!list) {
      close();
      return;
    }
    edit(list);
    saveData();
    draw();
  }

  function add() {
    const text = refs.text.value.trim();
    refs.text.value = "";
    refs.text.focus();
    if (text) change((list) => list.it.push(...createItems([text])));
  }

  async function remove() {
    if (!(await confirmAction(source.removalQuestion))) return;
    source.remove(source.find(id));
    saveData();
    close();
  }

  function copy() {
    if (!refs.event.value) {
      toastWarning("Choisis la date.");
      return;
    }
    const copied = copyForEvent(source.find(id), refs.event.value);
    source.add(copied);
    saveData();
    close();
    openChecklist({ band, source, id: copied.id, refresh });
  }

  function draw() {
    const list = source.find(id);
    refs.progress.textContent = describeProgress(list);
    refs.complete.hidden = !isComplete(list);
    refs.uncheck.disabled = !countDone(list);
    refs.items.replaceChildren(...list.it.map(createItem));
  }

  function createItem({ id: itemId, tx: text, ok: isDone, okb: author }) {
    const { content, refs: row } = render("checklist-item");
    row.row.classList.toggle("is-done", Boolean(isDone));
    row.text.textContent = text;
    row.isDone.checked = Boolean(isDone);
    row.by.textContent = getFirstName(author);
    row.isDone.addEventListener("change", () =>
      change((list) => {
        const item = list.it.find((one) => one.id === itemId);
        if (item) checkItem(item, row.isDone.checked, source.getAuthor());
      }),
    );
    row.remove.addEventListener("click", () =>
      change((list) => {
        list.it = list.it.filter((one) => one.id !== itemId);
      }),
    );
    return content;
  }
}
