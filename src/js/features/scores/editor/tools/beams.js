/** Onglet « Barres des croches » : ce que les boutons montrent et ce qu'ils vont changer. */
import { getSelectedIndex, listSelectedNotes } from "../abc/score.js";
import { canJoin, isJoined } from "../operations/beams.js";

export function showBeams(score, { beamBefore, beamAfter, beamTarget, joinChosen }) {
  const { selection } = score;
  const isSingle = Boolean(selection) && !selection.isRange;
  const index = isSingle ? getSelectedIndex(score) : -1;
  showSide(beamBefore, score, isSingle ? index - 1 : -1);
  showSide(beamAfter, score, index);
  joinChosen.disabled = !selection?.isRange;
  beamTarget.textContent = describeTarget(score);
}

/** Allumé quand les deux notes sont reliées, grisé quand elles ne peuvent pas l'être. */
function showSide(button, score, index) {
  const isOn = isJoined(score, index);
  button.disabled = !canJoin(score, index);
  button.classList.toggle("on", isOn);
  button.setAttribute("aria-pressed", String(isOn));
}

function describeTarget(score) {
  if (!score.selection) return "Refaire les groupes dans toute la partition";
  if (!score.selection.isRange) return "Refaire les groupes dans cette mesure";
  const count = listSelectedNotes(score).length;
  return `Refaire les groupes dans les ${count} notes choisies`;
}
