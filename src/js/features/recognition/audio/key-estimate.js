/** Tonalité probable d'une suite de notes. */
import { NOTE_NAMES } from "../../../shared/music/keys.js";

const SCALES = {
  maj: [0, 2, 4, 5, 7, 9, 11],
  mix: [0, 2, 4, 5, 7, 9, 10],
  dor: [0, 2, 3, 5, 7, 9, 10],
  min: [0, 2, 3, 5, 7, 8, 10],
};
const MODE_NAMES = { maj: "majeur", min: "mineur", dor: "dorien", mix: "mixolydien" };
const MAJOR_THIRD = 4;
const MINOR_THIRD = 3;
const FIFTH = 7;

/** Rend les 48 tonalités `{ note, mode, score }`, de la plus à la moins probable. */
export function estimateKeys(notes) {
  const durations = new Array(12).fill(0);
  for (const { p: pitch, d: duration } of notes) durations[pitch % 12] += duration;
  const total = durations.reduce((sum, duration) => sum + duration, 0) || 1;
  const getShare = (note) => durations[note % 12] / total;

  const keys = [];
  for (let note = 0; note < 12; note++) {
    for (const [mode, scale] of Object.entries(SCALES)) {
      const inScale = new Set(scale.map((step) => (step + note) % 12));
      const third = mode === "maj" || mode === "mix" ? MAJOR_THIRD : MINOR_THIRD;
      let score = 0;
      for (let other = 0; other < 12; other++) {
        score += getShare(other) * (inScale.has(other) ? 1 : -1.2);
      }
      score += 0.6 * getShare(note) + 0.25 * getShare(note + FIFTH) + 0.2 * getShare(note + third);
      keys.push({ note, mode, score });
    }
  }
  return keys.sort((a, b) => b.score - a.score);
}

/** « D mixolydien » */
export const describeKey = ({ note, mode }) => `${NOTE_NAMES[note]} ${MODE_NAMES[mode]}`;
