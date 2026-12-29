/** Fenêtre d'une liste à cocher, du groupe ou à moi seul. */
import { openDialog } from "../../../shared/dom.js";
import { askText, confirmAction, saveData, translate } from "../../../bridges/common.js";
import { fillEventChoice } from "../accounts/parts.js";
import { render } from "../templates.js";
import { createRowMaker } from "./checklist-rows.js";
import {
  copyItems,
  countDone,
  createItems,
  describeProgress,
  duplicate,
  hasDetails,
  isComplete,
  listSuggestions,
  uncheckAll,
} from "./checklists.js";
import { createBandSource, MY_SOURCE } from "./sources.js";

/** `source` : sources.js ; `id` : la liste, relue à chaque geste. */
export function openChecklist({ band, source, id, refresh }) {
  const { refs } = render("checklist-dialog");
  const close = openDialog(refs.dialog, refresh);
  const createRows = createRowMaker({ change, getAuthor: source.getAuthor });
  const { it: items } = source.find(id);
  refs.close.addEventListener("click", close);
  refs.rename.addEventListener("click", rename);
  refs.add.addEventListener("click", add);
  refs.text.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  refs.uncheck.addEventListener("click", () => change(uncheckAll));
  refs.suggestionsPart.open = !items.length;
  showName();
  if (source.isShared && band.ev.length) fillEventChoice(refs.event, band);
  else refs.event.remove();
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

  function showName() {
    const { n: name } = source.find(id);
    refs.name.textContent = name;
    refs.copyName.value = `${name} (${translate("copie")})`;
  }

  async function rename() {
    const name = (await askText("Nom de la liste :", source.find(id)?.n))?.trim();
    if (!name) return;
    change((list) => {
      list.n = name;
      showName();
    });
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
    const list = source.find(id);
    const copied = duplicate(list, refs.copyName.value.trim() || list.n, refs.event.value);
    source.add(copied);
    saveData();
    close();
    openChecklist({ band, source, id: copied.id, refresh });
  }

  function draw() {
    const list = source.find(id);
    refs.progress.textContent = describeProgress(list);
    refs.complete.hidden = !isComplete(list);
    refs.uncheck.disabled = !countDone(list) && !list.it.some((item) => countDone(item));
    refs.items.replaceChildren(...createRows(list));
    const suggestions = listSuggestions(list, [
      ...createBandSource(band).list(),
      ...MY_SOURCE.list(),
    ]);
    refs.suggestionsPart.hidden = !suggestions.length;
    refs.suggestions.replaceChildren(...suggestions.map(createSuggestion));
  }

  /** « ＋ Sono (7) » : ajoute la ligne avec sa sous-liste. */
  function createSuggestion(item) {
    const { content, refs: chip } = render("checklist-suggestion");
    const count = hasDetails(item) ? ` (${item.it.length})` : "";
    chip.use.textContent = `＋ ${item.tx}${count}`;
    chip.use.addEventListener("click", () => change((list) => list.it.push(...copyItems([item]))));
    return content;
  }
}
