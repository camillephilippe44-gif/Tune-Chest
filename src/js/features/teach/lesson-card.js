/** Carte d'un cours sur la fiche : texte, morceaux, liens, devoirs. */
import { app } from "../../bridges/registry.js";
import { formatLongDay, getTunes, normalizeTitle, notify } from "../../bridges/common.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { openFullScore } from "../../bridges/sharing.js";
import { createLessonVideos } from "../../bridges/videos.js";
import { openLessonEditor } from "./lesson-editor.js";
import { getToday } from "./lessons.js";
import { findLessonTune, isTeacherOf, saveSheet } from "./store.js";
import { render } from "./templates.js";

export function createLessonCard(sheet, lesson, refresh) {
  const { content, refs } = render("lesson-card");
  const isUpcoming = lesson.d >= getToday();
  setCssVariables(refs.card, { "--rc": isUpcoming ? "var(--play)" : "var(--bd)" });
  refs.title.textContent = lesson.ti || "Cours";
  refs.title.classList.toggle("notr", Boolean(lesson.ti));
  setTextOrRemove(refs.path, lesson.pc && `🧭 ${lesson.pc}`);
  refs.date.textContent = describeDate(lesson, isUpcoming);
  setTextOrRemove(refs.text, lesson.tx);
  if (isTeacherOf(sheet)) {
    refs.edit.addEventListener("click", () => openLessonEditor(sheet, lesson, refresh));
  } else {
    refs.edit.remove();
  }

  const tunes = (lesson.tun || []).map((id) => findLessonTune(sheet, id)).filter(Boolean);
  fillOrRemove(
    refs.tunes,
    refs.tunes,
    tunes.map((tune) => createTune(sheet, tune)),
  );
  fillOrRemove(refs.links, refs.links, (lesson.lk || []).map(createLink));
  refs.videos.replaceWith(createLessonVideos(lesson.id));
  const tasks = (lesson.hw || []).map((task) => createTask(sheet, task, refresh));
  fillOrRemove(refs.homework, refs.tasks, tasks);
  return content;
}

/** Remplit `container`, ou retire toute la partie `section` s'il n'y a rien à montrer. */
function fillOrRemove(section, container, elements) {
  if (elements.length) container.append(...elements);
  else section.remove();
}

function describeDate({ d: day, h: time }, isUpcoming) {
  const parts = [`📅 ${formatLongDay(day)}`, time, isUpcoming && "à venir"];
  return parts.filter(Boolean).join(" · ");
}

function createTune(sheet, tune) {
  const { content, refs } = render("lesson-tune");
  refs.open.textContent = `🎼 ${tune.title}`;
  refs.open.addEventListener("click", () => {
    if (tune.abc) openFullScore(tune.id);
    else notify("Pas de partition pour ce morceau.");
  });
  if (isTeacherOf(sheet) || ownsTune(tune)) refs.add.remove();
  else refs.add.addEventListener("click", () => addToMyTunes(tune));
  return content;
}

function ownsTune(tune) {
  const title = normalizeTitle(tune.title);
  return getTunes().some((mine) => normalizeTitle(mine.title) === title);
}

function addToMyTunes(tune) {
  app.importCatalogue({ app: "tune-chest", v: 2, tunes: [{ ...tune }], sets: [] });
}

function createLink({ u: address, l: label }) {
  const { content, refs } = render("lesson-link");
  refs.link.href = address;
  refs.link.textContent = `${/youtu/.test(address) ? "▶" : "🔗"} ${label || address}`;
  return content;
}

export function createTask(sheet, task, refresh) {
  const { content, refs } = render("task");
  refs.text.textContent = task.tx;
  refs.done.checked = Boolean(task.ok);
  refs.task.classList.toggle("teach-task-done", Boolean(task.ok));
  refs.done.addEventListener("change", () => {
    if (refs.done.checked) task.ok = 1;
    else delete task.ok;
    saveSheet(sheet);
    refresh();
  });
  return content;
}
