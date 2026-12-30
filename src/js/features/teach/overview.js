/** Onglets Cours et Questions : tous les élèves à la fois. */
import { formatTimeAgo } from "../../shared/dates.js";
import { formatLongDay, goToTab, rememberPlace, showScreen } from "../../bridges/common.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { getLastMessage, getToday, splitByDate } from "./lessons.js";
import { isLearning, listShownSheets } from "./side.js";
import { openSheet } from "./store.js";
import {
  createEmptyMessage,
  createHeading,
  createSheetPhoto,
  getSheetLabel,
  render,
} from "./templates.js";

export function showLessonsScreen() {
  const lessons = listShownSheets().flatMap(({ sheet, index }) =>
    sheet.les.map((lesson) => ({ sheet, index, lesson })),
  );
  const { upcoming, past } = splitByDate(lessons, getToday());

  const { content, refs } = render("lessons-screen");
  keepIntro(refs, lessons);
  refs.upcoming.append(...listOrMessage(upcoming, createLessonCard, "Aucun cours prévu."));
  if (past.length) refs.past.append(createHeading("Derniers cours"), ...past.map(createLessonCard));
  showScreen(content);
}

function createLessonCard({ sheet, index, lesson }) {
  const { content, refs } = render("lesson-summary");
  refs.photo.replaceWith(createSheetPhoto(sheet));
  refs.sheet.textContent = getSheetLabel(sheet);
  refs.title.textContent = lesson.ti || "Cours";
  refs.title.classList.toggle("notr", Boolean(lesson.ti));
  setTextOrRemove(refs.path, lesson.pc && `🧭 ${lesson.pc}`);
  refs.date.textContent = `📅 ${formatLongDay(lesson.d)}`;
  setTextOrRemove(refs.time, lesson.h && ` · ${lesson.h}`);
  setCssVariables(refs.card, { "--rc": lesson.d >= getToday() ? "var(--play)" : "var(--bd)" });
  refs.card.addEventListener("click", () => showSheet(index));
  return content;
}

export function showQuestionsScreen() {
  const questions = listShownSheets()
    .flatMap(({ sheet, index }) => sheet.qa.map((question) => ({ sheet, index, question })))
    .sort((a, b) => getLastDate(b).localeCompare(getLastDate(a)));
  const isAnswered = ({ question }) => getLastMessage(question).by === getMyPseudo();
  const waiting = questions.filter((entry) => !isAnswered(entry));
  const answered = questions.filter(isAnswered);

  const { content, refs } = render("questions-screen");
  keepIntro(refs, questions);
  refs.waiting.append(...listOrMessage(waiting, createQuestionCard, "Rien en attente."));
  if (answered.length) {
    refs.answered.append(createHeading("Déjà répondu"), ...answered.map(createQuestionCard));
  }
  showScreen(content);
}

/** L'explication n'est là que tant que l'écran est vide, et du bon côté. */
function keepIntro({ intro, teacher, student }, entries) {
  if (entries.length) intro.remove();
  else (isLearning() ? teacher : student).remove();
}

const getLastDate = ({ question }) => String(getLastMessage(question).at || "");

function createQuestionCard({ sheet, index, question }) {
  const { content, refs } = render("question-summary");
  const answers = question.re?.length;
  refs.photo.replaceWith(createSheetPhoto(sheet));
  refs.sheet.textContent = getSheetLabel(sheet);
  refs.date.textContent = formatAge(getLastMessage(question).at);
  refs.text.textContent = `${question.by || "?"} : ${question.tx}`;
  setTextOrRemove(refs.answers, answers && `${answers} réponse(s)`);
  refs.card.addEventListener("click", () => showSheet(index));
  return content;
}

const formatAge = (date) => (date ? formatTimeAgo(date) : "");

const listOrMessage = (entries, createCard, message) =>
  entries.length ? entries.map(createCard) : [createEmptyMessage(message)];

export function showSheet(index) {
  rememberPlace();
  openSheet(index);
  goToTab("crs");
}
