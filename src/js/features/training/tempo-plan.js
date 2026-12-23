/** Tempo de chaque tour de l'entraînement en boucle, en pour cent. */

const LOOPS_AT_SAME_TEMPO = 40;
const MOST_LOOPS = 80;

/** Rend `{ loops, getPercent(tour) }` ; le premier tour est 0. */
export function planTempo({ t0, t1, st, ev }) {
  const start = t0 || 60;
  const end = Math.max(start, t1 || 100);
  const rise = Math.max(0, st || 0);
  const every = Math.max(1, ev || 1);
  const steps = rise ? Math.ceil((end - start) / rise) : 0;
  return {
    loops: rise ? Math.min(MOST_LOOPS, (steps + 2) * every) : LOOPS_AT_SAME_TEMPO,
    getPercent: (loop) => Math.min(end, start + Math.floor(loop / every) * rise),
  };
}
