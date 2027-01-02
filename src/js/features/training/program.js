/** Ce que l'on joue, dans l'ordre : chaque morceau autant de fois que demandé. Calcul pur. */

/**
 * Un set de céilí : `turns` de chaque morceau donne les passages de chaque tour, ou `null` s'il est
 * joué en entier. Rend `[{ piece, time, times, cut }]`, un par passage ; `cut` : `{ start, end }`.
 */
export const listDancedTurns = (pieces) =>
  pieces.flatMap(({ turns }, piece) =>
    turns.flatMap((ranges, time) =>
      (ranges || [null]).map((cut) => ({ piece, time, times: turns.length, cut })),
    ),
  );

/** Où commencer pour entendre la note touchée : le premier tour où elle est jouée. */
export function findDancedStart(turns, { piece, time }) {
  const isPlayed = ({ cut }) => !cut || (time >= cut.start && time < (cut.end ?? Infinity));
  const index = turns.findIndex((turn) => turn.piece === piece && isPlayed(turn));
  const first = turns.findIndex((turn) => turn.piece === piece);
  if (index < 0) return { index: first, time: 0 };
  return { index, time: time - (turns[index].cut?.start || 0) };
}

/** Rend `[{ piece, time }]` : numéro du morceau, et combientième fois (la première est 0). */
export const listTurns = (pieceCount, times) =>
  Array.from({ length: pieceCount }, (_, piece) =>
    Array.from({ length: times }, (_unused, time) => ({ piece, time })),
  ).flat();

/** Moments où une note commence : `[{ start: place dans le texte, time }]`, en rondes. */
export const listMoments = (timings, wholeDuration) =>
  (timings || [])
    .filter(({ type, startChar }) => type === "event" && startChar != null)
    .map(({ startChar, milliseconds }) => ({
      start: startChar,
      time: milliseconds / wholeDuration,
    }));

/** Fin de la note qui commence à `time` : le début de la suivante, ou la fin du morceau. */
export const findNoteEnd = (moments, time, length) =>
  moments.find((moment) => moment.time > time + 1e-6)?.time ?? length;

/** Passage entre deux notes touchées, dans un ordre ou dans l'autre. */
export function createPassage(moments, length, first, second) {
  const [start, last] = [Math.min(first, second), Math.max(first, second)];
  return { start, end: findNoteEnd(moments, last, length) };
}

/**
 * Parties comme passages : `[{ name, start, end }]`, avec leurs reprises. `parts` et `measures`
 * viennent de `readParts`.
 */
export function listPartPassages({ parts, measures }, moments, length) {
  const starts = parts.map(({ first }) => {
    const { contentStart } = measures[first];
    const times = moments.filter(({ start }) => start >= contentStart - 1);
    return times.length ? Math.min(...times.map(({ time }) => time)) : length;
  });
  return parts
    .map(({ name }, index) => ({ name, start: starts[index], end: starts[index + 1] ?? length }))
    .filter(({ start, end }) => end > start);
}
