/** Suites rangées par rythme, les miennes ou celles d'un autre musicien. */
import { setCssVariables } from "../../shared/dom.js";
import { getRhythmColor, rankRhythm } from "../../bridges/tune.js";
import { MEDLEY, UNKNOWN } from "./category.js";
import { render } from "./templates.js";

/** Les medleys viennent après tous les rythmes. */
const MEDLEY_RANK = 40;

const rank = (category) => (category === MEDLEY ? MEDLEY_RANK : rankRhythm(category));
const compareGroups = ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b);

/** Rend des couples « rythme, éléments », dans l'ordre d'affichage. */
export function groupByCategory(entries, readCategory) {
  const groups = new Map();
  for (const entry of entries) {
    const category = readCategory(entry);
    groups.set(category, [...(groups.get(category) || []), entry]);
  }
  return [...groups].sort(compareGroups);
}

function getGroupLabel(category) {
  if (category === MEDLEY) return "Medleys";
  return category === UNKNOWN ? "Rythme non précisé" : `Suites de ${category}`;
}

export function createGroupHeader(category, setCount, isOpen, onToggle) {
  const { header, label, count } = render("group").refs;
  setCssVariables(header, { "--rc": getRhythmColor(category) });
  header.classList.toggle("open", isOpen);
  label.textContent = getGroupLabel(category);
  count.textContent = setCount;
  header.addEventListener("click", onToggle);
  return header;
}
