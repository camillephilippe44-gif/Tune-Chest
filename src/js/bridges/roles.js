/** Rôles des musiciens (js/features/roles/). */
import { app } from "./registry.js";
import { isSignedIn } from "./common.js";

/** Recharge les rôles. Rend `{ error }`, vide si la liste a pu être lue. */
export async function loadRoles() {
  await app.loadRoles();
  return { error: app.roles.isLoaded() ? "" : app.roles.getError() || "?" };
}
export const getRolesError = () => app.roles.getError();
export const areRolesLoaded = () => app.roles.isLoaded();
/** `{ beta, honor, blocked, superbeta, plus, teach }`, vide sans rôle. */
export const getRole = (userId) => app.roles.getRole(userId);
export const rememberRole = (userId, role) => app.roles.setRole(userId, role);
/** Ce rôle existe-t-il sur le serveur ? (colonnes ajoutées après coup) */
export const isRoleKnown = (name) => app.roles.hasColumn(name);
/** Droits ajoutés après coup au serveur : y sont-ils ? */
export const getRoleSupport = () => ({
  band: isRoleKnown("plus"),
  teaching: isRoleKnown("teach"),
});
export const createRoleBadge = (userId) => app.roles.createBadge(userId);
/** Testeur, créateur ou administrateur. */
export const isTester = () => app.roles.isTester();
/** Bloqué par l'administrateur : son catalogue et ses messages ne sont plus montrés. */
export const isBannedByAdmin = (userId) => Boolean(getRole(userId).blocked);
/** Charge les rôles s'ils ne le sont pas encore. */
export function loadMissingRoles() {
  if (!app.roles.isLoaded() && isSignedIn()) app.loadRoles();
}
