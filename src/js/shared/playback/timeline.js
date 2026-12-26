/**
 * Du temps de la partition (en rondes) au temps de l'horloge (en secondes). Dans une suite, la
 * vitesse change avec le rythme : reels et jigs n'ont pas le même tempo. Calcul pur.
 */
const TOLERANCE = 1e-9;

/**
 * `starts` : début de chaque morceau ; `loopLength` : durée d'un tour, ou 0 sans répétition ;
 * `getSpeed(index)` : vitesse du moment, en rondes par seconde.
 */
export function createTimeline({ starts, loopLength, getSpeed }) {
  /** Morceau joué à cet instant, et moment où il finit. */
  function findScore(position) {
    const loop = loopLength ? Math.max(0, Math.floor((position + TOLERANCE) / loopLength)) : 0;
    const base = loop * loopLength;
    let index = 0;
    while (starts[index + 1] <= position - base + TOLERANCE) index += 1;
    return { index, end: base + (starts[index + 1] ?? (loopLength || Infinity)) };
  }

  return {
    /** Moment de la partition, `seconds` plus tard. */
    advance(position, seconds) {
      let moment = position;
      let remaining = seconds;
      for (;;) {
        const { index, end } = findScore(moment);
        const speed = getSpeed(index);
        if (moment + remaining * speed <= end) return moment + remaining * speed;
        remaining -= (end - moment) / speed;
        moment = end;
      }
    },
    /** Secondes entre deux moments de la partition. */
    measure(from, to) {
      let moment = from;
      let seconds = 0;
      for (;;) {
        const { index, end } = findScore(moment);
        const speed = getSpeed(index);
        if (to <= end) return seconds + (to - moment) / speed;
        seconds += (end - moment) / speed;
        moment = end;
      }
    },
    getSpeedAt: (position) => getSpeed(findScore(position).index),
  };
}
