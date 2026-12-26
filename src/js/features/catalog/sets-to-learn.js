/** « À apprendre », partie Suites : les suites dont il reste des morceaux à apprendre. */
import { displayTitle, getSets, openSet, showScreen } from "../../bridges/common.js";
import { listTunesToLearn } from "../../shared/tunes-to-learn.js";
import { render } from "./templates.js";

const NOTHING_TO_LEARN =
  "Aucune suite à apprendre pour l’instant. Une suite arrive ici dès qu’un de ses morceaux est" +
  " dans « À apprendre ».";

export function drawSetsToLearn() {
  const found = getSets()
    .map((set, index) => ({ set, index, tunes: listTunesToLearn(set) }))
    .filter(({ set, tunes }) => tunes.length && !set.draft)
    .sort((a, b) => a.set.name.localeCompare(b.set.name));
  const list = document.createElement("div");
  list.append(...(found.length ? found.map(createCard) : [createEmptyMessage()]));
  showScreen(list);
}

function createEmptyMessage() {
  const { content, refs } = render("message");
  refs.text.textContent = NOTHING_TO_LEARN;
  return content;
}

function createCard({ set, index, tunes }) {
  const { card, name, count, titles } = render("set-to-learn").refs;
  name.textContent = set.name;
  count.textContent = `${tunes.length} sur ${set.ids.length} à apprendre`;
  titles.textContent = tunes.map(({ title }) => displayTitle(title)).join(" · ");
  card.addEventListener("click", () => openSet(index));
  return card;
}
