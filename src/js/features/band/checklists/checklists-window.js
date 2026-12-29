/** Fenêtre « Listes à cocher » : celles du groupe, puis les miennes. */
import { openDialog } from "../../../shared/dom.js";
import { saveData, translate } from "../../../bridges/common.js";
import { createLine, describeEvent } from "../accounts/parts.js";
import { createRecord } from "../accounts/records.js";
import { mountRemovedButton } from "../accounts/removed-dialog.js";
import { getCurrentDay } from "../agenda/events.js";
import { createMessage, render } from "../templates.js";
import { openChecklist } from "./checklist-dialog.js";
import { createItems, describeProgress, GEAR, GEAR_NAME, isComplete } from "./checklists.js";
import { createBandSource, MY_SOURCE } from "./sources.js";

const REMOVED_LISTS = [{ name: "chk", icon: "☑️", getAmount: () => null }];
const NO_BAND_LIST = "Une même liste pour tous : chacun coche, et on voit qui l’a fait.";
const NO_OWN_LIST = "Ta liste à toi : instrument, cordes, tenue… Personne d’autre ne la voit.";

export function openChecklists(band, refresh) {
  const { refs } = render("checklists-window");
  const close = openDialog(refs.dialog, refresh);
  const bandSource = createBandSource(band);
  refs.close.addEventListener("click", close);
  refs.addShared.addEventListener("click", () => add(bandSource));
  refs.addOwn.addEventListener("click", () => add(MY_SOURCE));
  refs.name.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add(bandSource);
  });
  draw();

  function draw() {
    refs.shared.replaceChildren(...createPart(bandSource, NO_BAND_LIST));
    refs.own.replaceChildren(...createPart(MY_SOURCE, NO_OWN_LIST));
    refs.removed.replaceChildren(...mountRemovedButton(band, REMOVED_LISTS, draw));
  }

  /** Les listes d'une source ; sans aucune, la liste toute prête est proposée. */
  function createPart(source, emptyMessage) {
    const lists = source.list().filter(isUseful);
    if (lists.length) return lists.map((list) => createRow(source, list));
    const { content, refs: parts } = render("checklist-example");
    parts.use.addEventListener("click", () =>
      create(source, translate(GEAR_NAME), GEAR.map(translate)),
    );
    return [createMessage(emptyMessage), content];
  }

  function createRow(source, list) {
    const event = findEvent(list);
    return createLine({
      title: `${isComplete(list) ? "✅" : "☑️"} ${list.n}`,
      details: [event && describeEvent(event), describeProgress(list)],
      onOpen: () => openChecklist({ band, source, id: list.id, refresh: draw }),
    });
  }

  function findEvent({ ev: eventId }) {
    return band.ev.find(({ id }) => id === eventId);
  }
  /** La liste d'une date passée ne se voit plus que sur la carte de sa date. */
  function isUseful(list) {
    const event = findEvent(list);
    return !event || event.d >= getCurrentDay();
  }

  function add(source) {
    const name = refs.name.value.trim();
    if (!name) {
      refs.name.focus();
      return;
    }
    refs.name.value = "";
    create(source, name, []);
  }

  function create(source, name, texts) {
    const list = createRecord({ n: name, it: createItems(texts) });
    source.add(list);
    saveData();
    draw();
    openChecklist({ band, source, id: list.id, refresh: draw });
  }
}
