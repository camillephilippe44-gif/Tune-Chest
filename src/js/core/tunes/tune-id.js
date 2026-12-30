/** Numéro d'un nouveau morceau ou d'une nouvelle suite. */

/** Plus petit écart gardé entre deux numéros : au-delà, l'arrondi des nombres les confondrait. */
const SMALLEST_GAP = 0.01;
let last = 0;

/** L'heure, et un peu de hasard ; toujours différent du précédent, même dans un gros import. */
export function createTuneId() {
  last = Math.max(Date.now() + Math.random(), last + SMALLEST_GAP);
  return last;
}
