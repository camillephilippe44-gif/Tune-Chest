/** Reconnaître une suite à ses morceaux, quel que soit leur ordre. */
import { normalizeTitle } from "../../../bridges/common.js";

/** Titres des morceaux d'une suite, en un seul texte ; un morceau introuvable compte aussi. */
export function describeTitles(ids, tunes) {
  const titles = new Map(tunes.map(({ id, title }) => [String(id), normalizeTitle(title)]));
  return JSON.stringify(ids.map((id) => titles.get(String(id)) ?? `?${id}`).sort());
}
