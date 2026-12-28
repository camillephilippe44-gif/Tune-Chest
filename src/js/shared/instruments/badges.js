/** Pastilles des instruments, dans une setlist ou sur un set. */
import { countChanges, getInstrumentName } from "./instruments.js";

/** `musicians` : `[{ codes, isChange }]` ; un changement a une pastille pleine et une flèche. */
export function createInstrumentBadges(musicians) {
  const row = createSpan("instrument-badges", "");
  row.translate = false;
  row.append(...musicians.map(createBadge));
  return row;
}

function createBadge({ codes, isChange }) {
  const isChanging = isChange || codes.length > 1;
  const badge = createSpan("instrument-badge", codes.join("→"));
  const names = codes.map(getInstrumentName).join(" → ");
  badge.classList.toggle("is-change", isChanging);
  badge.classList.toggle("has-two", codes.length > 1);
  badge.title = isChange ? `⇄ ${names}` : names;
  badge.setAttribute("role", "img");
  badge.ariaLabel = badge.title;
  return badge;
}

/** « ⇄ 5 changements d'instrument », ou rien si la setlist n'a pas d'instruments. */
export function createChangeCount(lines) {
  const followed = lines.map(({ musicians }) => musicians);
  if (!followed.some(Boolean)) return [];
  const count = countChanges(followed);
  const text = document.createElement("p");
  text.className = "mut instrument-changes";
  text.textContent = describeCount(count);
  return [text];
}

function describeCount(count) {
  if (!count) return "Aucun changement d’instrument";
  return count === 1 ? "⇄ 1 changement d’instrument" : `⇄ ${count} changements d’instrument`;
}

function createSpan(className, text) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}
