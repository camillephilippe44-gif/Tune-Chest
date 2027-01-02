/** Un morceau de « Je connais ? » : lecture, début de la partition, et ma réponse. */
import { displayTitle } from "../../../bridges/common.js";
import { openFullScore } from "../../../bridges/sharing.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { describeGridCheck } from "../model/grid-check.js";
import { KNOWN, LEARNING, UNKNOWN } from "../model/knowledge.js";
import { playScores } from "../play-scores.js";
import { mountOpening } from "../../../shared/score-view/tune-opening.js";
import { render } from "../templates.js";

const ANSWERS = { known: KNOWN, learning: LEARNING, unknown: UNKNOWN };

/** Rend `{ element, showAnswer(réponse, celles des autres), showFound(air d'une base) }`. */
export function createRow({ tune, item, set, number }, { watch, onAnswer, onReplace }) {
  const { refs } = render("known-tune");
  const place = `${set.name}, fig. ${number}`;
  setTextOrRemove(refs.gridCheck, describeGridCheck(item));
  let { abc } = tune;
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = [tune.key, place].filter(Boolean).join(" · ");
  refs.play.addEventListener("click", () => playScores(refs.play, [abc]));
  for (const [name, answer] of Object.entries(ANSWERS)) {
    refs[name].addEventListener("click", () => onAnswer(answer));
  }
  refs.title.disabled = item.id == null;
  refs.title.addEventListener("click", () => openFullScore(item.id));
  refs.replace.addEventListener("click", onReplace);
  showScore(tune);

  function showScore(shown) {
    refs.play.disabled = !shown.abc;
    refs.extras.hidden = !shown.abc;
    if (shown.abc) mountOpening({ ...refs, holder: refs.extras }, shown, watch);
  }

  return {
    element: refs.row,
    showAnswer(given, others) {
      for (const [name, answer] of Object.entries(ANSWERS)) {
        refs[name].setAttribute("aria-pressed", given === answer);
      }
      refs.others.textContent = others;
    },
    showFound(record) {
      if (!record) {
        refs.details.textContent += " · pas trouvé dans les bases";
        return;
      }
      abc = record.abc;
      refs.details.textContent += ` · ${displayTitle(record.title)} (base)`;
      showScore(record);
    },
  };
}
