/** Suite de hauteurs (pitch-track.js) → notes `{ t: début, d: durée en secondes, p: numéro MIDI }`. */

const LOWEST_LEVEL = 0.004;
const RELATIVE_LEVEL = 0.06;
const LOUD_SHARE = 0.95;
/** Écart avec la note en cours, en demi-tons, et instants de suite, pour changer de note. */
const NEW_NOTE_GAP = 0.7;
const NEW_NOTE_FRAMES = 3;
const FEWEST_FRAMES = 2;
const SHORTEST_NOTE = 0.05;

const byValue = (a, b) => a - b;
const getMedian = (values) => values[values.length >> 1];

export function findNotes({ frequencies, levels, step }) {
  const pitches = smooth(tune(toPitches(frequencies, levels)));
  return splitByPitch(pitches)
    .filter(({ start, end }) => end - start >= FEWEST_FRAMES)
    .flatMap((note) => splitRepeats(note, levels))
    .filter(({ start, end }) => (end - start) * step >= SHORTEST_NOTE)
    .map(({ start, end, pitch }) => ({ t: start * step, d: (end - start) * step, p: pitch }));
}

/** Hauteurs en demi-tons ; `NaN` quand le son est trop faible ou sans hauteur nette. */
function toPitches(frequencies, levels) {
  const loudest = [...levels].sort(byValue)[Math.floor(levels.length * LOUD_SHARE)] || 0;
  const threshold = Math.max(LOWEST_LEVEL, RELATIVE_LEVEL * loudest);
  return Float32Array.from(frequencies, (frequency, frame) =>
    frequency > 0 && levels[frame] > threshold ? 69 + 12 * Math.log2(frequency / 440) : NaN,
  );
}

/** Corrige l'accordage de l'instrument. */
function tune(pitches) {
  const offsets = [...pitches]
    .filter((pitch) => !Number.isNaN(pitch))
    .map((pitch) => pitch - Math.round(pitch))
    .sort(byValue);
  const offset = getMedian(offsets) || 0;
  return pitches.map((pitch) => pitch - offset);
}

/** Médiane de cinq instants : enlève les accidents très courts. */
const smooth = (pitches) =>
  pitches.map((pitch, frame) => {
    if (Number.isNaN(pitch)) return NaN;
    const around = [...pitches.subarray(Math.max(0, frame - 2), frame + 3)];
    return getMedian(around.filter((value) => !Number.isNaN(value)).sort(byValue));
  });

function splitByPitch(pitches) {
  const notes = [];
  let current = null;
  let next = null;
  const close = (end) => {
    if (current) notes.push({ ...current, end });
    current = null;
  };
  pitches.forEach((pitch, frame) => {
    if (Number.isNaN(pitch)) {
      close(frame);
      next = null;
      return;
    }
    const rounded = Math.round(pitch);
    if (!current) {
      current = { start: frame, pitch: rounded };
      next = null;
      return;
    }
    if (Math.abs(pitch - current.pitch) < NEW_NOTE_GAP) {
      next = null;
      return;
    }
    if (next?.pitch === rounded) next.count += 1;
    else next = { pitch: rounded, count: 1, start: frame };
    if (next.count < NEW_NOTE_FRAMES) return;
    close(next.start);
    current = { start: next.start, pitch: rounded };
    next = null;
  });
  close(pitches.length);
  return notes;
}

/** Une même note rejouée : le volume baisse nettement, puis remonte. */
function splitRepeats({ start, end, pitch }, levels) {
  const getLevel = (frame) => {
    const before = levels[Math.max(start, frame - 1)];
    return (before + levels[frame] + levels[Math.min(end - 1, frame + 1)]) / 3;
  };
  const notes = [];
  let noteStart = start;
  let loudest = getLevel(start);
  let dip = null;
  for (let frame = start + 1; frame < end; frame++) {
    const level = getLevel(frame);
    if (level > loudest && !dip) loudest = level;
    if (level < 0.5 * loudest && level < (dip?.level ?? Infinity)) dip = { frame, level };
    const isLouder = dip && level > 1.6 * dip.level && level > 0.5 * loudest * 0.9;
    if (!isLouder || frame - noteStart < 3 || dip.frame - noteStart < 2) continue;
    notes.push({ start: noteStart, end: dip.frame, pitch });
    noteStart = dip.frame;
    loudest = level;
    dip = null;
  }
  return [...notes, { start: noteStart, end, pitch }];
}
