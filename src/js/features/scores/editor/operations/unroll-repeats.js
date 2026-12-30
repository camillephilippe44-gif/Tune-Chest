/**
 * « Dérouler les reprises » : écrit deux fois ce qui se joue deux fois. Le calcul est dans
 * js/shared/abc/unroll-repeats.js.
 */
import { findMeasureAt, readMeasures } from "../../../../shared/abc/measures.js";
import { canUnroll, listRepeats, unrollGroups } from "../../../../shared/abc/unroll-repeats.js";
import { warn } from "../abc/score.js";

/** Déroule les reprises touchées par la sélection ; sans sélection, toutes. */
export function unrollRepeats(score) {
  const { abc } = score;
  if (!canUnroll(abc)) {
    return warn("Pas possible avec plusieurs voix ou des paroles sous les notes.");
  }
  const { groups, chosen } = chooseGroups(score);
  if (!groups.length) return warn("Aucune reprise à dérouler dans ce morceau.");
  if (!chosen.length) {
    return warn("Pas de reprise à cet endroit. Pour tout le morceau, désélectionne les notes.");
  }
  const changed = unrollGroups(abc, chosen);
  const barCount = readMeasures(changed).length - readMeasures(abc).length;
  const s = chosen.length > 1 ? "s" : "";
  return {
    abc: changed,
    selection: null,
    message:
      `${chosen.length} reprise${s} déroulée${s} : ${barCount} mesures ajoutées. ` +
      "Tu peux modifier la deuxième fois sans toucher à la première.",
  };
}

/** Ce que le bouton va dérouler, écrit sous son nom. */
export function describeUnrolling(score) {
  const { groups, chosen } = chooseGroups(score);
  if (!groups.length) return "aucune reprise dans ce morceau";
  if (!score.selection) return "tout le morceau";
  if (!chosen.length) return "pas de reprise à cet endroit";
  if (chosen.length === 1) return "la reprise choisie";
  return `les ${chosen.length} reprises choisies`;
}

function chooseGroups({ abc, selection }) {
  const measures = readMeasures(abc);
  const groups = listRepeats(abc, measures);
  if (!selection) return { groups, chosen: groups };
  const from = findMeasureAt(measures, selection.start);
  const to = findMeasureAt(measures, Math.max(selection.start, selection.end - 1));
  const chosen = groups.filter((group) => group.first <= to && from <= group.last);
  return { groups, chosen };
}
