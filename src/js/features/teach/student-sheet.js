/** Fiche d'un élève ou d'un atelier : infos, partage, cours, questions. */
import { describeError, notify } from "../../bridges/common.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { fetchMyPseudo, openMembers, startSharing } from "../../bridges/sharing.js";
import { createLessonCard } from "./lesson-card.js";
import { openLessonEditor } from "./lesson-editor.js";
import { listLessons, listPaths } from "./lessons.js";
import { mountQuestions } from "./questions.js";
import { closeSheet, isTeacherOf, normalizeSheet, view } from "./store.js";
import { openStudentDialog } from "./student-dialog.js";
import { createEmptyMessage, createSheetPhoto, render } from "./templates.js";

const AVATAR_SIZE = 56;

/** `refresh` redessine l'écran après un changement. */
export function createStudentSheet(sheet, refresh) {
  normalizeSheet(sheet);
  const isTeacher = isTeacherOf(sheet);
  const { content, refs } = render("sheet");

  refs.back.textContent = isTeacher ? "‹ Mes élèves" : "‹ Mes profs";
  refs.back.addEventListener("click", () => {
    closeSheet();
    refresh();
  });
  refs.photo.replaceWith(createSheetPhoto(sheet, AVATAR_SIZE));
  refs.name.textContent = isTeacher ? sheet.name : `Cours avec ${sheet.prof || "?"}`;
  refs.details.textContent = [sheet.inst, sheet.lvl].filter(Boolean).join(" · ");
  setTextOrRemove(refs.memo, sheet.memo);
  mountSharing(refs.sharing, sheet, refresh);

  if (isTeacher) {
    refs.edit.addEventListener("click", () => openStudentDialog(sheet, refresh));
    refs.newLesson.addEventListener("click", () => openLessonEditor(sheet, null, refresh));
  } else {
    refs.edit.remove();
    refs.newLesson.parentElement.remove();
  }

  const paths = listPaths(sheet.les).sort();
  if (!paths.includes(view.path)) view.path = "";
  if (paths.length) refs.paths.append(...["", ...paths].map((path) => createPath(path, refresh)));
  else refs.paths.remove();

  const lessons = listLessons(sheet.les, view.path);
  refs.lessons.append(...lessons.map((lesson) => createLessonCard(sheet, lesson, refresh)));
  if (!lessons.length) refs.lessons.append(createEmptyMessage("Aucun cours pour l’instant."));
  mountQuestions(refs, sheet, refresh);
  return content;
}

function createPath(path, refresh) {
  const { content, refs } = render("path");
  refs.button.textContent = path ? `🧭 ${path}` : "Tous les cours";
  refs.button.classList.toggle("sf", view.path === path);
  refs.button.addEventListener("click", () => {
    view.path = path;
    refresh();
  });
  return content;
}

function mountSharing(container, sheet, refresh) {
  if (sheet.sh) {
    const { content, refs } = render("members");
    refs.button.textContent = getMembersLabel(sheet);
    refs.button.addEventListener("click", () => openMembers(sheet, refresh));
    container.append(content);
  } else if (isTeacherOf(sheet)) {
    const { content, refs } = render(sheet.grp ? "invite-workshop" : "invite-student");
    refs.invite.addEventListener("click", () => share(sheet, refresh));
    container.append(content);
  }
}

function getMembersLabel(sheet) {
  if (!isTeacherOf(sheet)) return "👥 Membres";
  return sheet.grp ? "👥 Élèves de l’atelier" : "👥 Élève invité · membres";
}

async function share(sheet, refresh) {
  try {
    sheet.prof = await fetchMyPseudo();
    if (!(await startSharing(sheet))) return;
    refresh();
    openMembers(sheet, refresh);
  } catch (error) {
    notify(describeError(error));
  }
}
