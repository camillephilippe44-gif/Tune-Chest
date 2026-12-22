/** Rôles donnés aux musiciens : liste et calculs seulement. `name` : colonne de la table tc_roles. */

export const BLOCKED = "blocked";
const BAND = "plus";
const TEACHING = "teach";

const ROLES = [
  { name: "beta", label: "🧪 Testeur", title: "🧪 Testeur" },
  { name: BAND, label: "👥 Groupe", title: "👥 Espace Groupe" },
  { name: TEACHING, label: "🎓 Enseignement", title: "🎓 Espace Enseignement" },
  { name: "superbeta", label: "🛠️ Créateur", title: "🛠️ Créateur" },
  { name: "honor", label: "👑 Honneur", title: "👑 Membre d’honneur" },
  { name: BLOCKED, label: "⛔ Bloqué", title: "⛔ Blocage" },
];

/** `support` : `{ band, teaching }`, les colonnes ajoutées après coup qui existent sur le serveur. */
export const listRoles = (support) =>
  ROLES.filter(
    ({ name }) => (name !== BAND || support.band) && (name !== TEACHING || support.teaching),
  );

/** Tous les rôles d'une personne après un changement, prêts à enregistrer. */
export function buildRole(current, change, support) {
  const role = {};
  for (const { name } of listRoles(support)) role[name] = Boolean(change[name] ?? current[name]);
  return role;
}
