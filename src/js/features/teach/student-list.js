/** Onglets « Élèves » et « Mes profs » : la liste, ou la fiche ouverte. */
import {
  formatLongDay,
  getMyId,
  goToTab,
  notify,
  scrollToTop,
  showScreen,
} from "../../bridges/common.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { getMyPseudo, syncSharedDocuments } from "../../bridges/sharing.js";
import { countHomeworkToDo, getLastLessonDay, getLastMessage } from "./lessons.js";
import { addSheet, closeSheet, getSheets, isTeacherOf, openSheet, view } from "./store.js";
import { isLearning, isOnShownSide, listShownSheets } from "./side.js";
import { createStudentSheet } from "./student-sheet.js";
import { createEmptyMessage, render } from "./templates.js";

const TEACHER_COLOR = "#6b7cff";
const STUDENT_COLOR = "#2e9e5b";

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
  if (!students.length) refs.students.append(createEmptyMessage("Aucun élève pour l’instant."));
  fillOrRemove(
    refs.workshops,
    taught.filter(({ sheet }) => sheet.grp),
  );
  // Les explications ne servent qu'au début.
  if (taught.length) for (const text of [refs.intro, refs.workshopNote]) text.remove();
  wireCreation(refs);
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

function fillOrRemove(section, entries) {
  if (entries.length) section.append(...entries.map(createCard));
  else section.remove();
}

function wireCreation({ name, addStudent, addWorkshop }) {
  const create = (isWorkshop, reminder) => {
    const newName = name.value.trim();
    if (!newName) {
      notify(reminder);
      name.focus();
      return;
    }
    addSheet(newName, isWorkshop);
    showStudentsScreen();
  };
  addStudent.addEventListener("click", () => create(false, "Écris le nom de l’élève."));
  addWorkshop.addEventListener("click", () =>
    create(true, "Écris le nom de l’atelier (ex. Atelier débutants du mardi)."),
  );
  name.addEventListener("keydown", (event) => {
    if (event.key === "Enter") addStudent.click();
  });
}

function createCard({ sheet, index }) {
  const { content, refs } = render("student-card");
  const homework = countHomeworkToDo(sheet.les, getMyId());
  const messages = countWaitingMessages(sheet);
  refs.title.textContent = getTitle(sheet);
  refs.details.textContent = describeSheet(sheet);
  setTextOrRemove(refs.homework, homework && `📝 ${homework} devoir(s)`);
  setTextOrRemove(refs.messages, messages && `❓ ${messages} message(s)`);
  if (!homework && !messages) refs.badges.remove();
  setCssVariables(refs.card, { "--rc": isTeacherOf(sheet) ? TEACHER_COLOR : STUDENT_COLOR });
  refs.card.addEventListener("click", () => {
    openSheet(index);
    showStudentsScreen();
    scrollToTop();
  });
  return content;
}

function getTitle(sheet) {
  if (isTeacherOf(sheet)) return `${sheet.grp ? "👥" : "🎓"} ${sheet.name}`;
  const teacher = sheet.prof || "?";
  return sheet.grp ? `🎻 ${sheet.name} · ${teacher}` : `🎻 Cours avec ${teacher}`;
}

function describeSheet(sheet) {
  const lastDay = getLastLessonDay(sheet.les);
  const details = [
    isTeacherOf(sheet) && sheet.inst,
    sheet.lvl,
    lastDay ? `dernier cours : ${formatLongDay(lastDay)}` : "aucun cours",
    sheet.sh && "👥",
  ];
  return details.filter(Boolean).join(" · ");
}

/** Questions dont le dernier message n'est pas de la personne. */
function countWaitingMessages(sheet) {
  return sheet.qa.filter((question) => getLastMessage(question).by !== getMyPseudo()).length;
}
