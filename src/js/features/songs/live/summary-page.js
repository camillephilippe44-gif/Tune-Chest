/**
 * La setlist dans le Live. En alterné elle revient après chaque titre : ses lignes ne sont écrites
 * que lorsqu'on approche d'elle, un long programme de céilí en a une centaine.
 */
import { render } from "../templates.js";

/** Ce qui vient, pour chaque page pas encore écrite. */
const waiting = new WeakMap();

/** `coming` : positions des titres à jouer maintenant ; `next` : celui qui s'ouvrira ensuite. */
export function createSummaryShell({ coming, next }) {
  const { page } = render("live-page").refs;
  page.classList.add("live-summary");
  waiting.set(page, { coming, next });
  return page;
}

/** Rend `false` si elle est déjà écrite. */
export function fillSummary(page, createLines) {
  const place = waiting.get(page);
  if (!place) return false;
  waiting.delete(page);
  const lines = createLines();
  const titles = lines.filter((line) => line.matches(".live-line"));
  titles.forEach((line, title) => markLine(line, title, place));
  page.querySelector(".live-content").append(...lines);
  return true;
}

function markLine(line, title, { coming, next }) {
  const firstComing = coming.length ? Math.min(...coming) : Infinity;
  line.classList.toggle("is-coming", coming.includes(title));
  line.classList.toggle("is-played", title < firstComing);
  line.classList.toggle("is-next", title === next);
  line.dataset.title = title;
}
