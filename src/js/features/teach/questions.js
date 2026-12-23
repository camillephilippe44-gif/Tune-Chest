/** Questions et messages entre le professeur et l'élève, en bas de la fiche. */
import { formatTimeAgo } from "../../shared/dates.js";
import { askText } from "../../shared/legacy.js";
import { createId, fetchMyPseudo } from "../../shared/legacy-sharing.js";
import { isTeacherOf, saveSheet } from "./store.js";
import { render } from "./templates.js";

export function mountQuestions({ newQuestion, send, questions }, sheet, refresh) {
  const isTeacher = isTeacherOf(sheet);
  newQuestion.placeholder = isTeacher
    ? "Un message pour l’élève…"
    : "Une question pour ton professeur…";
  send.addEventListener("click", async () => {
    const text = newQuestion.value.trim();
    if (!text) return;
    const author = (await fetchMyPseudo()) || (isTeacher ? "Prof" : "Élève");
    sheet.qa.push({ id: createId(), ...createMessage(author, text) });
    saveSheet(sheet);
    refresh();
  });

  const newestFirst = sheet.qa.slice().reverse();
  questions.append(...newestFirst.map((question) => createCard(sheet, question, refresh)));
}

const createMessage = (author, text) => ({ by: author, tx: text, at: new Date().toISOString() });

function createCard(sheet, question, refresh) {
  const { content, refs } = render("question");
  refs.question.append(renderMessage("message", question));
  const answers = question.re || [];
  refs.answers.append(...answers.map((answer) => renderMessage("answer", answer)));
  refs.reply.addEventListener("click", async () => {
    const text = ((await askText("Ta réponse :")) || "").trim();
    if (!text) return;
    question.re ??= [];
    question.re.push(createMessage((await fetchMyPseudo()) || "?", text));
    saveSheet(sheet);
    refresh();
  });
  return content;
}

function renderMessage(template, { by: author, at: date, tx: text }) {
  const { content, refs } = render(template);
  refs.author.textContent = author || "?";
  refs.date.textContent = date ? formatTimeAgo(date) : "";
  refs.text.textContent = text;
  return content;
}
