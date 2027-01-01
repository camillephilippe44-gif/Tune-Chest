/**
 * Écrire une note par-dessus une autre la remplace : la hauteur change, et la durée seulement si une
 * note pleine devient vide, ou l'inverse. Aucun accès à l'écran.
 */
import { isRest } from "../abc/notes.js";
import { getWrittenLength, readNoteAt } from "../abc/score.js";
import { describeChange, replaceNote } from "./correct-notes.js";

/** Aussi près, on écrit sur la note et non à côté. En interlignes. */
const OVER = 0.95;
const HALF = 1 / 2;
const TOLERANCE = 1e-6;

/**
 * `heads` : `{ x, pitches: [pitch], length, isFilled }` ; `sights` : voir `listSights`. Rend
 * `{ items, changes }` : les notes nouvelles, et les changements du texte.
 */
export function correctHeads(score, heads, sights) {
  const { abc, notes } = score;
  const edited = new Map();
  const items = heads.filter((head) => {
    const sight = findUnder(head, sights);
    const place = sight && notes[sight.index];
    const note = place && readNoteAt(abc, { ...place, end: place.textEnd });
    if (!note) return true;
    edited.set(sight.index, rewrite(score, note, head));
    return false;
  });
  const changes = [...edited].map(([index, note]) => describeChange(score, notes[index], note));
  return { items, changes };
}

function findUnder({ x }, sights) {
  const near = sights.filter((sight) => Math.abs(sight.x - x) <= OVER);
  return near.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
}

function rewrite(score, note, head) {
  const written = replaceNote({ score }, note, head);
  const wasFilled = getWrittenLength(score.abc, note) < HALF - TOLERANCE;
  const isSameKind = !isRest(note) && wasFilled === head.isFilled;
  return isSameKind ? { ...written, length: note.length } : written;
}
