/** Filtres du répertoire Céilí : rythme, mesures, parties, tonalité. Calcul pur. */
import { matchesQuery } from "../../../core/tunes/titles.js";

export const NO_FILTER = { rhythm: "", bars: "", parts: "", key: "" };
const NAMES = Object.keys(NO_FILTER);

const fits = (tune, filters, names) =>
  names.every((name) => !filters[name] || String(tune[name] || "") === filters[name]);

/** Ce que propose chaque filtre, une fois les autres appliqués. */
export function listChoices(tunes, filters) {
  const list = (name) => {
    const others = NAMES.filter((other) => other !== name);
    const values = tunes
      .filter((tune) => fits(tune, filters, others))
      .map((tune) => String(tune[name] || ""));
    return [...new Set(values)]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };
  return Object.fromEntries(NAMES.map((name) => [name, list(name)]));
}

export const filterTunes = (tunes, query, filters) =>
  tunes
    .filter((tune) => fits(tune, filters, NAMES))
    .filter(({ title }) => !query || matchesQuery(title, query))
    .sort((a, b) => a.title.localeCompare(b.title));
