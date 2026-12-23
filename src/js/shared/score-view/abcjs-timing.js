/** Moments des notes d'une partition dessinée par abcjs. Le temps se compte en rondes. */
const wholeDurations = new WeakMap();

/** Prépare une partition à être suivie : `visual.noteTimings` et la durée d'une ronde. */
export function prepareTiming(visual) {
  try {
    visual.setTiming();
    const meter = visual.getMeterFraction?.() || { num: 4, den: 4 };
    wholeDurations.set(visual, visual.millisecondsPerMeasure() / (meter.num / meter.den));
  } catch (error) {
    console.warn("Partition impossible à suivre", error);
    wholeDurations.set(visual, 0);
  }
}

/** Durée d'une ronde, en millisecondes ; 0 si la partition ne peut pas être suivie. */
export const getWholeDuration = (visual) => wholeDurations.get(visual) || 0;

export function ensureTiming(visual) {
  if (!getWholeDuration(visual) || !visual.noteTimings) prepareTiming(visual);
}

/** Éléments dessinés d'un moment : abcjs les range par voix, parfois seuls. */
export const listShapes = ({ elements }) => (elements || []).flat().filter(Boolean);
