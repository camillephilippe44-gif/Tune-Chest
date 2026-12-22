/** Espace Enseignement : élèves et ateliers, cours, questions. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showLessonsScreen, showQuestionsScreen } from "./overview.js";
import { showStudentsScreen } from "./student-list.js";
import { closeSheet, getSheets, isCourseInvitation, isTeacherOf, isTeachingTab } from "./store.js";

exposeToLegacy({
  // Appelés par show() (js/legacy/07-catalogue.js) : onglets « crs », « crl » et « crq ».
  vCrs: showStudentsScreen,
  vCrl: showLessonsScreen,
  vCrq: showQuestionsScreen,
  // Utilisés par la communauté et le travail à plusieurs (js/legacy/12-comptes-communaute.js).
  CRS: getSheets,
  crMine: isTeacherOf,
  crInv: isCourseInvitation,
  isCrT: isTeachingTab,
  crClose: closeSheet,
});
