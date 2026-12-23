/** Espace Enseignement : élèves et ateliers, cours, questions. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showLessonsScreen, showQuestionsScreen } from "./overview.js";
import { showStudentsScreen } from "./student-list.js";
import { closeSheet, getSheets, isTeacherOf, isTeachingTab } from "./store.js";

exposeToLegacy({
  // Appelés par js/shared/legacy-screens.js : onglets « crs », « crl » et « crq ».
  vCrs: showStudentsScreen,
  vCrl: showLessonsScreen,
  vCrq: showQuestionsScreen,
  // Utilisés par la communauté et le travail à plusieurs (js/features/shared-documents/).
  CRS: getSheets,
  crMine: isTeacherOf,
  isCrT: isTeachingTab,
  crClose: closeSheet,
});
