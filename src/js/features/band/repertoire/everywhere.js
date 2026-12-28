/** Chercher un morceau partout : répertoire du groupe, collections visibles, The Session… */
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { mountTuneChoice } from "../../../bridges/band.js";
import { normalizeTitle } from "../../../bridges/common.js";
import { UNKNOWN } from "./sets.js";

/** Partout, nos collections laissent vite la place aux bases. */
export const MAX_WITH_DATABASES = 8;
export const MAX_SHOWN = 200;
const TYPING_DELAY_MS = 250;

/** Chaque titre une seule fois ; la première collection qui l'a est gardée. */
export function mergeTunes(collections) {
  const seen = new Set();
  return collections.flat().filter(({ title }) => {
    const name = normalizeTitle(title);
    return !seen.has(name) && seen.add(name);
  });
}

export const describeTune = (tune) =>
  [tune.rhythm !== UNKNOWN && tune.rhythm, getKeyLabel(tune)].filter(Boolean).join(" · ");

/**
 * Résultats des bases, dans refs.records ; onChoose reçoit le morceau choisi. Rend la fonction qui
 * lance la recherche d'un texte ; un texte vide cache les bases.
 */
export function mountDatabases({ databases, records }, onChoose) {
  const search = mountTuneChoice(records, onChoose);
  let timer = null;
  const start = (text) => {
    databases.hidden = !text.trim();
    search(text);
  };
  return (text, { isTyping = false } = {}) => {
    clearTimeout(timer);
    if (isTyping) timer = setTimeout(() => start(text), TYPING_DELAY_MS);
    else start(text);
  };
}
