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

/**
 * Instruments à choisir : ceux du musicien (`played`), ou tous s'il n'en a pas noté, avec `code` s'il
 * n'est pas dans la liste : `[{ value, label }]`.
 */
export const listInstruments = (code, played = []) =>
  [...new Set([...(played.length ? played : Object.keys(NAMES)), code])]
    .filter(Boolean)
    .map((value) => ({ value, label: getInstrumentName(value) }));

/** Noms écrits librement (« violon et guitare DADGAD ») → lettre, dans cet ordre. */
const WRITTEN_NAMES = [
  ["Vc", /\b(violoncelle|cello)/],
  ["Cb", /\b(contrebasse|double bass)/],
  ["V", /\b(violon(?!celle)|violin|fiddle)/],
  ["M", /\bmando/],
  ["G", /\bguit/],
  ["B", /\b(bouz|buzuk)/],
  ["Bj", /\bbanjo/],
  ["F", /\bflut/],
  ["W", /\bwhistle/],
  ["C", /\bconcertina/],
  ["A", /\b(accord[ei]on|melodeon)/],
  ["P", /\b(percu|bodhran)/],
  ["H", /\bharp/],
  ["U", /\buil+ean/],
  ["Cl", /\b(clavier|piano|keyboard)/],
];
const SEPARATORS = /[,;/+&\n]|\s-\s|\set\s|\sand\s/;

const removeAccents = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Noms écrits dans un texte libre, sans majuscules ni accents ; une lettre donne son nom. */
export const splitInstrumentNames = (text) =>
  String(text || "")
    .split(SEPARATORS)
    .map((name) => removeAccents(getInstrumentName(name.trim())))
    .filter(Boolean);

/** Lettres des instruments reconnus dans un texte libre ; le chant n'en a pas. */
export function findInstrumentCodes(text) {
  const names = splitInstrumentNames(text);
  return WRITTEN_NAMES.filter(([, name]) => names.some((written) => name.test(written))).map(
    ([code]) => code,
  );
}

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
