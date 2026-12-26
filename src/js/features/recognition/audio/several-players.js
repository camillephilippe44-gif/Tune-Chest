/** Une seule mélodie, ou plusieurs musiciens ensemble : reconnu d'après la netteté des notes. */

/** Instants écoutés : assez forts par rapport au volume habituel des passages forts. */
const LOUD_SHARE = 0.95;
const RELATIVE_LEVEL = 0.2;
/** Une voix seule a une hauteur nette presque tout le temps ; un mélange, bien moins souvent. */
const CLEAR_SHARE = 0.75;

/** Part des instants où une hauteur nette est entendue (1 : tous), d'après pitch-track.js. */
export function measureClarity({ frequencies, levels }) {
  const sorted = Float32Array.from(levels).sort();
  const threshold = RELATIVE_LEVEL * (sorted[Math.floor(sorted.length * LOUD_SHARE)] || 0);
  let heard = 0;
  let clear = 0;
  levels.forEach((level, frame) => {
    if (level <= threshold) return;
    heard += 1;
    if (frequencies[frame] > 0) clear += 1;
  });
  return heard ? clear / heard : 1;
}

export const hasSeveralPlayers = (pitches) => measureClarity(pitches) < CLEAR_SHARE;
