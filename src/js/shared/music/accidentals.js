/** Dièse ou bémol de la fondamentale d'un accord. Calcul pur. */
const ROOT = /^([A-G])([#b]?)/;

/** Boutons ♯ et ♭ des deux éditeurs de grille. */
export const ACCIDENTALS = [
  { accidental: "#", label: "♯", title: "Dièse : mettre ou enlever" },
  { accidental: "b", label: "♭", title: "Bémol : mettre ou enlever" },
];

export const getAccidental = (chord) => ROOT.exec(chord)?.[2] || "";

/** « F » → « F# » ; la même altération une deuxième fois s'enlève, l'autre la remplace. */
export const toggleAccidental = (chord, accidental) =>
  String(chord).replace(ROOT, (text, letter, current) =>
    current === accidental ? letter : letter + accidental,
  );
