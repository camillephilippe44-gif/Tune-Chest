/** « Travailler un morceau » : ceux que j'apprends, ou n'importe lequel en le cherchant. */
import { displayTitle, getTunes, stopPlayback } from "../../bridges/common.js";
import { matchesQuery, openTraining } from "../../bridges/learn-space.js";
import { render } from "./templates.js";

const MOST_SHOWN = 6;

/** Texte cherché, gardé jusqu'à la fermeture de l'appli. */
let searched = "";

export function createTuneChoice() {
  const { content, refs } = render("tune-choice");
  refs.search.value = searched;
  refs.search.addEventListener("input", () => {
    searched = refs.search.value;
    draw();
  });
  draw();
  return content;

  function draw() {
    const text = searched.trim();
    const tunes = getTunes().filter(({ abc }) => abc);
    const found = tunes
      .filter((tune) => (text ? matchesQuery(tune.title, text) : tune.learn))
      .sort((a, b) => a.title.localeCompare(b.title, "fr"))
      .slice(0, MOST_SHOWN);
    refs.list.replaceChildren(...found.map(createRow));
    refs.nothing.hidden = !text || found.length > 0;
  }
}

function createRow(tune) {
  const { button, ...refs } = render("tune").refs;
  refs.title.textContent = displayTitle(tune.title);
  refs.detail.textContent = [tune.rhythm, tune.key].filter(Boolean).join(" · ");
  button.addEventListener("click", () => {
    stopPlayback();
    openTraining(tune);
  });
  return button;
}
