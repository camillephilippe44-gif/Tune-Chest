/** Une version trouvée ailleurs, avec ce qu'on lit dans sa partition. */
import { parseTune } from "../../../bridges/tune.js";

/** Une version rangée à côté d'une autre n'a pas toujours son rythme ni son nombre de mesures. */
export function completeVersion(version, { rhythm: usualRhythm }) {
  const read = parseTune(version.abc) || {};
  const known = Object.fromEntries(Object.entries(version).filter(([, value]) => value));
  const { rhythm } = { ...read, ...known };
  return { ...read, ...known, rhythm: rhythm && rhythm !== "?" ? rhythm : usualRhythm };
}
