/** Lecture des questions posées à la personne (aucun accès à l'écran). */

const DELETION = /^(Supprimer|Retirer|Effacer)\b/;
const DANGEROUS = /^(Supprimer|Retirer|Effacer|Vider|Arrêter|Quitter|Remplacer)/;
/** Ce qui touche au serveur ou à l'appareil ne peut pas être annulé après coup. */
const CANNOT_BE_UNDONE =
  /(message|session|profil|administrateur|musicien|amis|mesure|cet appareil|compte)/i;
const QUOTED_NAME = /«\s*(.*?)\s*»/;

/** Le bouton « OK » est rouge. */
export const isDangerous = (question) => DANGEROUS.test(question);

/**
 * Suppression dans le catalogue de l'appareil : on la fait sans demander, avec « Annuler ».
 * Le titre cité ne compte pas : « The Session Reel » est un morceau comme un autre.
 */
export const isUndoableDeletion = (question) =>
  DELETION.test(question) && !CANNOT_BE_UNDONE.test(question.replace(QUOTED_NAME, ""));

/** « Retirer « Kesh » de la suite ? » → `{ title: "Retiré", name: "Kesh" }`. */
export function describeDeletion(question) {
  const name = QUOTED_NAME.exec(question)?.[1] || "";
  if (question.startsWith("Retirer")) return { title: "Retiré", name };
  return { title: question.startsWith("Effacer") ? "Effacé" : "Supprimé", name };
}
