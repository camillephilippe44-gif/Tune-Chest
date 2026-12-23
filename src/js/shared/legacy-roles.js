/** Pont vers les rôles des musiciens (js/features/roles/). */
/* global Roles, rolesLoad */
import { isSignedIn } from "./legacy.js";

/** Recharge les rôles. Rend `{ error }`, vide si la liste a pu être lue. */
export async function loadRoles() {
  await rolesLoad();
  return { error: Roles.isLoaded() ? "" : Roles.getError() || "?" };
}
/** `{ beta, honor, blocked, superbeta, plus, teach }`, vide sans rôle. */
export const getRole = (userId) => Roles.getRole(userId);
export const rememberRole = (userId, role) => Roles.setRole(userId, role);
/** Ce rôle existe-t-il sur le serveur ? (colonnes ajoutées après coup) */
export const isRoleKnown = (name) => Roles.hasColumn(name);
/** Droits ajoutés après coup au serveur : y sont-ils ? */
export const getRoleSupport = () => ({
  band: isRoleKnown("plus"),
  teaching: isRoleKnown("teach"),
});
export const createRoleBadge = (userId) => Roles.createBadge(userId);
/** Testeur, créateur ou administrateur. */
export const isTester = () => Roles.isTester();
/** Bloqué par l'administrateur : son catalogue et ses messages ne sont plus montrés. */
export const isBannedByAdmin = (userId) => Boolean(getRole(userId).blocked);
/** Charge les rôles s'ils ne le sont pas encore. */
export function loadMissingRoles() {
  if (!Roles.isLoaded() && isSignedIn()) rolesLoad();
}
