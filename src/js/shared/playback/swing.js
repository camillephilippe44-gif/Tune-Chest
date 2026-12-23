/** Balancement (swing) : retarde les croches faibles, comme en session. Le temps est en rondes. */
const EIGHTH = 1 / 8;
const TOLERANCE = 1e-4;
/** Retard de chaque niveau, en part de croche : aucun, léger, moyen, fort. */
const DELAYS = [0, 0.2, 0.33, 0.45];
const AUTOMATIC = "auto";
const HORNPIPE_LEVEL = 2;

/** `setting` : `auto` (hornpipes seulement) ou un niveau. Rend `moment → moment retardé`. */
export function createSwing(abc, setting) {
  const text = String(abc || "");
  const isHornpipe = /^R:\s*hornpipe/im.test(text);
  const automaticLevel = isHornpipe ? HORNPIPE_LEVEL : 0;
  const level = setting === AUTOMATIC ? automaticLevel : Number(setting) || 0;
  const delay = DELAYS[level] || 0;
  if (!delay) return (time) => time;
  const [beats, unit] = readMeter(text);
  if (unit === 8 && beats % 3 === 0) return (time) => swingThrees(time, delay);
  if (unit === 4 || unit === 2) return (time) => swingPairs(time, delay);
  return (time) => time;
}

function readMeter(text) {
  const meter = /^M:\s*(\d+)\s*\/\s*(\d+)/m.exec(text);
  return meter ? [Number(meter[1]), Number(meter[2])] : [4, 4];
}

const getPosition = (time, group) => ((time % group) + group) % group;
const isNear = (a, b) => Math.abs(a - b) < TOLERANCE;

/** Deuxième croche de chaque paire. */
const swingPairs = (time, delay) =>
  isNear(getPosition(time, 2 * EIGHTH), EIGHTH) ? time + delay * EIGHTH : time;

/** Deuxième et troisième croches de chaque groupe de trois. */
function swingThrees(time, delay) {
  const position = getPosition(time, 3 * EIGHTH);
  if (isNear(position, EIGHTH)) return time + delay * 0.5 * EIGHTH;
  if (isNear(position, 2 * EIGHTH)) return time + delay * 0.25 * EIGHTH;
  return time;
}
