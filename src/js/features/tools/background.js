/** Bruit de fond de l'accordeur, et volume minimal d'une note. Calcul pur. */

export const FIRST_BACKGROUND = 0.002;
/** Une note n'est pas du bruit : elle ne fait monter le bruit de fond que jusque-là. */
const HIGHEST_FROM_NOTE = 0.0015;

/**
 * Bruit de fond : descend vite, remonte lentement. Sans la limite pour les notes, une corde qui vient
 * de sonner fort ferait ignorer l'harmonique, bien plus douce, jouée juste après.
 */
export function followBackground(background, volume, isNote) {
  if (volume < background) return background * 0.8 + volume * 0.2;
  const risen = background * 0.997 + volume * 0.003;
  return isNote ? Math.min(risen, Math.max(background, HIGHEST_FROM_NOTE)) : risen;
}

/** Volume minimal d'une note : suit le bruit de fond, car chaque micro a son niveau. */
export const getThreshold = (background) => Math.max(0.0012, Math.min(0.006, background * 2.2));
