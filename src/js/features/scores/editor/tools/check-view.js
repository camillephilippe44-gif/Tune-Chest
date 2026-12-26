/** Résultat du contrôle des mesures, sous la partition. */
import { showWrong } from "../drawing.js";
import { describeWrongBar, findWrongBars } from "../bar-check.js";
import { countEmptyBars } from "../operations/delete-bar.js";
import { render } from "../templates.js";

/**
 * Montre les mesures fausses en orange, et propose d'enlever les mesures vides. `onChoose` reçoit la
 * première note de la mesure touchée.
 */
export function showCheck(container, score, { onChoose, onClean }) {
  const wrongBars = findWrongBars(score);
  container.replaceChildren(...createEmptyBarsCard(countEmptyBars(score), onClean));
  if (!wrongBars) return;
  if (!wrongBars.length) {
    container.append(render("right-bars").content);
    return;
  }
  const count = wrongBars.length;
  const { content, refs } = render("wrong-bars");
  refs.count.textContent = `⚠ ${count} mesure${count > 1 ? "s" : ""} à vérifier`;
  for (const bar of wrongBars) {
    bar.notes.forEach(showWrong);
    const line = render("wrong-bar");
    line.refs.button.textContent = describeWrongBar(bar, score);
    line.refs.button.addEventListener("click", () => onChoose(bar.notes[0]));
    refs.bars.append(line.content);
  }
  container.append(content);
}

function createEmptyBarsCard(count, onClean) {
  if (!count) return [];
  const { content, refs } = render("empty-bars");
  refs.count.textContent = count > 1 ? `⚠ ${count} mesures vides` : "⚠ 1 mesure vide";
  refs.clean.addEventListener("click", onClean);
  return [content];
}
