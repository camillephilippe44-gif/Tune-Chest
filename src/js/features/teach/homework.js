/** Onglet « À travailler » : les devoirs de tous mes cours, cours par cours. */
import { formatLongDay, getMyId, goToTab, showScreen } from "../../bridges/common.js";
import { syncSharedDocuments } from "../../bridges/sharing.js";
import { createTask } from "./lesson-card.js";
import { countHomeworkToDo, listLessons } from "./lessons.js";
import { showSheet } from "./overview.js";
import { listShownSheets } from "./side.js";
import { createHeading, createSheetPhoto, getSheetLabel, render } from "./templates.js";

const RECENT_DONE = 10;

export function showHomeworkScreen() {
  syncSharedDocuments();
  const { content, refs } = render("homework-screen");
  const places = new Map();
  for (const { sheet, index } of listShownSheets()) {
    for (const lesson of sheet.les) if (lesson.hw?.length) places.set(lesson, { sheet, index });
  }
  const lessons = listLessons([...places.keys()]);
  const isToDo = (lesson) => countHomeworkToDo([lesson], getMyId()) > 0;
  const toDo = lessons.filter(isToDo);
  const done = lessons.filter((lesson) => !isToDo(lesson)).slice(0, RECENT_DONE);
  const createCard = (lesson) => createHomeworkCard(lesson, places.get(lesson));

  refs.toDo.append(...toDo.map(createCard));
  if (toDo.length) refs.empty.remove();
  if (done.length) refs.done.append(createHeading("Terminé"), ...done.map(createCard));
  showScreen(content);
}

/** Ce qu'il me reste à faire, dans tous mes cours. */
export const countMyHomework = () =>
  listShownSheets().reduce((sum, { sheet }) => sum + countHomeworkToDo(sheet.les, getMyId()), 0);

/** Tout le cours reste ensemble tant qu'il reste quelque chose à cocher. */
function createHomeworkCard(lesson, { sheet, index }) {
  const { content, refs } = render("homework-card");
  refs.photo.replaceWith(createSheetPhoto(sheet));
  refs.sheet.textContent = getSheetLabel(sheet);
  refs.details.textContent = [lesson.ti, formatLongDay(lesson.d)].filter(Boolean).join(" · ");
  refs.open.addEventListener("click", () => showSheet(index));
  const refresh = () => goToTab("crh");
  refs.tasks.append(...lesson.hw.map((task) => createTask(sheet, task, refresh)));
  return content;
}
