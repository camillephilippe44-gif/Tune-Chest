/** Réglages gardés sur l'appareil. Les noms des clés sont déclarés dans js/core/storage.js. */

/** Lit un réglage ; `fallback` s'il est absent ou illisible. */
export function readSetting(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeSetting(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}
