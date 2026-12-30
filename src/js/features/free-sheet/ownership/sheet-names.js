/** À qui est une grille d'un groupe, en toutes lettres. */
import { getMusicianFirstName } from "../../../bridges/band-names.js";
import { translate } from "../../../bridges/common.js";
import { GROUP } from "../../../shared/member-sheets.js";
import { getWriter } from "../subject.js";

/** « Ma grille », « Grille de Tom », ou « Première grille » si on ne sait plus qui l'a écrite. */
export function nameSheet({ owner, author, by }) {
  if ((author || owner) === getWriter()) return translate("Ma grille");
  const name = by && getMusicianFirstName(by);
  if (name) return `${translate("Grille de")} ${name}`;
  return translate(owner === GROUP ? "Première grille" : "Grille d’un autre musicien");
}
