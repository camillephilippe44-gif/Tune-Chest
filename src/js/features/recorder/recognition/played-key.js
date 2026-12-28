/** Tonalité dans laquelle un morceau a été joué, souvent différente de celle de sa partition. */
import { findPlayedShift } from "../../../bridges/recorder.js";
import { parseKey } from "../../../shared/music/keys.js";
import { transposeKeyName } from "../../../shared/music/transpose-abc.js";
import { readSamples, toAnalysisRate } from "../audio/samples.js";

/** Le début d'une piste est souvent hésitant. */
const LEAD_SECONDS = 4;
const LISTENED_SECONDS = 30;

/** `shift` : demi-tons entre le son et la partition ; négatif si l'on a joué plus haut. */
export const getPlayedKey = (key, shift) => transposeKeyName(key, -shift);

/** Même tonique, quelle que soit l'écriture (C# ou Db). Vrai aussi si l'une est inconnue. */
export function isSameTonic(key, other) {
  const [first, second] = [parseKey(key), parseKey(other)];
  return !first || !second || first.note === second.note;
}

/** Les douze tonalités possibles, dans le mode du morceau ; vide si la sienne est inconnue. */
export const listKeys = (key) =>
  parseKey(key) ? Array.from({ length: 12 }, (_, shift) => transposeKeyName(key, shift)) : [];

/** Écoute le passage. Rend la tonalité jouée, ou `null` si trop peu de notes sont nettes. */
export async function hearKey(recording, { a: from, b: to }, entry) {
  const start = to - from > LEAD_SECONDS + LISTENED_SECONDS ? from + LEAD_SECONDS : from;
  const end = Math.min(to, start + LISTENED_SECONDS);
  try {
    const samples = toAnalysisRate(await readSamples(recording, start, end));
    const shift = await findPlayedShift(samples, entry);
    return shift === null ? null : getPlayedKey(entry.key, shift);
  } catch (error) {
    console.warn("hearKey", error);
    return null;
  }
}
