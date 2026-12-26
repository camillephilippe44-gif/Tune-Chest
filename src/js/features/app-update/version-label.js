/** Numéro affiché d'une version, d'après son code (aucun accès à l'écran). */

/** Première version numérotée 5 ; les plus anciennes montaient d'un centième à chaque fois. */
const FIRST_NAMED = 493;
const FIRST_NUMBERED = 93;

const readNumber = (code) => parseInt(String(code).replace(/\D/g, ""), 10) || 0;

/** Les codes montent à chaque publication. */
export const isNewer = (code, installed) => readNumber(code) > readNumber(installed);

/** `labels` : code → numéro affiché, pour les versions connues. */
export function getVersionLabel(code, labels) {
  if (labels[code]) return labels[code];
  const number = readNumber(code) || FIRST_NUMBERED;
  if (number >= FIRST_NAMED) return "5";
  const steps = Math.max(0, number - FIRST_NUMBERED);
  const major = Math.floor(steps / 100) + 1;
  const minor = steps % 100;
  return minor ? `${major}.${String(minor).padStart(2, "0")}` : `${major}.0`;
}
