/**
 * Instruments d'un titre, en lettres : « M / G » = un musicien à la mandoline, l'autre à la guitare,
 * toujours dans le même ordre. « G-M / G » : le premier change pendant le titre. Calcul pur, testé
 * par tests/unit/instruments.test.mjs.
 */
const NAMES = {
  M: "Mandoline",
  G: "Guitare",
  B: "Bouzouki",
  Bj: "Banjo",
  V: "Violon",
  F: "Flûte",
  W: "Whistle",
  C: "Concertina",
  A: "Accordéon",
  P: "Percussions",
  H: "Harpe",
  U: "Uilleann pipes",
  Cb: "Contrebasse",
  Vc: "Violoncelle",
  Cl: "Clavier",
};
const CODE = /^[A-Z][a-z]?$/;

export const getInstrumentName = (code) => NAMES[code] || code;

/** Instruments à choisir, avec `code` s'il n'est pas dans la liste : `[{ value, label }]`. */
export const listInstruments = (code) =>
  [...new Set([...Object.keys(NAMES), code])]
    .filter(Boolean)
    .map((value) => ({ value, label: getInstrumentName(value) }));

/** « G-M / G » → `[["G", "M"], ["G"]]` ; `null` si le texte n'est pas écrit en lettres. */
export function readInstruments(text) {
  const musicians = String(text || "")
    .trim()
    .split(/\s*\/\s*/)
    .map((codes) => codes.split(/\s*-\s*/));
  return musicians.flat().every((code) => CODE.test(code)) ? musicians : null;
}

/**
 * `texts` : les instruments de chaque titre, dans l'ordre. Rend pour chacun `null`, ou une liste de
 * `{ codes, isChange }` par musicien : `isChange` si l'instrument n'est pas celui d'avant.
 */
export function followInstruments(texts) {
  const held = [];
  return texts.map((text) => {
    const musicians = readInstruments(text);
    if (!musicians) return null;
    return musicians.map((codes, index) => {
      const isChange = held[index] !== undefined && held[index] !== codes[0];
      held[index] = codes[codes.length - 1];
      return { codes, isChange };
    });
  });
}

/**
 * Les pastilles servent seulement si l'un des musiciens joue de plusieurs instruments ; `texts` :
 * les instruments de tous les titres.
 */
export function hasSeveralInstruments(texts) {
  const played = [];
  for (const musicians of texts.map(readInstruments).filter(Boolean)) {
    musicians.forEach((codes, index) => {
      played[index] = new Set([...(played[index] || []), ...codes]);
    });
  }
  return played.some((codes) => codes.size > 1);
}

/** `[{ codes }]` → « G-M / G ». */
export const writeInstruments = (musicians) =>
  musicians.map(({ codes }) => codes.join("-")).join(" / ");

/** Changements entre les titres, et pendant un titre. */
export const countChanges = (followed) =>
  followed
    .filter(Boolean)
    .flat()
    .reduce((count, { codes, isChange }) => count + Number(isChange) + codes.length - 1, 0);
