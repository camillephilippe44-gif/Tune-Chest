/** Nom d'un enregistrement : « Session du 12 — The Butterfly, Toss the Feathers… ». */
export const NAME_SEPARATOR = " — ";
const MAX_TITLES = 4;
const DEFAULT_NAME = "Session";

export const splitName = (name) => String(name || "").split(NAME_SEPARATOR);
/** Nom sans les titres des morceaux. */
export const getBaseName = (name) => splitName(name)[0];

export function nameWithTitles(name, titles) {
  const base = getBaseName(name) || DEFAULT_NAME;
  const unique = [...new Set(titles)];
  if (!unique.length) return base;
  const shown = unique.slice(0, MAX_TITLES).join(", ");
  return base + NAME_SEPARATOR + shown + (unique.length > MAX_TITLES ? "…" : "");
}
