/** Parties A, A′, B… : en poser une, la nommer, la retirer. */
import { findMeasureAt } from "../../../../shared/abc/measures.js";
import { addPart, readParts, removePart, writeParts } from "../../../../shared/abc/parts.js";
import { showPartName } from "../../../../shared/score-view/part-braces.js";
import { warn } from "../abc/score.js";

/** Commence une partie à la mesure choisie, ou retire celle qui y commence. */
export function togglePart(score) {
  if (!score.selection) {
    return warn("Touche d’abord une note de la mesure où commence la partie.");
  }
  const { parts, measures } = readParts(score.abc);
  const first = findMeasureAt(measures, score.selection.start);
  if (parts.some((part) => part.first === first)) return deletePart(score, first);
  const changed = addPart(parts, first);
  const { name } = changed.find((part) => part.first === first);
  return changeParts(score, changed, {
    message: `Partie ${showPartName(name)} : elle commence maintenant à cette mesure.`,
  });
}

/** Rattache une partie à celle d'avant. */
export function deletePart(score, first) {
  const { parts } = readParts(score.abc);
  if (first === 0) return warn("La première partie commence toujours au début de la partition.");
  if (parts.length < 3) return warn("Il reste deux parties : renomme-les plutôt.");
  return changeParts(score, removePart(parts, first), {
    message: "Repère retiré : ces mesures font partie de ce qui précède.",
  });
}

export function renamePart(score, first, name) {
  const { parts } = readParts(score.abc);
  const changed = parts.map((part) => (part.first === first ? { ...part, name } : part));
  return changeParts(score, changed, { message: `Partie renommée : ${showPartName(name)}.` });
}

/** Oublie les corrections : les parties sont de nouveau reconnues toutes seules. */
export const resetParts = (score) =>
  changeParts(score, [], { message: "Les parties sont de nouveau reconnues toutes seules." });

function changeParts({ abc, selection }, parts, { message }) {
  const changed = writeParts(abc, parts);
  return { abc: changed, selection: followSelection(selection, abc, changed), message };
}

/** Les notes ne bougent pas dans leur mesure : la sélection suit la mesure. */
function followSelection(selection, before, after) {
  if (!selection) return null;
  const { measures } = readParts(before);
  const { measures: changed } = readParts(after);
  const follow = (position) => {
    const index = findMeasureAt(measures, position);
    return changed[index].contentStart + position - measures[index].contentStart;
  };
  const start = follow(selection.start);
  return { ...selection, start, end: follow(selection.end - 1) + 1 };
}
