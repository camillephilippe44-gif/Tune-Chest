/**
 * Mise en forme des paroles : `f` police, `c` couleur, `z` taille, `b` gras, `i` italique,
 * `u` souligné, `al` alignement, `lh` interligne. Chaque valeur a sa classe dans lyrics.css.
 */
import { isOwnColor } from "../../shared/own-color/own-color.js";

export const FONTS = {
  s: "Simple",
  a: "Moderne",
  r: "Arrondie",
  n: "Étroite",
  g: "Livre",
  p: "Classique",
  h: "Manuscrite",
  t: "Machine à écrire",
  m: "Largeur fixe",
};
export const COLORS = {
  0: "Automatique",
  r: "Rouge",
  o: "Orange",
  j: "Ocre",
  v: "Vert",
  t: "Turquoise",
  b: "Bleu",
  p: "Violet",
  k: "Rose",
  g: "Gris",
};
export const SIZES = { s: "Petit", n: "Normal", l: "Grand", x: "Très grand" };
export const LINE_HEIGHTS = { s: "Serré", n: "Normal", l: "Aéré" };
export const DEFAULTS = { f: "s", c: "0", z: "n", b: 0, i: 0, u: 0, al: "l", lh: "n" };
/** Réglages qui s'appliquent à des lettres (les autres : à des lignes, ou à toute la chanson). */
export const LETTER_FORMATS = ["f", "c", "z", "b", "i", "u"];
export const LEFT = "l";
export const JUSTIFIED = "j";

/** Couleur choisie dans la palette : `#rrggbb`, donnée à part dans une variable CSS. */
const OWN = "own";

/** Classes d'un groupe de lettres, ou de toute la chanson. */
export const listFormatClasses = (format) =>
  LETTER_FORMATS.filter((name) => format?.[name] != null).map(
    (name) => `ly-${name}-${isOwnColor(format[name]) ? OWN : format[name]}`,
  );

/** Réglages de toute la chanson. */
export const getSongFormat = (song) => ({ ...DEFAULTS, ...song.lst });

/** Une ligne justifiée remplit la largeur si elle est assez longue ; sinon elle reste à gauche. */
const LONG_LINE = 0.6;
export function listAlignmentClasses(alignment, length = 0, longest = 1) {
  if (!alignment) return [];
  const isStretched = alignment === JUSTIFIED && length >= longest * LONG_LINE;
  return [`ly-al-${alignment}`, ...(isStretched ? ["ly-stretched"] : [])];
}
