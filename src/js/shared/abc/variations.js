/**
 * Variations écrites en rouge, jamais jouées. Dans le texte ABC, devant la note, ce sont des signes
 * que les autres logiciels ignorent : `!var=c!A`, on peut jouer do à la place de la ; `!ins=c!A`,
 * on peut ajouter un do entre le la et la note suivante. Aucun accès à l'écran.
 */
export const REPLACEMENT = "var";
export const INSERTION = "ins";

const VARIATION = /!(var|ins)=([\^_=]{0,2})([A-Ga-g])([',]*)!/g;

/** `[{ kind, accidental, letter, octave }]`. */
export const listVariations = (text) =>
  [...text.matchAll(VARIATION)].map(([, kind, accidental, letter, octave]) => ({
    kind,
    accidental,
    letter,
    octave,
  }));
export const findVariation = (text, kind) =>
  listVariations(text).find((variation) => variation.kind === kind);

export const hasVariations = (abc) => listVariations(abc).length > 0;

/** `note` : `{ accidental, letter, octave }`, ou `null` pour l'enlever. */
export function setVariation(prefix, kind, note) {
  const others = prefix.replace(VARIATION, (sign, found) => (found === kind ? "" : sign));
  if (!note) return others;
  return `!${kind}=${note.accidental}${note.letter}${note.octave}!${others}`;
}
