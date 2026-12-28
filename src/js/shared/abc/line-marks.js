/**
 * Anciens « ! » de fin de ligne, écrits seuls dans des partitions venues d'autres logiciels. Un
 * ornement s'écrit entre deux « ! », sans espace ni barre : `!trill!`. Quand des lignes sont
 * réunies, deux « ! » seuls passeraient pour un ornement et les notes entre eux disparaîtraient.
 */
const ORNAMENT_OR_MARK = /(![^!\s|]+!)|!/g;

export const removeLineMarks = (line) =>
  line.replace(ORNAMENT_OR_MARK, (_text, ornament) => ornament || "");
