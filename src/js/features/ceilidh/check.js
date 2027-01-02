/** Carte « À vérifier » d'un programme : figures incomplètes et morceaux joués deux fois. */
import { displayTitle } from "../../bridges/common.js";
import { listProblems } from "./model/repeats.js";
import { render } from "./templates.js";

const MAX_SHOWN = 5;

/** `onOpen(set)` ouvre le set concerné. Rien pour un programme vide. */
export function createCheck(program, onOpen) {
  if (!program.sets.length) return "";
  const problems = listProblems(program);
  const { content, refs } = render("check");
  if (!problems.length) {
    refs.card.classList.add("is-complete");
    refs.title.textContent = "✓ Programme complet : mesures justes, aucun morceau en double";
    refs.list.remove();
    refs.more.remove();
    return content;
  }
  refs.title.textContent = `À vérifier (${problems.length})`;
  const fill = (shown) =>
    refs.list.replaceChildren(...shown.map((problem) => createLine(problem, onOpen)));
  fill(problems.slice(0, MAX_SHOWN));
  refs.more.addEventListener("click", () => {
    fill(problems);
    refs.more.remove();
  });
  if (problems.length <= MAX_SHOWN) refs.more.remove();
  return content;
}

function createLine(problem, onOpen) {
  const { content, refs } = render("check-line");
  refs.place.textContent = problem.place;
  refs.text.textContent = describe(problem);
  refs.open.addEventListener("click", () => onOpen(problem.set));
  return content;
}

function describe({ title, other, missing, isEmpty, isToReview, remark, rhythm, wanted }) {
  if (remark) return remark;
  if (isToReview) return `⚑ « ${displayTitle(title)} » à revoir`;
  if (isEmpty) return "à remplir";
  if (rhythm) return `« ${displayTitle(title)} » est noté ${rhythm}, figure en ${wanted}`;
  if (title) return `« ${displayTitle(title)} » est déjà dans ${other}`;
  return missing > 0 ? `il manque ${missing} mesures` : `${-missing} mesures en trop`;
}
