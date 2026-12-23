/** Explique qu'un morceau a été joué dans une autre tonalité que sa partition. */
import { NOTE_NAMES, parseKey, toNote } from "../../shared/music/keys.js";

/** `shift` : demi-tons entre le son et la partition ; négatif si l'on a joué plus haut. */
export function describeShift(key, shift) {
  const count = Math.abs(shift);
  const interval = count > 1 ? `${count} demi-tons` : "un demi-ton";
  const [, mode = ""] = String(key || "").split(" ");
  const played = NOTE_NAMES[toNote((parseKey(key)?.note ?? 0) - shift)];
  const playedKey = `${played} ${mode}`;
  return shift < 0
    ? `joué ${interval} plus haut que la version (≈ ${playedKey})`
    : `joué ${interval} plus bas que la version (≈ ${playedKey})`;
}
