/** En haut de « À apprendre » : les suites dont il reste des morceaux à apprendre. */
import { displayTitle, getSets, openSet } from "../../bridges/common.js";
import { listTunesToLearn } from "../../shared/tunes-to-learn.js";
import { render } from "./templates.js";

/** Avec plus de suites, la rubrique est repliée : les morceaux restent visibles dessous. */
const MOST_UNFOLDED = 3;
/** Choix de la personne ; `null` : selon le nombre de suites. */
let isOpen = null;

export function drawSetsToLearn(container) {
  const found = getSets()
    .map((set, index) => ({ set, index, tunes: listTunesToLearn(set) }))
    .filter(({ set, tunes }) => tunes.length && !set.draft)
    .sort((a, b) => a.set.name.localeCompare(b.set.name));
  if (!found.length) {
    container.replaceChildren();
    return;
  }
  const isUnfolded = isOpen ?? found.length <= MOST_UNFOLDED;
  const { content, refs } = render("sets-to-learn");
  refs.count.textContent = found.length;
  refs.header.classList.toggle("open", isUnfolded);
  refs.header.addEventListener("click", () => {
    isOpen = !isUnfolded;
    drawSetsToLearn(container);
  });
  container.replaceChildren(content, ...(isUnfolded ? found.map(createCard) : []));
}

function createCard({ set, index, tunes }) {
  const { card, name, count, titles } = render("set-to-learn").refs;
  name.textContent = set.name;
  count.textContent = `${tunes.length} sur ${set.ids.length} à apprendre`;
  titles.textContent = tunes.map(({ title }) => displayTitle(title)).join(" · ");
  card.addEventListener("click", () => openSet(index));
  return card;
}
