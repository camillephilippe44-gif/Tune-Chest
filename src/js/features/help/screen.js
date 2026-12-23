/** Écran Aide : champ de recherche, thèmes, articles qui s'ouvrent et se referment. */
import { loadTemplates } from "../../shared/dom.js";
import { getScreenRoot, showScreen } from "../../bridges/common.js";
import html from "./help.html";
import { extractWords, rankArticles, splitMatches } from "./ranking.js";
import { getVisibleSections } from "./topics.js";

const render = loadTemplates(html);

/** `openArticle` : `null` = pas encore choisi (la meilleure réponse s'ouvre), "" = tout refermé. */
const state = { search: "", openArticle: null };

export function setHelpSearch(text) {
  state.search = text;
  state.openArticle = null;
}

export function showHelpScreen() {
  const { content, refs } = render("screen");
  const search = (text) => {
    setHelpSearch(text);
    refs.input.value = text;
    showContent(refs);
  };
  refs.input.value = state.search;
  refs.input.addEventListener("input", () => search(refs.input.value));
  refs.clear.addEventListener("click", () => search(""));
  refs.content.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.section) scrollToSection(button.dataset.section);
    else if (button.dataset.question) toggleArticle(button, refs);
    else search("");
  });
  showContent(refs);
  showScreen(content);
}

function showContent(refs) {
  const words = extractWords(state.search);
  refs.clear.hidden = !state.search;
  refs.content.replaceChildren(words.length ? createAnswers(words) : createAllTopics());
}

function createAnswers(words) {
  const articles = rankArticles(
    getVisibleSections().flatMap((section) => section.articles),
    words,
  );
  if (!articles.length) return createNoAnswer();

  const { content, refs } = render("answers");
  refs.count.textContent = `${articles.length} réponse${articles.length > 1 ? "s" : ""}`;
  articles.forEach((article, index) => {
    const isBest = state.openArticle === null && index === 0;
    const { content: label, refs: labelRefs } = render("article-section");
    labelRefs.name.textContent = article.sectionLabel;
    const isOpen = isBest || state.openArticle === article.id;
    refs.articles.append(label, createArticle(article, words, isOpen));
  });
  return content;
}

function createNoAnswer() {
  const { content, refs } = render("no-answer");
  refs.search.textContent = `« ${state.search} »`;
  return content;
}

function createAllTopics() {
  const { content, refs } = render("topics");
  const sections = getVisibleSections();
  for (const { id, label } of sections) {
    const shortcut = render("shortcut");
    shortcut.refs.button.textContent = label;
    shortcut.refs.button.dataset.section = id;
    refs.shortcuts.append(shortcut.content);
  }
  content.append(...sections.map(createSection));
  return content;
}

function createSection({ id, label, articles }) {
  const { content, refs } = render("section");
  refs.title.textContent = label;
  refs.title.dataset.sectionTitle = id;
  refs.articles.append(
    ...articles.map((article) => createArticle(article, [], state.openArticle === article.id)),
  );
  return content;
}

function createArticle(article, words, isOpen) {
  const { content, refs } = render("article");
  refs.article.classList.toggle("on", isOpen);
  refs.question.dataset.question = article.id;
  refs.sign.textContent = isOpen ? "−" : "+";
  refs.title.append(...splitMatches(article.title, words).map(createTitlePart));
  // Texte de l'appli (data/help.js), jamais celui d'un utilisateur : il contient sa mise en forme.
  if (isOpen) refs.answer.innerHTML = article.body;
  else refs.answer.remove();
  return content;
}

function createTitlePart({ text, isMatch }) {
  if (!isMatch) return text;
  const { content, refs } = render("match");
  refs.text.textContent = text;
  return content;
}

/** Ouvre ou referme un article, sans que la ligne touchée bouge à l'écran. */
function toggleArticle(button, refs) {
  const id = button.dataset.question;
  const wasOpen = button.parentElement.classList.contains("on");
  const before = button.getBoundingClientRect().top;
  state.openArticle = wasOpen ? "" : id;
  showContent(refs);
  const after = findIn(`[data-question="${id}"]`).getBoundingClientRect().top;
  window.scrollBy(0, after - before);
}

const scrollToSection = (id) =>
  findIn(`[data-section-title="${id}"]`).scrollIntoView({ behavior: "smooth", block: "start" });

const findIn = (selector) => getScreenRoot().querySelector(selector);
