/**
 * Partitions dessinées à l'écran : `{ visual: objet d'abcjs, abc }`.
 *
 * Un écran peut dire ce qu'une partition joue quand on touche une note : `playedAbc` (par exemple
 * avec son accompagnement), ou `playFrom(moment)`.
 */
const drawnScores = new WeakMap();
/** Texte ABC affiché à la place de chaque portée, pour y suivre la lecture. */
const texts = new WeakMap();

export const getDrawnScore = (element) => drawnScores.get(element);
export function rememberDrawnScore(element, changes) {
  drawnScores.set(element, { ...drawnScores.get(element), ...changes });
}

export const rememberAbcText = (visual, text) => texts.set(visual, text);
export function findAbcText(visual) {
  const text = texts.get(visual);
  return text?.isConnected ? text : null;
}
