/** Onglets « Élèves » et « Mes profs » : la liste, ou la fiche ouverte. */
import { formatLongDay, getMyId, goToTab, scrollToTop, showScreen } from "../../bridges/common.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { getMyPseudo, syncSharedDocuments } from "../../bridges/sharing.js";
import { countHomeworkToDo, getLastLessonDay, getLastMessage } from "./lessons.js";
import { closeSheet, getSheets, isTeacherOf, openSheet, view } from "./store.js";
import { openNewSheet } from "./new-sheet.js";
import { isLearning, isOnShownSide, listShownSheets } from "./side.js";
import { createStudentSheet } from "./student-sheet.js";
import { createSheetPhoto, render } from "./templates.js";

export function showStudentsScreen() {
  syncSharedDocuments();
  const sheet = getSheets()[view.sheetIndex];
  if (sheet && isOnShownSide(sheet)) {
    showScreen(createStudentSheet(sheet, showStudentsScreen));
    return;
  }
  closeSheet();
  showScreen(isLearning() ? createTeacherList() : createStudentList());
}

function createStudentList() {
  const taught = listShownSheets();
  const students = taught.filter(({ sheet }) => !sheet.grp);
  const { content, refs } = render("students-screen");
  refs.students.append(...students.map(createCard));
  const workshops = taught.filter(({ sheet }) => sheet.grp);
  if (workshops.length) refs.workshopList.append(...workshops.map(createCard));
  else refs.workshops.remove();
  // Les explications ne servent qu'au début.
  if (taught.length) refs.intro.remove();
  refs.add.addEventListener("click", () => openNewSheet(showStudentsScreen));
  return content;
}

/** Côté élève : un professeur ou un atelier par carte. */
function createTeacherList() {
  const attended = listShownSheets();
  const { content, refs } = render("teachers-screen");
  refs.teachers.append(...attended.map(createCard));
  if (attended.length) refs.empty.remove();
  else refs.messages.addEventListener("click", () => goToTab("inb"));
  return content;
}

function createCard({ sheet, index }) {
  const { content, refs } = render("student-card");
  const homework = countHomeworkToDo(sheet.les, getMyId());
  const messages = countWaitingMessages(sheet);
  refs.title.textContent = getTitle(sheet) + (sheet.sh ? " 👥" : "");
  refs.details.textContent = describeSheet(sheet);
  setTextOrRemove(refs.homework, homework && `📝 ${homework} devoir(s)`);
  setTextOrRemove(refs.messages, messages && `❓ ${messages} message(s)`);
  if (!homework && !messages) refs.badges.remove();
  refs.photo.replaceWith(createSheetPhoto(sheet));
  refs.card.addEventListener("click", () => {
    openSheet(index);
    showStudentsScreen();
    scrollToTop();
  });
  return content;
}

function getTitle(sheet) {
  if (isTeacherOf(sheet)) return sheet.name;
  const teacher = sheet.prof || "?";
  return sheet.grp ? `${sheet.name} · ${teacher}` : teacher;
}

function describeSheet(sheet) {
  const lastDay = getLastLessonDay(sheet.les);
  const details = [
    isTeacherOf(sheet) && sheet.inst,
    sheet.lvl,
    lastDay ? `dernier cours : ${formatLongDay(lastDay)}` : "aucun cours",
  ];
  return details.filter(Boolean).join(" · ");
}

/** Questions dont le dernier message n'est pas de la personne. */
function countWaitingMessages(sheet) {
  return sheet.qa.filter((question) => getLastMessage(question).by !== getMyPseudo()).length;
}
