/** Tous mes cours, donnés ou reçus, pour y joindre une vidéo (js/bridges/videos.js). */
import { formatLongDay } from "../../bridges/common.js";
import { listLessons } from "./lessons.js";
import { getSheets, normalizeSheet } from "./store.js";
import { getSheetLabel } from "./templates.js";

/** `[{ value, label }]`, du plus récent au plus ancien. */
export function listLessonChoices() {
  const names = new Map();
  const lessons = getSheets().flatMap((sheet) => {
    for (const lesson of normalizeSheet(sheet).les) names.set(lesson, getSheetLabel(sheet));
    return sheet.les;
  });
  return listLessons(lessons).map((lesson) => {
    const parts = [names.get(lesson), lesson.ti, formatLongDay(lesson.d)];
    return { value: lesson.id, label: parts.filter(Boolean).join(" · ") };
  });
}
