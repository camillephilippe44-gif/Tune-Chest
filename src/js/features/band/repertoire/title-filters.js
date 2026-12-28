/**
 * Filtres du répertoire du groupe. Calcul pur, testé par tests/unit/band-titles.test.mjs.
 *
 * Un titre : `{ kind, title, text, rhythm, rhythms, keys, singers, missing, duration }` ; `text` est
 * ce que lit la recherche, `missing` ce qui n'est pas encore écrit.
 */
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { shortenKeys, splitKeys } from "./keys.js";
import { compareRhythmGroups, SONGS } from "./title-order.js";

export const NO_GRID = "grid";
export const NO_DURATION = "duration";
export const NO_LYRICS = "lyrics";
const NOT_WRITTEN = [NO_GRID, NO_DURATION, NO_LYRICS];

export const NO_FILTER = { text: "", rhythm: "", key: "", singer: "", missing: "" };

/** « D maj / E dor » → ["D", "Edor"]. */
export const listKeyLabels = (keys) =>
  splitKeys(shortenKeys(keys))
    .map((key) => key.replace(/\s+/g, "").replace(/maj$/, "").replace(/min$/, "m"))
    .filter((key) => key !== "?");

/** Ce qui se choisit dans chaque filtre, d'après les titres affichés. */
export function listChoices(titles) {
  const collect = (read) => [...new Set(titles.flatMap(read))].filter(Boolean);
  const missing = collect((title) => title.missing);
  return {
    rhythm: collect(({ rhythms }) => rhythms)
      .filter((rhythm) => rhythm !== SONGS)
      .sort(compareRhythmGroups),
    key: collect(({ keys }) => keys).sort((a, b) => a.localeCompare(b)),
    singer: collect(({ singers }) => singers).sort((a, b) => a.localeCompare(b)),
    missing: NOT_WRITTEN.filter((name) => missing.includes(name)),
  };
}

/** Oublie un filtre qui n'a plus de sens pour les titres affichés. */
export const keepUsefulFilters = (filters, choices) =>
  Object.fromEntries(
    Object.entries(filters).map(([name, value]) => [
      name,
      !choices[name] || choices[name].includes(value) ? value : "",
    ]),
  );

/** Un medley se trouve sous chacun de ses rythmes. */
export function filterTitles(titles, { text, rhythm, key, singer, missing }) {
  const wanted = normalizeTitle(text);
  return titles.filter(
    (title) =>
      (!wanted || normalizeTitle(title.text).includes(wanted)) &&
      (!rhythm || title.rhythms.includes(rhythm)) &&
      (!key || title.keys.includes(key)) &&
      (!singer || title.singers.includes(singer)) &&
      (!missing || title.missing.includes(missing)),
  );
}

/** La recherche se voit déjà : elle n'est pas comptée. */
export const countFilters = (filters) =>
  Object.entries(filters).filter(([name, value]) => name !== "text" && value).length;
