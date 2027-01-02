/** Tonalités écrites de plusieurs façons, pour les comparer. */
const MODES = [
  [/^(mix)/, "mix"],
  [/^(dor)/, "dor"],
  [/^(m$|min)/, "min"],
  [/^(maj|$)/, "maj"],
];

/** « A dor », « Ador » et « Emin/G » → « ador », « ador », « emin » ; vide si ce n'est pas lisible. */
export function simplifyKey(key) {
  const [, root, mode] = /^\s*([A-G][#b♯♭]?)\s*([^/\s?]*)/.exec(key || "") || [];
  const found = root && MODES.find(([pattern]) => pattern.test(mode.toLowerCase()));
  return found ? (root + found[1]).toLowerCase() : "";
}
