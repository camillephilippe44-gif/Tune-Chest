/**
 * Ce qui sera joué, dans l'ordre : notes `{ time, duration, pitch }`, accords
 * `{ time, duration, chord: [[hauteur, volume]] }` et battements `{ time, click }`. Temps en rondes.
 */

/** Silence entre deux morceaux joués à la suite. */
const GAP = 0.25;
/** Une boucle sans fin : assez de tours pour des heures. */
const ENDLESS_LOOPS = 60;
export const ENDLESS = -1;
const BEATS_PER_BAR = 4;

/**
 * `scores` : `[{ tracks, swing, chords }]` ; `chords` : accords propres à ce morceau.
 * `repeats` : nombre de tours, ou `ENDLESS` ; `loopLength` vaut 0 sans répétition.
 */
export function arrangeEvents({ scores, chords, repeats }) {
  const events = [];
  const starts = [];
  let length = 0;
  for (const score of scores) {
    starts.push(length);
    length += addScore(events, score, length) + GAP;
  }
  events.push(...chords);
  if (repeats === ENDLESS) length = Math.max(GAP, length - GAP);
  const loops = repeats === ENDLESS ? ENDLESS_LOOPS : Math.max(1, repeats);
  const all = repeatEvents(events, loops, length);
  return {
    events: all.sort((a, b) => a.time - b.time),
    starts,
    length: length * loops,
    loopLength: loops > 1 ? length : 0,
  };
}

/** Rend la durée du morceau. */
function addScore(events, { tracks, swing, chords = [] }, start) {
  const notes = tracks.flat().filter(({ cmd }) => cmd === "note");
  for (const { start: time, duration, pitch } of notes) {
    events.push({ time: start + swing(time), duration, pitch });
  }
  for (const chord of chords) events.push({ ...chord, time: chord.time + start });
  return notes.reduce((end, { start: time, duration }) => Math.max(end, time + duration), 0);
}

const repeatEvents = (events, loops, length) =>
  Array.from({ length: loops }, (_, loop) =>
    events.map((event) => ({ ...event, time: event.time + loop * length })),
  ).flat();

/** Battements avant le départ. En 6/8, 9/8 ou 12/8, un temps dure trois croches. */
export function createCountIn(abc, beats, start) {
  const meter = String(abc || "").match(/^M:\s*(\d+)\s*\/\s*(\d+)/m);
  const isCompound = meter && Number(meter[2]) === 8 && meter[1] % 3 === 0;
  const beat = isCompound ? 3 / 8 : 1 / 4;
  return Array.from({ length: beats }, (_, index) => ({
    time: start - beats * beat + index * beat,
    click: index % BEATS_PER_BAR ? "weak" : "strong",
  }));
}
