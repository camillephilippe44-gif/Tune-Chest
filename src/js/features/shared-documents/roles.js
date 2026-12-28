/**
 * Rôles des membres d'un partage : créateur, administrateur (dans un groupe) ou simple membre.
 * Le serveur applique les mêmes règles (supabase/2026-12-28-administrateurs.sql). Calcul pur, testé.
 */
export const OWNER = "owner";
export const ADMIN = "admin";
const MEMBER = "member";

export const findRole = (members, userId) =>
  members.find(({ user_id: id }) => id === userId)?.role || "";

/** Peut inviter des musiciens. */
export const canInvite = (role) => role === OWNER || role === ADMIN;

/** Un administrateur retire les simples membres ; le créateur, tout le monde sauf lui. */
export const canRemove = (myRole, role) =>
  role !== OWNER && (myRole === OWNER || (myRole === ADMIN && role === MEMBER));
