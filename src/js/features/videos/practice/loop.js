/** Boucle A-B d'une vidéo : `{ a, b, on }`, en secondes. Calcul pur, testé. */
import { formatDuration } from "../../../shared/media-format.js";

const SHORTEST = 0.5;
/** Plus loin après la fin, c'est que l'on est parti écouter autre chose. */
const JUST_PAST = 3;

export const EMPTY = { a: null, b: null, on: false };
export const isComplete = ({ a, b }) => a != null && b != null;

/** Un début placé après la fin efface la fin. */
export function setStart(loop, time) {
  const a = Math.max(0, time);
  return loop.b != null && loop.b < a + SHORTEST ? { a, b: null, on: false } : { ...loop, a };
}
/** `null` si la fin ne vient pas après le début. */
export function setEnd(loop, time) {
  const a = loop.a ?? 0;
  return time < a + SHORTEST ? null : { a, b: time, on: true };
}

/** Faut-il revenir au début ? */
export const isPast = (loop, time) =>
  loop.on && isComplete(loop) && time >= loop.b && time < loop.b + JUST_PAST;

export const isSame = (one, other) => one.a === other.a && one.b === other.b;

export function describe({ a, b }) {
  const write = (letter, time) => `${letter} ${time == null ? "—" : formatDuration(time)}`;
  return a == null && b == null ? "" : `${write("A", a)} → ${write("B", b)}`;
}
export const describePassage = ({ a, b }) => `${formatDuration(a)} – ${formatDuration(b)}`;
