/**
 * Barre de volume : elle suit l'oreille (décibels). Le micro du téléphone, sans amplification,
 * donne des valeurs si petites qu'une barre proportionnelle resterait presque vide.
 */
const QUIETEST_DECIBELS = -60;
const LOUDEST_DECIBELS = -15;

/** Volume du micro (0 à 1) → remplissage de la barre (0 à 100). */
export function toMeterPercent(level) {
  if (!(level > 0)) return 0;
  const decibels = 20 * Math.log10(level);
  const share = (decibels - QUIETEST_DECIBELS) / (LOUDEST_DECIBELS - QUIETEST_DECIBELS);
  return Math.round(Math.max(0, Math.min(1, share)) * 100);
}
