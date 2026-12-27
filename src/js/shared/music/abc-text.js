/** Comparaison de partitions ABC. */

/** Les notes seules, sans en-têtes ni espaces : deux versions identiques donnent le même texte. */
export const normalizeAbc = (abc) =>
  String(abc || "")
    .replace(/^(?:[A-Za-z]|%keys):.*$/gm, "")
    .replace(/\s+/g, "");
