/** À qui est une grille d'un groupe, en toutes lettres. */
import { getMusicianFirstName } from "../../../bridges/band-names.js";
import { translate } from "../../../bridges/common.js";
import { GROUP, isAuthor, listSheets } from "../../../shared/member-sheets.js";
import { getWriter } from "../subject.js";

/** « Ma grille », « Grille de Tom », « Grille du groupe · Tom ». */
export function nameSheet({ owner, by }) {
  if (owner === getWriter() && owner !== GROUP) return translate("Ma grille");
  const name = by && getMusicianFirstName(by);
  if (owner === GROUP) return translate("Grille du groupe") + (name ? ` · ${name}` : "");
  return name ? `${translate("Grille de")} ${name}` : translate("Grille d’un autre musicien");
}

/** Prénom de celui à qui l'on propose une correction, ou « groupe » si l'auteur est inconnu. */
export function nameReceiver({ shared, commonField }, owner) {
  const sheet = listSheets(shared, commonField).find((other) => other.owner === owner);
  return sheet?.by ? getMusicianFirstName(sheet.by) : "";
}

/** Une ligne au-dessus de la feuille pendant l'écriture ; vide hors d'un groupe. */
export function describeWriting(subject) {
  const { shared, owner, proposal } = subject;
  if (!shared) return "";
  if (proposal) {
    const name = nameReceiver(subject, proposal.o);
    return name
      ? `💡 Ta proposition à ${name} : sa grille ne change pas tant que ce n’est pas accepté`
      : "💡 Ta proposition au groupe : la grille ne change pas tant que ce n’est pas accepté";
  }
  if (owner !== GROUP) return "👤 Ta grille : celles des autres ne changent pas";
  if (isAuthor(shared, owner, getWriter())) {
    return "👥 La grille du groupe, écrite par toi : elle change chez tout le monde";
  }
  return "👥 La grille du groupe : elle change chez tout le monde";
}
