/**
 * Ce qui sera joué, dans l'ordre : notes `{ time, duration, pitch }`, accords
 * `{ time, duration, chord: [[hauteur, volume]] }` et battements `{ time, click }`. Temps en rondes.
 */

const TOLERANCE = 1e-6;
/** Une boucle ne peut pas être plus courte. */
const SHORTEST_LOOP = 0.25;
/** Une boucle sans fin : assez de tours pour des heures. */
const ENDLESS_LOOPS = 60;
export const ENDLESS = -1;
const BEATS_PER_BAR = 4;
/** Une note un peu en avance sur le passage choisi en fait partie. */
const PASSAGE_MARGIN = 0.01;

/**
 * `scores` : `[{ tracks, swing, chords, barLength, pickup }]` ; `chords` : accords propres à ce
 * morceau. `repeats` : nombre de tours, ou `ENDLESS` ; `loopLength` vaut 0 sans répétition.
 * `pause` : silence entre deux partitions ; sans lui, elles s'enchaînent en mesure.
 * `passage` : `{ start, end }`, seul morceau à jouer de la première partition.
 * `cuts` : pour chaque partition, `null` ou `{ start, end }`, la partie gardée ; la musique continue en
 * mesure. `rests` : silence après chaque partition, en rondes, ou rien.
 */
export function arrangeEvents({
  scores,
  repeats,
  pause = null,
  passage = null,
  cuts = [],
  rests = [],
}) {
  const parts = scores.map((score, index) => cutScore(readEvents(score), cuts[index]));
  if (passage) parts[0] = takePassage(parts[0], passage);
  const isRepeated = repeats === ENDLESS || repeats > 1;
  const events = [];
  const starts = [];
  let length = 0;
  parts.forEach((part, index) => {
    const isLast = index === parts.length - 1;
    const next = isLast && isRepeated ? parts[0] : parts[index + 1];
    const partLength = next ? findNextStart(part, next, rests[index] || pause) : part.length;
    starts.push(length);
    const played = next ? cutEvents(part.events, partLength) : part.events;
    events.push(...played.map((event) => shift(event, length)));
    length += partLength;
  });
  if (isRepeated) length = Math.max(SHORTEST_LOOP, length);
  const loops = repeats === ENDLESS ? ENDLESS_LOOPS : Math.max(1, repeats);
  const all = repeatEvents(events, loops, length);
  return {
    events: all.sort((a, b) => a.time - b.time),
    starts,
    length: length * loops,
    loopLength: loops > 1 ? length : 0,
  };
}

function readEvents({ tracks, swing, chords = [], barLength = 1, pickup = 0 }) {
  const notes = tracks.flat().filter(({ cmd }) => cmd === "note");
  const events = notes.map(({ start, duration, pitch }) => ({
    time: swing(start),
    duration,
    pitch,
  }));
  const length = notes.reduce((end, { start, duration }) => Math.max(end, start + duration), 0);
  return { events: [...events, ...chords], length, barLength, pickup };
}

function takePassage({ events, barLength }, { start, end }) {
  const length = end - start;
  const chosen = startFrom(events, start, PASSAGE_MARGIN)
    .filter(({ time }) => time < end - TOLERANCE)
    .map((event) => ({ ...event, time: Math.max(0, event.time - start) }));
  return { events: cutEvents(chosen, length), length, barLength, isPassage: true };
}

/** Garde une partie d'un tour ; sa levée, prise sur la fin de la partie d'avant, est comprise. */
function cutScore(part, cut) {
  if (!cut) return part;
  const end = Math.min(cut.end ?? part.length, part.length);
  return { ...takePassage(part, { start: cut.start, end }), pickup: part.pickup, isPassage: false };
}

/** Ce qui reste à jouer à partir de `start` ; l'accord déjà commencé y est repris. */
export const startFrom = (events, start, margin) =>
  events.flatMap((event) => {
    if (event.time >= start - margin) return [event];
    const duration = event.time + event.duration - start;
    const isHeard = event.chord && !event.isShort && duration > margin;
    return isHeard ? [{ ...event, time: start, duration }] : [];
  });

/**
 * Moment où commence le morceau suivant, pour que sa première mesure tombe là où l'on attend la
 * barre : sa levée prend la place de la fin du dernier temps, comme en session.
 */
function findNextStart({ length, barLength, pickup, isPassage }, next, pause) {
  if (isPassage) return length;
  if (pause !== null) return length + pause;
  const lastBar = (((length - pickup) % barLength) + barLength) % barLength;
  const isFull = lastBar < TOLERANCE || barLength - lastBar < TOLERANCE;
  const shiftToBar = (isFull ? 0 : barLength - lastBar) - next.pickup;
  // Dernière mesure bien trop courte : partition mal écrite, on enchaîne sans attendre.
  if (shiftToBar > barLength / 2) return length;
  return Math.max(length / 2, length + shiftToBar);
}

/** Garde ce qui commence avant `end`, et raccourcit ce qui dépasse. */
const cutEvents = (events, end) =>
  events
    .filter(({ time }) => time < end - TOLERANCE)
    .map((event) => ({ ...event, duration: Math.min(event.duration, end - event.time) }));

const shift = (event, time) => ({ ...event, time: event.time + time });

const repeatEvents = (events, loops, length) =>
  Array.from({ length: loops }, (_, loop) =>
    events.map((event) => shift(event, loop * length)),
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
