/** Espace Enseignement : élèves et ateliers, cours, questions. */
import { provide } from "../../bridges/registry.js";
import { listLessonChoices } from "./lesson-choices.js";
import { showLessonsScreen, showQuestionsScreen } from "./overview.js";
import { showStudentsScreen } from "./student-list.js";
import { closeSheet, getSheets, isTeacherOf, isTeachingTab } from "./store.js";

provide({
  // Appelés par js/bridges/screens.js : onglets « crs », « crl » et « crq ».
  showStudentsScreen,
  showLessonsScreen,
  showQuestionsScreen,
  listLessonChoices,
  // Utilisés par la communauté et le travail à plusieurs (js/features/shared-documents/).
  listTeachingSheets: getSheets,
  isTeacherOf,
  isTeachingTab,
  closeTeachingSheet: closeSheet,
});
