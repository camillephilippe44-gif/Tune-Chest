/** Espace Enseignement : élèves et ateliers, cours, questions. */
import { provide } from "../../bridges/registry.js";
import { listLessonChoices } from "./lesson-choices.js";
import { showLessonsScreen, showQuestionsScreen } from "./overview.js";
import { showHomeworkScreen } from "./homework.js";
import { chooseSide, getSide, listMySides } from "./side.js";
import { showStudentsScreen } from "./student-list.js";
import { closeSheet, getSheets, isTeacherOf, isTeachingTab } from "./store.js";

provide({
  // Appelés par js/bridges/screens.js : onglets « crs », « crl », « crh » et « crq ».
  showStudentsScreen,
  showLessonsScreen,
  showHomeworkScreen,
  showQuestionsScreen,
  listLessonChoices,
  // Demandés par js/bridges/teaching.js.
  teachingSides: { get: getSide, list: listMySides, choose: chooseSide },
  // Utilisés par la communauté et le travail à plusieurs (js/features/shared-documents/).
  listTeachingSheets: getSheets,
  isTeacherOf,
  isTeachingTab,
  closeTeachingSheet: closeSheet,
});
