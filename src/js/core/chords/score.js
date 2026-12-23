/** Juge une position : plus le score est petit, plus elle est facile et courante. */
import { wrapNote } from "./notes.js";

const MAX_FINGERS = 4;
/** Accordages ouverts, où une corde à vide peut ajouter une note étrangère à l'accord. */
const OPEN_TUNINGS = ["dad", "bzk", "bzka"];

/** Note à vide acceptée en plus de l'accord : neuvième, quinte, ou quarte s'il n'a pas de tierce. */
export function isExtraAllowed({ instrument, root, third }, note) {
  if (!OPEN_TUNINGS.includes(instrument)) return false;
  const interval = wrapNote(note - root);
  return interval === 2 || interval === 7 || (interval === 5 && third === undefined);
}

/** `base` : case où la main est posée. Rend `null` si la position ne convient pas. */
export function scorePosition(frets, search, base) {
  const strings = describeStrings(frets, search);
  if (!strings || !hasRightNotes(strings, search)) return null;
  const bassIsFifth = checkBass(strings, search);
  if (bassIsFifth === null) return null;
  const hand = describeHand(frets, search, base);
  if (!hand) return null;
  return computeScore(frets, { strings, hand, bassIsFifth }, search);
}

/** Cordes qui sonnent ; `null` s'il y en a trop peu, ou plus d'une étouffée au milieu. */
function describeStrings(frets, { openStrings, needed, hasFourStrings, minStrings }) {
  const played = frets.map((fret, string) => (fret < 0 ? -1 : string)).filter((i) => i >= 0);
  if (played.length < getMinStrings(needed, hasFourStrings, minStrings)) return null;
  const pitches = played.map((string) => openStrings[string] + frets[string]);
  const span = played[played.length - 1] - played[0] + 1;
  const innerMuted = span - played.length;
  if (innerMuted > 1) return null;
  return {
    count: played.length,
    innerMuted,
    notes: new Set(pitches.map((pitch) => pitch % 12)),
    lowest: Math.min(...pitches) % 12,
  };
}

function getMinStrings(needed, hasFourStrings, minStrings) {
  if (hasFourStrings) return minStrings;
  return needed.size <= 2 ? 2 : Math.max(minStrings, 4);
}

function hasRightNotes({ notes }, { needed, optionalNotes, third, root }) {
  if (![...needed].every((note) => notes.has(note) || optionalNotes.has(note))) return false;
  return third === undefined || notes.has(wrapNote(root + third));
}

/** La basse est-elle la quinte (accord renversé, accepté) ? `null` : cette basse ne convient pas. */
function checkBass({ lowest, count }, { root, bass, needed, hasFourStrings }) {
  if (bass !== root) return lowest === bass ? false : null;
  if (hasFourStrings || lowest === root) return false;
  const isAccepted = lowest === wrapNote(root + 7) && count <= 4 && needed.size >= 3;
  return isAccepted ? true : null;
}

/** Cases tenues ; `null` si la main ne peut pas les couvrir. */
function describeHand(frets, { maxStretch }, base) {
  const pressed = frets.filter((fret) => fret > 0);
  const lowestFret = pressed.length ? Math.min(...pressed) : 0;
  const highestFret = pressed.length ? Math.max(...pressed) : 0;
  if (highestFret - lowestFret > maxStretch) return null;
  if (base > 0 && pressed.length && lowestFret !== base) return null;
  const hasBarre = canUseBarre(frets, lowestFret);
  const underBarre = pressed.filter((fret) => fret === lowestFret).length;
  const fingers = hasBarre ? pressed.length - underBarre + 1 : pressed.length;
  if (fingers > MAX_FINGERS) return null;
  return { pressedCount: pressed.length, lowestFret, highestFret, hasBarre };
}

function canUseBarre(frets, lowestFret) {
  if (frets.filter((fret) => fret > 0 && fret === lowestFret).length < 2) return false;
  return frets.slice(frets.indexOf(lowestFret)).every((fret) => fret < 0 || fret >= lowestFret);
}

function computeScore(frets, { strings, hand, bassIsFifth }, search) {
  const { hasFourStrings, needed, root, instrument } = search;
  const { lowestFret, highestFret } = hand;
  const openCount = frets.filter((fret) => fret === 0).length;
  const extraNotes = [...strings.notes].filter((note) => !needed.has(note)).length;
  const missingNotes = [...needed].filter((note) => !strings.notes.has(note)).length;

  let score = lowestFret * 0.55;
  score -= openCount * getOpenStringBonus(instrument, highestFret);
  score -= strings.count * (hasFourStrings ? 1.5 : 0.8);
  if (hasFourStrings) {
    if (strings.lowest === root) score -= instrument.startsWith("bzk") ? 1.6 : 0.4;
    score += frets.filter((fret) => fret < 0).length * 2;
  }
  // Cordes à vide mêlées à des cases hautes : sonorités et doigtés difficiles.
  if (openCount && highestFret > 4) score += openCount * (highestFret - 3) * 0.7;
  if (bassIsFifth) score += 2.5;
  // Une addition par corde : le classement des positions à égalité dépend des arrondis.
  const mutedTrebles = hasFourStrings ? 0 : countMutedTrebles(frets);
  for (let string = 0; string < mutedTrebles; string++) score += 1.7;
  score +=
    missingNotes * 1.5 +
    extraNotes * 1.3 +
    strings.innerMuted * 3.2 +
    (highestFret - lowestFret) * 0.5 +
    highestFret * (hasFourStrings ? 0.3 : 0.12);
  if (hand.hasBarre) score += 1.2;
  if (strings.notes.size < Math.min(3, needed.size)) score += 3;
  return score;
}

function getOpenStringBonus(instrument, highestFret) {
  if (instrument === "dad") return 1.4;
  return highestFret <= 4 ? 1.1 : 0.2;
}

function countMutedTrebles(frets) {
  let count = 0;
  while (count < frets.length && frets[frets.length - 1 - count] < 0) count++;
  return count;
}
