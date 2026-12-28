/**
 * « À apprendre », partie Suites : celles d'autres musiciens mises là pour les apprendre, puis les
 * miennes dont il reste des morceaux à apprendre.
 */
import { displayTitle, getSets, openSet, showScreen } from "../../../bridges/common.js";
import { listSetsToLearn } from "../../../shared/sets-to-learn.js";
import { listTunesToLearn } from "../../../shared/tunes-to-learn.js";
import { createMessage, render } from "../templates.js";
import { showSetToLearn } from "./set-card.js";

const NOTHING_TO_LEARN =
  "Aucune suite à apprendre pour l’instant. Une suite arrive ici quand tu l’importes d’un autre" +
  " musicien en choisissant « 📚 À apprendre », ou dès qu’un de ses morceaux y est.";

const compareNames = (a, b) => a.name.localeCompare(b.name, "fr", { numeric: true });

export function showSetsToLearn() {
  const list = document.createElement("div");
  showScreen(list);
  const others = [...listSetsToLearn()].sort(compareNames);
  const mine = getSets()
    .map((set, index) => ({ set, index, tunes: listTunesToLearn(set) }))
    .filter(({ set, tunes }) => tunes.length && !set.draft)
    .sort((a, b) => compareNames(a.set, b.set));
  if (!others.length && !mine.length) list.append(createMessage(NOTHING_TO_LEARN));
  for (const set of others) showSetToLearn(list, set, showSetsToLearn);
  if (others.length && mine.length) list.append(createHeading("Dans mes suites"));
  list.append(...mine.map(createOwnCard));
}

function createHeading(text) {
  const heading = document.createElement("div");
  heading.className = "ssl";
  heading.textContent = text;
  return heading;
}

function createOwnCard({ set, index, tunes }) {
  const { card, name, count, titles } = render("set-to-learn").refs;
  name.textContent = set.name;
  count.textContent = `${tunes.length} sur ${set.ids.length} à apprendre`;
  titles.textContent = tunes.map(({ title }) => displayTitle(title)).join(" · ");
  card.addEventListener("click", () => openSet(index));
  return card;
}
