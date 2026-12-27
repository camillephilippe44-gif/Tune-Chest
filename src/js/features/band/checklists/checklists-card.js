/** Listes à cocher, en bas de l'onglet Tâches. */
import { createLine, describeEvent } from "../accounts/parts.js";
import { createRecord, listActive } from "../accounts/records.js";
import { mountRemovedButton } from "../accounts/removed-dialog.js";
import { saveData } from "../../../bridges/common.js";
import { getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { openChecklist } from "./checklist-dialog.js";
import { describeProgress } from "./checklists.js";

const LISTS = [{ name: "chk", icon: "📋", getAmount: () => null }];

export function createChecklistsCard(band, refresh) {
  const { content, refs } = render("checklists");
  const findEvent = (list) => band.ev.find(({ id }) => id === list.ev);
  // Les listes des dates passées ne s'affichent plus que sur la carte de leur date.
  const lists = listActive(band.chk).filter((list) => {
    const event = findEvent(list);
    return !event || event.d >= getCurrentDay();
  });
  refs.lists.append(
    ...lists.map((list) => {
      const event = findEvent(list);
      return createLine({
        title: `📋 ${list.n}`,
        details: [event && describeEvent(event), describeProgress(list)],
        onOpen: () => openChecklist(band, list, refresh),
      });
    }),
  );
  refs.removed.append(...mountRemovedButton(band, LISTS, refresh));
  refs.add.addEventListener("click", add);
  refs.name.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  return content;

  function add() {
    const name = refs.name.value.trim();
    if (!name) {
      refs.name.focus();
      return;
    }
    const list = createRecord({ n: name, it: [] });
    band.chk.push(list);
    saveData();
    refresh();
    openChecklist(band, list, refresh);
  }
}
