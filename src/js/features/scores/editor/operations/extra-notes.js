/**
 * Notes ajoutées à la note choisie : double note (`dbl`), jouée avec elle ; variations en rouge,
 * jamais jouées : à sa place (`var`) ou après elle, pour changer le rythme (`ins`).
 */
import {
  findVariation,
  INSERTION,
  REPLACEMENT,
  setVariation,
} from "../../../../shared/abc/variations.js";
import { getPitch, isSounding, listHeads, withHeads, withPitch } from "../abc/notes.js";
import { readSelectedNote, warn } from "../abc/score.js";
import { editNote } from "./pitch.js";

export const DOUBLE = "dbl";
/** Écart de la note proposée au départ, en degrés. */
const FIRST_STEPS = { [DOUBLE]: 2, [REPLACEMENT]: -2, [INSERTION]: 0 };
const ACCIDENTALS = ["", "^", "_", "="];
const ADDED = {
  [DOUBLE]: "Double note ajoutée : règle sa hauteur avec ▲ ▼.",
  [REPLACEMENT]: "Variation ajoutée, en rouge : elle n’est pas jouée. Règle-la avec ▲ ▼.",
  [INSERTION]: "Note de rythme ajoutée, entre parenthèses : elle n’est pas jouée.",
};
const REMOVED = {
  [DOUBLE]: "Double note retirée.",
  [REPLACEMENT]: "Variation retirée.",
  [INSERTION]: "Note de rythme retirée.",
};

/** `[{ kind, accidental, letter, octave }]`, dans l'ordre où elles sont montrées. */
export function listExtraNotes(note) {
  if (!isSounding(note)) return [];
  const [, second] = listHeads(note);
  const kinds = [REPLACEMENT, INSERTION];
  const variations = kinds.map((kind) => findVariation(note.prefix, kind)).filter(Boolean);
  return second ? [{ ...second, kind: DOUBLE }, ...variations] : variations;
}
const findExtra = (note, kind) => listExtraNotes(note).find((extra) => extra.kind === kind);

/** Écrit la note ajoutée, ou l'enlève si `extra` est `null`. */
function writeExtra(note, kind, extra) {
  if (kind !== DOUBLE) return { ...note, prefix: setVariation(note.prefix, kind, extra) };
  const [main, , ...others] = listHeads(note);
  return withHeads(note, [main, ...(extra ? [extra] : []), ...others]);
}

/** Ajoute la note, ou l'enlève si elle y est déjà. */
export function toggleExtraNote(score, kind) {
  const note = readSelectedNote(score);
  if (!isSounding(note)) return warn("Touche d’abord une note.");
  const isThere = Boolean(findExtra(note, kind));
  const [main] = listHeads(note);
  const proposed = withPitch(main, getPitch(main) + FIRST_STEPS[kind]);
  return {
    ...editNote(score, () => writeExtra(note, kind, isThere ? null : proposed)),
    isHeard: kind === DOUBLE,
    message: (isThere ? REMOVED : ADDED)[kind],
  };
}

/** `value` : `var:1`, la variation monte d'un degré. */
export function moveExtraNote(score, value) {
  const [kind, steps] = value.split(":");
  return changeExtra(score, kind, (extra) => withPitch(extra, getPitch(extra) + Number(steps)));
}

/** Sans altération, puis ♯, ♭, ♮. */
export const changeExtraAccidental = (score, kind) =>
  changeExtra(score, kind, (extra) => {
    const next = (ACCIDENTALS.indexOf(extra.accidental) + 1) % ACCIDENTALS.length;
    return { ...extra, accidental: ACCIDENTALS[next] };
  });

function changeExtra(score, kind, change) {
  const note = readSelectedNote(score);
  const extra = note && findExtra(note, kind);
  if (!extra) return null;
  return {
    ...editNote(score, () => writeExtra(note, kind, change(extra))),
    isHeard: kind === DOUBLE,
  };
}
